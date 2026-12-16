export const VARIANTS = {
  empty: "e",
  images: "i",
  anims: "m",
  labels: "l",
  far: "f",
  once: "o",
  visible: "v",
  always: "a",
  hidden: "h",
  parent: "p",
  slice: "s",
  slice_parent: "q",
};

export const TITLE_SIZE = 8000;
const PREFIX = "§b§wu";
const FILLER = "Row ";

export function titleFor(code) {
  const head = PREFIX + code;
  return head.padEnd(TITLE_SIZE - 2, FILLER);
}
