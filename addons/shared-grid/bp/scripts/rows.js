const icons = ["diamond", "apple", "emerald", "book_normal", "iron_ingot"];

export function row(index) {
  const name = ("Item " + (index + 1)).padEnd(12);
  const detail = ("Row " + (1 + Math.floor(index / 2)) + (index % 2 ? " / R" : " / L")).padEnd(20);
  return { text: name + detail + ((index * 7) % 101), texture: "textures/items/" + icons[index % icons.length] };
}
