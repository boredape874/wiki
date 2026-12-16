export const ROW = 16;
export const VISIBLE = 10;
export const GRID_TITLE = "§b§wvl:G";
export const SLIDER_TITLE = "§b§wvl:S";

export const rowText = (index) => ("Item " + String(index + 1).padStart(5, "0") + " x" + ((index * 7) % 1000)).padEnd(ROW, " ").slice(0, ROW);

export function sliderTitle(count) {
  let text = SLIDER_TITLE;
  for (let index = 0; index < count; index++) text += rowText(index);
  return text;
}

export function chosen([start, ...rows], count) {
  if (!Number.isInteger(start) || start < 0 || start > count - VISIBLE) return [];
  return rows.slice(0, VISIBLE).flatMap((on, row) => (on === true ? [start + row] : []));
}
