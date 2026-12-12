// Ore UI look of the research screen: window chrome, cards, slots, bevel button faces and tab backs.
// Writes rp/ui/frs_look.json (namespace frsl). frs.json and the generated item files reference these faces by name;
// the slots, toggles, bindings and buttons stay in frs.json.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ORE, KIND, FULL, rect, bevel, card, heading, centeredIcon } from "../../_shared/ore-ui.mjs";

const NS = "frsl";
const FILE = "frs_look.json";
const WINDOW = [326, 166];
const BAR = { height: 17, shadow: 2, button: 17 };
const bottomLeft = { anchor_from: "bottom_left", anchor_to: "bottom_left" };
const topRight = { anchor_from: "top_right", anchor_to: "top_right" };
const general = KIND.general;

const uiDir = join(dirname(fileURLToPath(import.meta.url)), "..", "rp", "ui");

function barFace(state) {
  const pressed = state === "pressed";
  return {
    type: "panel", size: FULL,
    controls: [
      { face: rect(state === "default" ? general.face : general.hover, ["100%", "100% - 2px"], [0, pressed ? 2 : 0], { layer: 1 }) },
      ...(pressed ? [] : [{ shadow: rect(general.hover, ["100%", 2], [0, 0], { layer: 1, ...bottomLeft }) }]),
      { icon: centeredIcon("close", ORE.textDark, { layer: 2, offset: [0, pressed ? 1 : -1] }) },
    ],
  };
}

function closeButton() {
  return {
    type: "button", size: [BAR.button, BAR.height + BAR.shadow], offset: [-1, 1], ...topRight, layer: 4,
    default_control: "default", hover_control: "hover", pressed_control: "pressed",
    sound_name: "random.click", sound_volume: 1.0, sound_pitch: 1.0,
    button_mappings: [
      { from_button_id: "button.menu_select", to_button_id: "button.menu_exit", mapping_type: "pressed" },
      { from_button_id: "button.menu_ok", to_button_id: "button.menu_exit", mapping_type: "focused" },
    ],
    controls: ["default", "hover", "pressed"].map((state) => ({ [state]: barFace(state) })),
  };
}

function windowChrome() {
  const side = 2 + BAR.button;
  return {
    type: "panel", size: FULL,
    controls: [
      { outline: rect(ORE.outline, FULL, [0, 0], { layer: 1 }) },
      { body: rect(ORE.surface, ["100% - 2px", "100% - 2px"], [1, 1], { layer: 1 }) },
      { bar: rect(general.face, ["100% - 2px", BAR.height], [1, 1], { layer: 2 }) },
      { bar_shadow: rect(general.hover, ["100% - 2px", BAR.shadow], [1, 1 + BAR.height], { layer: 2 }) },
      { title: heading("Research", [side, 5], { color: ORE.textDark, size: [WINDOW[0] - 2 * side, 10], align: "center", layer: 3 }) },
      { close_edge: rect(ORE.outline, [1, BAR.height + BAR.shadow], [-1 - BAR.button, 1], { layer: 3, ...topRight }) },
      { close: closeButton() },
    ],
  };
}

function slot() {
  return {
    type: "panel", size: FULL,
    controls: [
      { container: rect(ORE.outline, FULL, [0, 0], { layer: 1 }) },
      { body: rect(ORE.well, ["100% - 2px", "100% - 2px"], [1, 1], { layer: 1 }) },
      { inset: rect(ORE.wellInset, ["100% - 2px", 1], [1, 1], { layer: 1 }) },
    ],
  };
}

function slotChosen() {
  const frame = (name, size, offset, extra = {}) => ({ [name]: rect(ORE.highlight, size, offset, { layer: 4, ...extra }) });
  return {
    type: "panel", size: FULL,
    controls: [
      { body: rect(ORE.cardOutline, FULL, [0, 0], { layer: 1 }) },
      frame("top", ["100%", 1], [0, 0]),
      frame("bottom", ["100%", 1], [0, 0], bottomLeft),
      frame("left", [1, "100% - 2px"], [0, 1]),
      frame("right", [1, "100% - 2px"], [0, 1], topRight),
    ],
  };
}

function tabOn() {
  return {
    type: "panel", size: FULL,
    controls: [
      { outline: rect(ORE.outline, FULL, [0, 0], { layer: 1 }) },
      { face: rect(general.face, ["100% - 2px", "100%"], [1, 1], { layer: 2 }) },
      { shine: rect(ORE.white, ["100% - 3px", 1], [1, 1], { layer: 3, alpha: general.shine }) },
    ],
  };
}

const ui = {
  namespace: NS,
  window_chrome: windowChrome(),
  card: card("default"),
  slot: slot(),
  slot_chosen: slotChosen(),
  general_default: bevel("general", "default"),
  general_hover: bevel("general", "hover"),
  general_pressed: bevel("general", "pressed"),
  colored_default: bevel("colored", "default"),
  colored_hover: bevel("colored", "hover"),
  colored_pressed: bevel("colored", "pressed"),
  tab_on: tabOn(),
  tab_off: card("default"),
  tab_hover: card("hover"),
  chevron_left: centeredIcon("chevronLeft", ORE.textDark),
  chevron_right: centeredIcon("chevronRight", ORE.textDark),
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(uiDir, FILE);
  writeFileSync(out, JSON.stringify(ui) + "\n");
  console.log(`wrote ${out}`);
}
