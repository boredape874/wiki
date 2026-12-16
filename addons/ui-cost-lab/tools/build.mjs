import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { VARIANTS } from '../bp/scripts/variants.js';

const ui = fileURLToPath(new URL('../rp/ui/', import.meta.url));
const COLUMNS = 32;
const CELL = [14, 8];
const SIZE = [COLUMNS * CELL[0], COLUMNS * CELL[1]];
const NEAR = "(('%.12s' * #title_text) - ('%.8s' * #title_text))";
const DEEP = "(('%.4004s' * #title_text) - ('%.4000s' * #title_text))";

const title = (condition) => ({ binding_name: '#title_text', binding_condition: condition });
const view = (condition, source, target, extra = {}) => ({
  binding_type: 'view',
  binding_condition: condition,
  source_property_name: source,
  target_property_name: target,
  ...extra,
});

const label = (text, bindings) => ({
  type: 'panel',
  size: CELL,
  controls: [
    {
      text: {
        type: 'label',
        text,
        localize: false,
        size: CELL,
        font_scale_factor: 0.5,
        color: [0.9, 0.95, 1],
        ...(bindings ? { bindings } : {}),
      },
    },
  ],
});
const bound = (condition, source) => label('#text', [title(condition), view(condition, source, '#text')]);
const image = (extra = {}) => ({
  type: 'panel',
  size: CELL,
  controls: [{ fill: { type: 'image', texture: 'textures/ui/White', size: [12, 6], color: [0.2, 0.5, 0.6], ...extra } }],
});
const fromRouter = (source) => label('#text', [view('always', source, '#text', { source_control_name: 'ucost_router' })]);

const CELLS = {
  images: image(),
  anims: image({ alpha: '@ucost.fade_out' }),
  labels: label('Row ', undefined),
  far: label('Row ', undefined),
  once: bound('once', NEAR),
  visible: bound('visible', NEAR),
  always: bound('always', NEAR),
  hidden: bound('always', NEAR),
  parent: fromRouter('#near'),
  slice: bound('always', DEEP),
  slice_parent: fromRouter('#deep'),
};

function screen(name) {
  const grid = {
    type: 'grid',
    size: SIZE,
    layer: 2,
    grid_dimensions: [COLUMNS, COLUMNS],
    grid_item_template: `ucost.cell_${name}`,
    ...(name === 'hidden' ? { visible: false } : {}),
    ...(name === 'far' ? { offset: [0, 2000] } : {}),
  };
  return {
    type: 'panel',
    size: SIZE,
    layer: 60,
    controls: [
      { back: { type: 'image', texture: 'textures/ui/White', size: SIZE, color: [0.04, 0.08, 0.14] } },
      ...(CELLS[name] ? [{ cells: grid }] : []),
    ],
  };
}

const names = Object.keys(VARIANTS);
const lab = {
  namespace: 'ucost',
  fade_out: { anim_type: 'alpha', from: 1, to: 0.3, duration: 1, next: '@ucost.fade_in' },
  fade_in: { anim_type: 'alpha', from: 0.3, to: 1, duration: 1, next: '@ucost.fade_out' },
  ...Object.fromEntries(Object.entries(CELLS).map(([name, cell]) => [`cell_${name}`, cell])),
  ...Object.fromEntries(names.map((name) => [`screen_${name}`, screen(name)])),
  router: {
    type: 'collection_panel',
    size: ['100%', '100%'],
    factory: { name: 'ucost_screen', control_ids: Object.fromEntries(names.map((name) => [name, `@ucost.screen_${name}`])) },
    property_bag: { '#near': '', '#deep': '', ...Object.fromEntries(names.map((name) => [`#k§b§wu${VARIANTS[name]}`, [name]])) },
    bindings: [
      title('always'),
      view('always', "('#k' + ('%.8s' * #title_text))", '#collection_length'),
      view('always', NEAR, '#near'),
      view('always', DEEP, '#deep'),
    ],
  },
};

const OTHER_FORM = "(not (('%.7s' * #title_text) = '§b§wu'))";
const hideVanilla = [title('always'), view('always', OTHER_FORM, '#visible')];
const serverForm = {
  namespace: 'server_form',
  main_screen_content: {
    size: ['100%', '100%'],
    modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{ 'ucost_router@ucost.router': {} }] }],
  },
  long_form: { modifications: [{ array_name: 'bindings', operation: 'insert_back', value: hideVanilla }] },
};

const files = { '_ui_defs.json': { ui_defs: ['ui/ucost.json'] }, 'ucost.json': lab, 'server_form.json': serverForm };
fs.mkdirSync(ui, { recursive: true });
for (const [name, value] of Object.entries(files)) fs.writeFileSync(ui + name, JSON.stringify(value, null, 2) + '\n');
