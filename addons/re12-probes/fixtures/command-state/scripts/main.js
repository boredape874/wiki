import { system, world } from "@minecraft/server";

const objective = "re12_cmd_probe";
system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== "re12:commands" || (event.sourceType !== "Server" && event.sourceEntity?.typeId !== "minecraft:player")) return;
  const dim = event.sourceEntity?.dimension ?? world.getDimension("overworld");
  if (world.scoreboard.getObjective(objective)) return;
  const scores = world.scoreboard.addObjective(objective, objective);
  const get = name => scores.getScores().find(row => row.participant.displayName === name)?.score;
  try {
    const arithmetic = [];
    for (const [left, op, right] of [[7,"/=",3],[-7,"/=",3],[7,"/=",-3],[-7,"/=",-3],[6,"*=",7],[-6,"*=",7],[65536,"*=",65536],[2147483647,"*=",2]]) {
      dim.runCommand(`scoreboard players set lhs ${objective} ${left}`);
      dim.runCommand(`scoreboard players set rhs ${objective} ${right}`);
      const result = dim.runCommand(`scoreboard players operation lhs ${objective} ${op} rhs ${objective}`);
      arithmetic.push([left, op, right, get("lhs"), result.successCount]);
    }
    console.warn("RE12_COMMAND_ARITH " + JSON.stringify(arithmetic));
    dim.runCommand(`scoreboard players set order ${objective} 0`);
    dim.runCommand(`scoreboard players set ten ${objective} 10`);
    const start = system.currentTick;
    const digits = event.message === "reverse" ? [2,1,3] : [3,1,2];
    for (const digit of digits) dim.runCommand(`schedule delay add re12_commands/digit${digit} 1 append`);
    console.warn("RE12_COMMAND_ORDER " + JSON.stringify([0, get("order")]));
    for (const delay of [1,2,3]) system.runTimeout(() => {
      console.warn("RE12_COMMAND_ORDER " + JSON.stringify([system.currentTick - start, get("order")]));
      if (delay === 3) world.scoreboard.removeObjective(scores);
    }, delay);
  } catch (error) {
    console.warn("RE12_COMMAND_ERROR " + String(error));
    world.scoreboard.removeObjective(scores);
  }
});
