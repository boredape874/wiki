import { BlockPermutation, ScriptEventSource, system } from "@minecraft/server";

console.warn("WPR_PRIMARY_BOOT");
system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== "re12:batch" || event.sourceType !== ScriptEventSource.Server) return;
  const rows = [];
  for (const id of ["minecraft:stone", "wpr:dependency", "wpr:unlinked"]) {
    try { rows.push({id, resolved: BlockPermutation.resolve(id).type.id}); }
    catch (error) { rows.push({id, error: String(error)}); }
  }
  console.warn("RE12_CAPTURE " + JSON.stringify(rows));
});
