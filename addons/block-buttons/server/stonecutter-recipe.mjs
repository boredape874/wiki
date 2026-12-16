export const PACKET_ID = 354;

export function decodeStonecutterRecipe(body) {
  if (body.length < 2) throw new RangeError('truncated packet');
  let raw = 0;
  for (let at = 1; at <= 5; at++) {
    if (at >= body.length) throw new RangeError('truncated packet');
    raw += (body[at] & 0x7f) * 2 ** (7 * (at - 1));
    if (body[at] < 0x80) return { containerId: body[0], recipeIndex: raw % 2 ? -(raw + 1) / 2 : raw / 2 };
  }
  throw new RangeError('varint too long');
}

export function pressedButton({ recipeIndex }, firstCode, count) {
  const index = recipeIndex - firstCode;
  return index >= 0 && index < count ? index : undefined;
}
