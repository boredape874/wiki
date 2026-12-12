// The Ore UI palette and parts live in addons/_shared/ore-ui.mjs. This file adds the one part that needs this addon's slot helpers.
import { slotLabel } from "./lib.mjs";
import { ORE } from "../../_shared/ore-ui.mjs";

export * from "../../_shared/ore-ui.mjs";

export function slotHeading(name, slot, offset, size, { scale = 1, color = ORE.text, align = "left", layer = 3 } = {}) {
  const wrapped = slotLabel(name, slot, offset, size, { scale, color, align, layer });
  wrapped[name].controls[0].value.font_type = "MinecraftTen";
  return wrapped;
}
