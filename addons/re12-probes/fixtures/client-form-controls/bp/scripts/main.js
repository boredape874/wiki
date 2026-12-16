import { system, world } from "@minecraft/server";
import { ActionFormData, CustomForm, ModalFormData, ObservableBoolean, ObservableNumber, ObservableString } from "@minecraft/server-ui";

const log = (...values) => console.warn("cfc", ...values);
const later = (seconds, action) => system.runTimeout(action, seconds * 20);

const report = (name, shown) => shown.then(
  (result) => log(name, ...[result.selection, result.canceled, result.cancelationReason, result.formValues]
    .map((value) => JSON.stringify(value) ?? "-"), typeof result === "object" ? "" : result),
  (error) => log(name, "rejected", error.name, error.message));

const action = (title) => ["zero", "one X", "two", "three X"].reduce((form, text) => form.button(text), new ActionFormData().title(title));

const scenes = {
  action: (player, title) => report(title, action(title).show(player)),
  custom: (player) => report("custom", ["a", "b", "c", "d"]
    .reduce((form, text) => form.toggle(text), new ModalFormData().title("cfc:custom")).show(player)),
  icons: (player) => report("icons", new ActionFormData().title("icons")
    .button("real", "textures/items/diamond").button("missing", "textures/items/cfc_missing").button("none").show(player)),
  text: (player, length) => report("text", new ModalFormData().title("text")
    .textField("field", "type here", { defaultValue: "a".repeat(Number(length)) }).show(player)
    .then(({ formValues }) => [...formValues[0]].length)),
  ticker(player, fade) {
    const run = system.runInterval(() => player.onScreenDisplay.setTitle("ticker",
      { fadeInDuration: Number(fade), stayDuration: 10, fadeOutDuration: 0 }));
    later(12, () => system.clearRun(run));
  },
  busy(player) {
    later(4, () => {
      report("busy action", action("busy").show(player));
      report("busy custom", new CustomForm(player, "busy").label("busy").show());
    });
  },
  observable(player) {
    const text = new ObservableString("before");
    const visible = new ObservableBoolean(true);
    const value = new ObservableNumber(0, { clientWritable: true });
    value.subscribe((data) => log("slider", data, system.currentTick));
    report("observable", new CustomForm(player, "observable")
      .label(text).label("hidden later", { visible }).label("below").slider("slider", value, 0, 100).closeButton().show());
    later(5, () => text.setData("after"));
    later(8, () => visible.setData(false));
  },
};

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("cfc:ask", {
    onPlayerInteract: ({ player }) => report("interact", action("interact").show(player)),
  });
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  const [scope, name] = id.split(":");
  if (scope === "cfc") later(1, () => scenes[name](world.getAllPlayers()[0], message));
});
