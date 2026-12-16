// Keep the RP's numeric field ASCII. The body is a two-line label.
const icons = ["diamond", "apple", "emerald", "book_normal", "iron_ingot"];

export function record(index) {
  return {
    id: index + 1,
    name: "Item " + (index + 1),
    detail: "Row " + (1 + Math.floor(index / 2)) + (index % 2 ? " / R" : " / L"),
    percent: (index * 7) % 101,
    texture: "textures/items/" + icons[index % icons.length],
  };
}

export function encode(item, mode) {
  const { name, detail, percent, texture } = item;
  if (!Number.isInteger(percent) || percent < 0 || percent > 100) throw RangeError("Invalid percent");
  if (/[\r\n|§]/.test(name + detail)) throw Error("Reserved character in label");
  let text;
  if (mode === "A") {
    if (!/^[ -\x7e]*$/.test(name + detail) || name.length > 12 || detail.length > 20)
      throw Error("Fixed fields require short ASCII labels");
    const first = name.padEnd(12);
    const second = detail.padEnd(20);
    if (second.includes(first)) throw Error("Repeated fixed field");
    text = first + second + percent;
  } else if (mode === "B") {
    text = "P" + String(percent).padStart(3, "0") + "|§r" + name + "\n" + detail;
  } else if (mode === "C") {
    text = name + "\n" + detail + "  " + percent + "%";
  } else throw Error("Unknown layout");
  return { text, texture };
}

// Each range is half-open. Keep the IDs of the exact rows sent to the player.
export function ranges(count) {
  if (!Number.isSafeInteger(count) || count < 1 || count > 2000) throw RangeError("Invalid count");
  const width = Math.ceil(Math.sqrt(count));
  const result = [];
  for (let start = 0; start < count; start += width) {
    result.push({ start, end: Math.min(count, start + width) });
  }
  return result;
}

export function page(mode, start, end) {
  return Array.from({ length: end - start }, (_, i) => {
    const item = record(start + i);
    return { id: item.id, ...encode(item, mode) };
  });
}

export function selectedId(rows, response) {
  if (response.canceled || !Number.isInteger(response.selection)) return;
  return rows[response.selection]?.id;
}
