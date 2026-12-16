import { system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const PACK_VERSION = "v1.0.0";

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack?.typeId !== "bwiki:motion_reset_test") return;
  const title = source.isSneaking ? "§b§wmr:S" : "§b§wmr:M";
  system.run(() => new ActionFormData().title(title).body("Motion Reset " + PACK_VERSION)
    .button("Close").show(source).catch(error => console.warn("[Motion Reset] " + error)));
});
