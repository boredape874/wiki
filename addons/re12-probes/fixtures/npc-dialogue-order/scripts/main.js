import { system } from "@minecraft/server";

const markers = new Set(["OPEN", "BUTTON", "CLOSE"]);
let sequence = 0;

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id !== "npcorder:mark" || !markers.has(event.message)) return;

  console.warn("[NPC-ORDER] " + JSON.stringify({
    sequence: ++sequence,
    tick: system.currentTick,
    marker: event.message,
    sourceType: event.sourceType
  }));
});

console.warn("[NPC-ORDER] READY");
