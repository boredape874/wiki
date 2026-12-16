import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ui = fileURLToPath(new URL('../rp/ui/', import.meta.url));

export const ACTIONS = [
  'layout_increment', 'layout_decrement', 'left_panel_tab_increment', 'left_panel_tab_decrement',
  'right_panel_tab_increment', 'right_panel_tab_decrement', 'menu_tab_left', 'menu_tab_right',
  'menu_alternate_tab_left', 'menu_alternate_tab_right', 'shift_pane_focus', 'clear_selected_recipe',
  'filter_toggle_hovered', 'container_reset_held', 'coalesce_stack', 'inventory_left', 'inventory_right',
  'hotbar_inventory_left', 'hotbar_inventory_right', 'hotbar_inventory_button',
  'slot1', 'slot5', 'slot_1', 'slot_5', 'hotbar_ok', 'jump', 'sneak', 'sprint', 'interact', 'attack',
  'build_or_interact', 'destroy_or_attack', 'dismount', 'emote', 'menu_emote_slot_0', 'emote_slot_0',
  'play_emote_again', 'chat', 'mobeffects', 'scoreboard', 'toggle_perspective', 'hide_gui', 'hide_gui_hud',
  'pause', 'inventory', 'menu_inventory_cancel', 'try_menu_exit', 'wake_up_button', 'player_profile_card',
  'interactwithtoast', 'toast_interaction', 'help', 'screenshot', 'command_macro_1',
];

const TOGGLES = [
  ['layout_toggle', 1],
  ['layout_toggle', 2],
  ['layout_toggle', 3],
  ['layout_toggle', 10],
  ['layout_toggle', 100],
  ['layout_toggle', 200],
  ['navigation_tab', 1],
  ['navigation_tab', 2],
  ['navigation_tab', 4],
  ['navigation_tab', 10],
  ['navigation_tab', 100],
  ['navigation_tab', 200],
];

const TAKE = 'container_take_all_place_all';
const SPLIT = 'container_take_half_place_one';

export const CODES = [101, 102, 103, 9000];

export const SLOT_BURSTS = [
  ['S2', [TAKE, TAKE]],
  ['H1', ['slot_1']],
  ['H2', ['slot_1', 'slot_1']],
  ['H3', ['slot_1', 'slot_1', 'slot_1']],
  ['M1', [TAKE, SPLIT]],
  ['M2', ['slot_1', 'slot_2']],
];

const COLUMNS = 6;
const CELL = [17, 11];

const fill = (color) => ({ type: 'image', texture: 'textures/ui/White', color, size: ['100%', '100%'] });
const at = (index) => [(index % COLUMNS) * (CELL[0] + 1) + 2, Math.floor(index / COLUMNS) * (CELL[1] + 1) + 2];

const press = (target) => [
  { from_button_id: 'button.menu_select', to_button_id: target, mapping_type: 'pressed' },
  { from_button_id: 'button.menu_ok', to_button_id: target, mapping_type: 'focused' },
];

const caption = {
  caption: { type: 'label', text: '$caption', localize: false, layer: 3, color: [1, 1, 1], font_scale_factor: 0.8 },
};

const button = {
  type: 'button',
  size: CELL,
  anchor_from: 'top_left',
  anchor_to: 'top_left',
  layer: 2,
  focus_enabled: true,
  default_control: 'default',
  hover_control: 'hover',
  pressed_control: 'pressed',
  button_mappings: press('$action'),
  controls: [
    { default: fill([0.13, 0.2, 0.28]) },
    { hover: fill([0.2, 0.38, 0.52]) },
    { pressed: fill([0.1, 0.6, 0.4]) },
    caption,
  ],
};

const toggle = {
  type: 'toggle',
  size: CELL,
  anchor_from: 'top_left',
  anchor_to: 'top_left',
  layer: 2,
  focus_enabled: true,
  toggle_name: '$name',
  toggle_on_button: 'toggle.toggle_on',
  toggle_off_button: 'toggle.toggle_off',
  radio_toggle_group: true,
  toggle_group_forced_index: '$index',
  button_mappings: [
    { from_button_id: 'button.menu_select', to_button_id: 'button.menu_select', mapping_type: 'pressed' },
    { from_button_id: 'button.menu_ok', to_button_id: 'button.menu_ok', mapping_type: 'focused' },
  ],
  bindings: [{ binding_type: 'global', binding_name: '$state', binding_name_override: '#toggle_state' }],
  checked_control: 'on',
  checked_hover_control: 'on',
  checked_locked_control: 'on',
  checked_locked_hover_control: 'on',
  unchecked_control: 'off',
  unchecked_hover_control: 'off',
  unchecked_locked_control: 'off',
  unchecked_locked_hover_control: 'off',
  controls: [{ off: fill([0.35, 0.2, 0.12]) }, { on: fill([0.75, 0.45, 0.1]) }, caption],
};

const blank = { type: 'panel', size: ['100%', '100%'] };
const reset = {
  type: 'toggle',
  size: ['100%', '100%'],
  toggle_name: 'navigation_tab',
  toggle_on_button: 'toggle.toggle_on',
  toggle_off_button: 'toggle.toggle_off',
  radio_toggle_group: true,
  toggle_group_forced_index: 5,
  button_mappings: ['button.menu_select', 'button.menu_ok'].map((id) => ({
    from_button_id: id,
    to_button_id: id,
    mapping_type: 'global',
    consume_event: false,
  })),
  bindings: [{ binding_type: 'global', binding_name: '#is_creative_layout', binding_name_override: '#toggle_state' }],
  checked_control: 'blank',
  unchecked_control: 'blank',
  checked_hover_control: 'blank',
  unchecked_hover_control: 'blank',
  checked_locked_control: 'blank',
  unchecked_locked_control: 'blank',
  checked_locked_hover_control: 'blank',
  unchecked_locked_hover_control: 'blank',
  controls: [{ blank }],
};

const emitters = (actions, extra = {}) =>
  actions.map((action, i) => ({
    ['emit_' + i]: {
      ...extra,
      type: 'input_panel',
      size: ['100%', '100%'],
      button_mappings: ['button.menu_select', 'button.menu_ok'].map((from) => ({
        from_button_id: from,
        to_button_id: 'button.' + action,
        mapping_type: 'global',
        consume_event: false,
      })),
    },
  }));

const details = {
  bindings: [{ binding_type: 'collection_details', binding_collection_name: 'container_items' }],
};

const slotBurst = ([label, actions], i) => ({
  ...button,
  ...details,
  collection_index: 0,
  button_mappings: [{ to_button_id: 'button.container_slot_hovered', mapping_type: 'pressed' }],
  offset: at(i),
  controls: [
    { default: fill([0.13, 0.3, 0.22]) },
    { hover: { ...fill([0.2, 0.5, 0.36]), controls: emitters(actions, details) } },
    { pressed: { ...fill([0.1, 0.6, 0.4]), controls: emitters(actions, details) } },
    { caption: { ...caption.caption, text: label } },
  ],
});

const slots = {
  type: 'collection_panel',
  collection_name: 'container_items',
  size: [COLUMNS * (CELL[0] + 1) + 3, CELL[1] + 4],
  anchor_from: 'top_left',
  anchor_to: 'top_left',
  offset: [2, 164],
  layer: 60,
  controls: SLOT_BURSTS.map((burst, i) => ({ ['slot_burst_' + i]: slotBurst(burst, i) })),
};

function controls() {
  const buttons = ACTIONS.map((action, i) => ({
    ['act_' + action + '@scrsig.button']: { $action: 'button.' + action, $caption: String(i), offset: at(i) },
  }));
  const toggles = TOGGLES.map(([name, index], i) => ({
    ['tog_' + i + '@scrsig.toggle']: {
      $name: name,
      $index: index,
      $state: '#is_creative_layout',
      $caption: name[0].toUpperCase() + index,
      offset: at(ACTIONS.length + i),
    },
  }));
  const codes = CODES.map((index, i) => ({
    ['code_' + index + '@scrsig.toggle']: {
      $name: 'navigation_tab',
      $index: index,
      $state: '#is_creative_layout',
      $caption: 'R' + index,
      offset: at(ACTIONS.length + TOGGLES.length + i),
      controls: [
        { off: fill([0.1, 0.3, 0.34]) },
        { off_hover: { ...fill([0.15, 0.5, 0.56]), controls: [{ 'reset@scrsig.reset': {} }] } },
        { on: fill([0.75, 0.45, 0.1]) },
        caption,
      ],
      unchecked_hover_control: 'off_hover',
    },
  }));
  return [...buttons, ...toggles, ...codes];
}

const rows = Math.ceil((ACTIONS.length + TOGGLES.length + CODES.length) / COLUMNS);
const panel = {
  ...fill([0.03, 0.05, 0.08]),
  size: [COLUMNS * (CELL[0] + 1) + 3, rows * (CELL[1] + 1) + 3],
  anchor_from: 'top_left',
  anchor_to: 'top_left',
  offset: [2, 2],
  layer: 60,
  controls: controls(),
};

const insertWith = (value, ...targets) =>
  Object.fromEntries(
    targets.map((target) => [
      target,
      { modifications: [{ array_name: 'controls', operation: 'insert_back', value }] },
    ]),
  );
const insert = (...targets) => insertWith([{ 'scrsig_panel@scrsig.panel': {} }], ...targets);
const insertChest = (...targets) =>
  insertWith([{ 'scrsig_panel@scrsig.panel': {} }, { 'scrsig_slots@scrsig.slots': {} }], ...targets);

const files = {
  '_ui_defs.json': { ui_defs: ['ui/screen_signal.json'] },
  'screen_signal.json': { namespace: 'scrsig', button, toggle, reset, panel, slots },
  'chest_screen.json': { namespace: 'chest', ...insertChest('small_chest_panel', 'large_chest_panel') },
  'inventory_screen.json': { namespace: 'crafting', ...insert('recipe_inventory_screen_content') },
  'inventory_screen_pocket.json': { namespace: 'crafting_pocket', ...insert('recipe_inventory_screen_content_pocket') },
  'pocket_containers.json': { namespace: 'pocket_containers', ...insertChest('small_chest_panel', 'large_chest_panel') },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(ui, { recursive: true });
  for (const [name, value] of Object.entries(files)) fs.writeFileSync(ui + name, JSON.stringify(value, null, 2) + '\n');
}
