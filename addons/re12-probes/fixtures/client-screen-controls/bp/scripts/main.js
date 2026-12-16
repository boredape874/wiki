import { ItemStack, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const times = { fadeInDuration: 0, stayDuration: 100, fadeOutDuration: 0 };
const later = (ticks, action) => system.runTimeout(action, ticks);

function every(count, action) {
  let index = 0;
  const run = system.runInterval(() => {
    action(index++);
    if (index === count) system.clearRun(run);
  });
}

const form = (title, buttons) => buttons.reduce((made, text) => made.button(text), new ActionFormData().title(title));
const pick = (value, texts) => ({ translate: "%%%%s", with: { rawtext: [{ text: `${value}` }, ...texts.map((text) => ({ text }))] } });

const scenes = {
  title: (player, text) => player.onScreenDisplay.setTitle(text, times),
  parse: (player) => every(400, (index) => {
    const position = 10 + (index * 37) % 90;
    player.onScreenDisplay.setTitle(`${"a".repeat(position - 1)}|${position}`, times);
  }),
  bar: (player) => every(400, (index) => player.onScreenDisplay.setTitle(`bar:${Math.abs((index * 7) % 1400 - 700) + 100}`, times)),
  grid: (player, cells) => every(200, (index) => player.onScreenDisplay.setActionBar({
    rawtext: Array.from({ length: Number(cells) }, (_, cell) => [
      pick((index + cell) % 9 + 1, [..."ABCDEFGHI"]), ...((cell + 1) % 37 ? [] : [{ text: "\n" }])]).flat() })),
  say: (player, message) => {
    const [count, ...text] = message.split(" ");
    for (let index = 1; index <= Number(count); index++) player.sendMessage(`${text.join(" ")} ${index}`);
  },
  item(player) {
    const stack = new ItemStack("minecraft:diamond");
    stack.nameTag = "Ruby".padEnd(20, ".");
    stack.setLore(["first lore", "second lore"]);
    player.getComponent("minecraft:inventory").container.setItem(9, stack);
  },
  async form(player, title) {
    await form(title, ["2", "0", "3"]).show(player);
  },
  async chain(player) {
    for (let step = 1; step < 5; step++) {
      const { canceled } = await form(`step ${step}`, ["next"]).show(player);
      if (canceled) return;
    }
  },
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope === "cst") later(20, () => scenes[name](world.getAllPlayers()[0], message));
});
