import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const FIRST_CODE = 101;
export const LABELS = ['Shop', 'Warp', 'Quest', 'Mail', 'Party', 'Settings'];

const SEARCH_TAB = 5;
const TAB_STATES = ['search', 'construct', 'equipment', 'items', 'nature'].map((name) => '#is_left_tab_' + name);

const fill = (color) => ({ type: 'image', texture: 'textures/ui/White', color, size: ['100%', '100%'] });
const blank = { type: 'panel', size: ['100%', '100%'] };
const STATES = ['checked', 'unchecked', 'checked_hover', 'unchecked_hover', 'checked_locked', 'unchecked_locked', 'checked_locked_hover', 'unchecked_locked_hover'];
const states = (pick) => Object.fromEntries(STATES.map((state) => [state + '_control', pick(state)]));

const tabToggle = {
  type: 'toggle',
  toggle_name: 'navigation_tab',
  toggle_on_button: 'toggle.toggle_on',
  toggle_off_button: 'toggle.toggle_off',
  radio_toggle_group: true,
};
const neverChecked = {
  bindings: [
    { binding_type: 'global', binding_name: '#is_creative_layout' },
    { binding_type: 'global', binding_name: '#is_survival_layout' },
    { binding_type: 'view', source_property_name: '(#is_creative_layout and #is_survival_layout)', target_property_name: '#toggle_state' },
  ],
};

const button = {
  ...tabToggle,
  size: ['100%', 18],
  layer: 2,
  focus_enabled: true,
  focus_magnet_enabled: true,
  sound_name: 'random.click',
  sound_volume: 1,
  sound_pitch: 1,
  toggle_group_forced_index: '$code',
  button_mappings: [
    { from_button_id: 'button.menu_select', to_button_id: 'button.menu_select', mapping_type: 'pressed' },
    { from_button_id: 'button.menu_ok', to_button_id: 'button.menu_ok', mapping_type: 'focused' },
  ],
  ...neverChecked,
  ...states((state) => (state.endsWith('hover') ? 'hover' : 'default')),
  controls: [
    { default: fill([0.13, 0.2, 0.28]) },
    { hover: fill([0.2, 0.45, 0.6]) },
    { label: { type: 'label', text: '$label', localize: false, layer: 2, color: [1, 1, 1] } },
  ],
};

const restore = {
  ...tabToggle,
  size: ['100%', '100%'],
  toggle_group_forced_index: SEARCH_TAB,
  button_mappings: ['button.menu_select', 'button.menu_ok'].map((id) => ({
    from_button_id: id,
    to_button_id: id,
    mapping_type: 'global',
    consume_event: false,
  })),
  ...neverChecked,
  ...states(() => 'blank'),
  controls: [{ blank }],
};

const restorer = {
  type: 'panel',
  size: [1, 1],
  anchor_from: 'top_left',
  anchor_to: 'top_left',
  layer: 70,
  bindings: [
    ...TAB_STATES.map((name) => ({ binding_type: 'global', binding_name: name })),
    {
      binding_type: 'view',
      source_property_name: `(not (${TAB_STATES.join(' or ')}))`,
      target_property_name: '#visible',
    },
  ],
  controls: [{ 'restore@invbtn.restore': {} }],
};

const column = {
  type: 'stack_panel',
  orientation: 'vertical',
  size: [60, '100%c'],
  anchor_from: 'left_middle',
  anchor_to: 'left_middle',
  offset: [4, 0],
  layer: 60,
  controls: LABELS.flatMap((label, i) => [
    { ['button_' + i + '@invbtn.button']: { $code: FIRST_CODE + i, $label: label } },
    { ['gap_' + i]: { type: 'panel', size: ['100%', 2] } },
  ]),
};

const insert = (target) => ({
  [target]: {
    modifications: [
      {
        array_name: 'controls',
        operation: 'insert_back',
        value: [{ 'invbtn_column@invbtn.column': {} }, { 'invbtn_restorer@invbtn.restorer': {} }],
      },
    ],
  },
});

export const files = {
  '_ui_defs.json': { ui_defs: ['ui/inventory_buttons.json'] },
  'inventory_buttons.json': { namespace: 'invbtn', button, restore, restorer, column },
  'inventory_screen.json': { namespace: 'crafting', ...insert('recipe_inventory_screen_content') },
  'inventory_screen_pocket.json': { namespace: 'crafting_pocket', ...insert('recipe_inventory_screen_content_pocket') },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ui = fileURLToPath(new URL('../rp/ui/', import.meta.url));
  for (const [name, value] of Object.entries(files)) fs.writeFileSync(ui + name, JSON.stringify(value, null, 2) + '\n');
}
