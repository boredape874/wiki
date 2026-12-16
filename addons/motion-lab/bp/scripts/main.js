import { system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const PACK_VERSION = "v1.0.0";

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== "bwiki:motion_lab_test") return;
  const title = source.isSneaking ? "§b§wml:S" : "§b§wml:M";
  system.run(() => new ActionFormData().title(title).body("Motion Lab " + PACK_VERSION)
    .button("Close").show(source).catch(error => console.warn("[Motion Lab] " + error)));
});
