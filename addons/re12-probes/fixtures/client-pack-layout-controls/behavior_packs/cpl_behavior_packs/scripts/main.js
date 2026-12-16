import { system, world } from "@minecraft/server";

system.runInterval(() => world.sendMessage("pack from behavior_packs"), 100);
