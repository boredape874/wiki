export const PACKET_ID = 307;
export const VANILLA_TABS = 6;

function reader(bytes) {
  let at = 0;
  const byte = () => {
    if (at >= bytes.length) throw new RangeError('truncated packet');
    return bytes[at++];
  };
  const varint = () => {
    let value = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      const part = byte();
      value += (part & 0x7f) * 2 ** shift;
      if (part < 0x80) return value % 2 ? -(value + 1) / 2 : value / 2;
    }
    throw new RangeError('varint too long');
  };
  return { byte, varint };
}

export function decodeInventoryOptions(body) {
  const { byte, varint } = reader(body);
  return { leftTab: varint(), rightTab: varint(), filtering: byte() !== 0, layout: varint(), craftingLayout: varint() };
}

export function pressedButton({ leftTab }, firstCode, count) {
  if (firstCode <= VANILLA_TABS) throw new RangeError('button codes must stay above the vanilla tabs');
  const index = leftTab - firstCode;
  return index >= 0 && index < count ? index : undefined;
}
