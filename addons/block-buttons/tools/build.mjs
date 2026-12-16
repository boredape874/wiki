import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ui = fileURLToPath(new URL('../rp/ui/', import.meta.url));
const FIRST_CODE = 1000;
const CODES = 12;
const SLOTS = 9;
const SIZE = [24, 16];

const face = (label, color) => ({
  type: 'image',
  texture: 'textures/ui/White',
  color,
  size: ['100%', '100%'],
  controls: label ? [{ label: { type: 'label', text: label, localize: false, layer: 1, color: [1, 1, 1] } }] : [],
});

const button = (target, extra = {}) => ({
  type: 'button',
  size: ['100%', '100%'],
  button_mappings: [{ from_button_id: 'button.menu_select', to_button_id: target, mapping_type: 'pressed' }],
  ...extra,
});

const faces = (label) => ({
  default_control: 'default',
  hover_control: 'hover',
  pressed_control: 'pressed',
  controls: [
    { default: face(label, [0.16, 0.24, 0.5]) },
    { hover: face(label, [0.2, 0.5, 0.75]) },
    { pressed: face(label, [0.2, 0.7, 0.3]) },
  ],
});

const item = (collection, index) => ({ property_bag: { '#collection_name': collection, '#collection_index': index } });
const cell = (column, controls) => ({ type: 'panel', size: SIZE, anchor_from: 'left_middle', anchor_to: 'left_middle', offset: [column * (SIZE[0] + 2), 0], controls });
const bar = (count, controlAt) => ({
  type: 'panel',
  size: [count * (SIZE[0] + 2) - 2, SIZE[1]],
  anchor_from: 'top_middle',
  anchor_to: 'top_middle',
  offset: [0, 4],
  layer: 60,
  controls: Array.from({ length: count }, (_, n) => ({ [`button_${n}`]: cell(n, controlAt(n)) })),
});

const stonecutter = bar(CODES, (n) => [{ press: button('button.stone_select', { ...item('stones', FIRST_CODE + n), ...faces(String(n + 1)) }) }]);

const crafterBar = bar(SLOTS, (n) =>
  Array.from({ length: SLOTS }, (_, slot) => ({
    [`slot_${slot}`]: button(slot <= n ? 'button.container_take_all_place_all' : `disabled_button${slot}`, {
      consume_event: false,
      layer: slot,
      ...(slot <= n ? item('container_items', slot) : {}),
      ...(slot === SLOTS - 1 ? faces(String(n + 1)) : {}),
    }),
  })),
);

const crafter = {
  type: 'image',
  texture: 'textures/ui/White',
  color: [0.04, 0.08, 0.14],
  size: [250, 50],
  layer: 1,
  controls: [
    { bar: crafterBar },
    {
      close: {
        type: 'panel',
        size: [50, 16],
        anchor_from: 'bottom_middle',
        anchor_to: 'bottom_middle',
        offset: [0, -4],
        layer: 60,
        controls: [{ press: button('button.menu_exit', faces('Close')) }],
      },
    },
  ],
};

const replace = (namespace, panel, name) => ({ namespace, [panel]: { controls: [{ [`bbtn_${name}@bbtn.${name}`]: {} }] } });

const insert = (namespace, panel, name) => ({
  namespace,
  [panel]: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{ [`bbtn_${name}@bbtn.${name}`]: {} }] }] },
});

const files = {
  '_ui_defs.json': { ui_defs: ['ui/bbtn.json'] },
  'bbtn.json': { namespace: 'bbtn', stonecutter, crafter },
  'stonecutter_screen.json': insert('stonecutter', 'stonecutter_panel', 'stonecutter'),
  'stonecutter_screen_pocket.json': insert('stonecutter_pocket', 'stonecutter_panel', 'stonecutter'),
  'redstone_screen.json': replace('redstone', 'panel_crafter', 'crafter'),
  'crafter_screen_pocket.json': replace('crafter_pocket', 'panel', 'crafter'),
};
fs.mkdirSync(ui, { recursive: true });
for (const [name, value] of Object.entries(files)) fs.writeFileSync(ui + name, JSON.stringify(value, null, 2) + '\n');
