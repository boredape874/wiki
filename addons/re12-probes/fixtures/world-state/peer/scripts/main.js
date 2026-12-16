import { system, world } from "@minecraft/server";

system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== "re12:peer" || event.sourceType !== "Server") return;
  if (event.message === "seed") world.setDynamicProperty("re12:shared", "peer");
  console.warn("STATE_RESULT " + JSON.stringify({ name: "peer", result: {
    phase: event.message, value: world.getDynamicProperty("re12:shared")
  } }));
});
