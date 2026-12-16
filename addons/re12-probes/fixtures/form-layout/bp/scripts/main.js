import { system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

let formOpen = false;

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== "layoutprobe:open") return;
  const player = event.sourceEntity;
  if (player?.typeId !== "minecraft:player" || formOpen) return;

  formOpen = true;
  system.runTimeout(async () => {
    try {
      console.warn("[LAYOUT-PROBE] SHOW");
      const form = new ActionFormData()
        .title("RE12 Layout Probe")
        .body("Fallback: if you see this text, the layout panel did not route.")
        .button("0")
        .button("0.1")
        .button("0.5");
      const result = await form.show(player);
      console.warn(`[LAYOUT-PROBE] CLOSED ${result.cancelationReason ?? "selection"}`);
    } catch (error) {
      console.warn(`[LAYOUT-PROBE] SHOW_ERROR ${error.name}`);
    } finally {
      formOpen = false;
    }
  }, 10);
});
