import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ui = fileURLToPath(new URL('../rp/ui/', import.meta.url));

export const BUTTONS = [
  ['T101', 'tab', 101],
  ['T102', 'tab', 102],
  ['L103', 'plain_tab', 103],
  ['L104', 'plain_tab', 104],
  ['S1000', 'stone', 1000],
  ['S1001', 'stone', 1001],
  ['X0', 'slot_enable', 0],
];
export const FURNACE_BUTTONS = [
  ['F2', 'plain_tab', 2],
  ['F4', 'plain_tab', 4],
  ['F5', 'plain_tab', 5],
  ['S1000', 'stone', 1000],
  ['S1001', 'stone', 1001],
  ['X0', 'slot_enable', 0],
];
export const SLOT_BUTTONS = [
  ...BUTTONS,
  ['K0', 'slot_disable', 0],
  ['C3', 'crafter', 3],
  ['C5', 'crafter', 5],
  ['D0', 'drop', 0],
];

const CRAFTER_SLOTS = 9;
const CELL = [30, 14];

const fill = (color) => ({ type: 'image', texture: 'textures/ui/White', color, size: ['100%', '100%'] });
const caption = (text) => ({ type: 'label', text, localize: false, layer: 3, color: [1, 1, 1] });

const FACES = { default_control: 'default', hover_control: 'hover', pressed_control: 'pressed' };
const faces = (text) => [
  { default: fill([0.13, 0.2, 0.28]) },
  { hover: fill([0.2, 0.45, 0.6]) },
  { pressed: fill([0.1, 0.6, 0.4]) },
  { caption: caption(text) },
];
const press = (target) => ({ from_button_id: 'button.menu_select', to_button_id: target, mapping_type: 'pressed' });
const item = (collection, index) => ({ property_bag: { '#collection_name': collection, '#collection_index': index } });

const CHECKED = ['checked', 'checked_hover', 'checked_locked', 'checked_locked_hover'];
const UNCHECKED = ['unchecked', 'unchecked_hover', 'unchecked_locked', 'unchecked_locked_hover'];
const states = (names, control) => Object.fromEntries(names.map((name) => [name + '_control', control]));

const tab = (text, index, bindings) => ({
  type: 'toggle',
  size: CELL,
  toggle_name: 'navigation_tab',
  radio_toggle_group: true,
  toggle_group_forced_index: index,
  toggle_on_button: 'toggle.toggle_on',
  toggle_off_button: 'toggle.toggle_off',
  button_mappings: [press('button.menu_select')],
  ...(bindings ? { bindings } : {}),
  ...states(CHECKED, 'lit'),
  ...states(UNCHECKED, 'dark'),
  controls: [{ dark: fill([0.35, 0.2, 0.12]) }, { lit: fill([0.75, 0.45, 0.1]) }, { caption: caption(text) }],
});

const neverChecked = [
  { binding_type: 'global', binding_name: '#is_creative_layout' },
  { binding_type: 'global', binding_name: '#is_survival_layout' },
  { binding_type: 'view', source_property_name: '(#is_creative_layout and #is_survival_layout)', target_property_name: '#toggle_state' },
];

const single = (text, target, extra = {}) => ({
  type: 'button',
  size: CELL,
  ...extra,
  button_mappings: [press(target)],
  ...FACES,
  controls: faces(text),
});

const makers = {
  tab: (text, index) => tab(text, index, neverChecked),
  plain_tab: (text, index) => tab(text, index),
  stone: (text, index) => single(text, 'button.stone_select', item('stones', index)),
  slot_enable: (text, slot) => single(text, `disabled_button${slot}`),
  slot_disable: (text, slot) => single(text, 'button.container_take_all_place_all', item('container_items', slot)),
  crafter: (text, count) => ({
    type: 'panel',
    size: CELL,
    controls: Array.from({ length: CRAFTER_SLOTS }, (_, slot) => ({
      [`slot_${slot}`]: {
        type: 'button',
        size: ['100%', '100%'],
        layer: slot,
        consume_event: false,
        ...(slot < count ? item('container_items', slot) : {}),
        button_mappings: [press(slot < count ? 'button.container_take_all_place_all' : `disabled_button${slot}`)],
        ...(slot === CRAFTER_SLOTS - 1 ? { ...FACES, controls: faces(text) } : {}),
      },
    })),
  }),
  drop: (text, index) => ({
    type: 'collection_panel',
    collection_name: 'container_items',
    size: CELL,
    controls: [
      {
        press: {
          type: 'button',
          size: ['100%', '100%'],
          collection_index: index,
          bindings: [{ binding_type: 'collection_details', binding_collection_name: 'container_items' }],
          button_mappings: [
            { ...press('button.drop_one'), consume_event: false },
            { to_button_id: 'button.container_slot_hovered', mapping_type: 'pressed' },
          ],
          ...FACES,
          controls: faces(text),
        },
      },
    ],
  }),
};

const column = (buttons) => ({
  type: 'stack_panel',
  orientation: 'vertical',
  size: [CELL[0], '100%c'],
  anchor_from: 'top_left',
  anchor_to: 'top_left',
  offset: [2, 2],
  layer: 60,
  controls: buttons.flatMap(([text, kind, value]) => [
    { [`cbp_${text}`]: makers[kind](text, value) },
    { [`gap_${text}`]: { type: 'panel', size: ['100%', 2] } },
  ]),
});

const PANELS = {
  chest_screen: ['chest', 'small_chest_panel', 'large_chest_panel'],
  redstone_screen: ['redstone', 'panel', 'panel_crafter'],
  furnace_screen: ['furnace', 'furnace_panel'],
  brewing_stand_screen: ['brewing_stand', 'brewing_stand_panel'],
  anvil_screen: ['anvil', 'anvil_panel'],
  enchanting_screen: ['enchanting', 'enchanting_panel'],
  grindstone_screen: ['grindstone', 'grindstone_panel'],
  smithing_table_screen: ['smithing_table', 'smithing_table_panel'],
  smithing_table_2_screen: ['smithing_table_2', 'smithing_table_panel'],
  loom_screen: ['loom', 'loom_panel'],
  cartography_screen: ['cartography', 'cartography_panel'],
  beacon_screen: ['beacon', 'beacon_panel'],
  horse_screen: ['horse', 'horse_panel'],
  trade_2_screen: ['trade2', 'screen_panel'],
  stonecutter_screen: ['stonecutter', 'stonecutter_panel'],
  inventory_screen: ['crafting', 'recipe_inventory_screen_content'],
  pocket_containers: ['pocket_containers', 'panel'],
  crafter_screen_pocket: ['crafter_pocket', 'panel'],
  inventory_screen_pocket: ['crafting_pocket', 'recipe_inventory_screen_content_pocket'],
  trade_2_screen_pocket: ['trade2_pocket', 'screen_panel'],
  smithing_table_2_screen_pocket: ['smithing_table_2_pocket', 'smithing_table_panel'],
  furnace_screen_pocket: ['furnace_pocket', 'furnace_panel'],
  brewing_stand_screen_pocket: ['brewing_stand_pocket', 'brewing_stand_panel'],
  anvil_screen_pocket: ['anvil_pocket', 'anvil_panel'],
  enchanting_screen_pocket: ['enchanting_pocket', 'enchanting_panel'],
  grindstone_screen_pocket: ['grindstone_pocket', 'grindstone_panel'],
  smithing_table_screen_pocket: ['smithing_table_pocket', 'smithing_table_panel'],
  loom_screen_pocket: ['loom_pocket', 'loom_panel'],
  cartography_screen_pocket: ['cartography_pocket', 'cartography_panel'],
  beacon_screen_pocket: ['beacon_pocket', 'beacon_panel'],
  horse_screen_pocket: ['horse_pocket', 'horse_panel'],
  stonecutter_screen_pocket: ['stonecutter_pocket', 'stonecutter_panel'],
};

const COLUMN_BY_NAMESPACE = {
  chest: 'slot_column',
  redstone: 'slot_column',
  pocket_containers: 'slot_column',
  crafter_pocket: 'slot_column',
  furnace: 'furnace_column',
  furnace_pocket: 'furnace_column',
};
const insert = (namespace) => ({
  modifications: [
    {
      array_name: 'controls',
      operation: 'insert_back',
      value: [{ [`cbp_column@cbp.${COLUMN_BY_NAMESPACE[namespace] ?? 'column'}`]: {} }],
    },
  ],
});

export const files = {
  '_ui_defs.json': { ui_defs: ['ui/container_button_probes.json'] },
  'container_button_probes.json': { namespace: 'cbp', column: column(BUTTONS), slot_column: column(SLOT_BUTTONS), furnace_column: column(FURNACE_BUTTONS) },
  ...Object.fromEntries(
    Object.entries(PANELS).map(([file, [namespace, ...panels]]) => [
      file + '.json',
      { namespace, ...Object.fromEntries(panels.map((panel) => [panel, insert(namespace)])) },
    ]),
  ),
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(ui, { recursive: true });
  for (const [name, value] of Object.entries(files)) fs.writeFileSync(ui + name, JSON.stringify(value, null, 2) + '\n');
}
