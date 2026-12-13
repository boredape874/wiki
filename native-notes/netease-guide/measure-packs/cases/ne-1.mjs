import fs from 'node:fs';
import { root, dark, box, img, lbl, panel, TL } from './lib/jui70.mjs';

const N = 'ne1def';
const asset = (f) => fs.readFileSync(new URL(`./assets/${f}`, import.meta.url));
const always = { binding_condition: 'always' };
const custom = (renderer, x, size, property_bag, extra = {}) => ({ type: 'custom', renderer, size, offset: [x, 1], layer: 3, ...TL, ...(property_bag ? { property_bag } : {}), ...extra });
const flip = (extra) => ({ anim_type: 'flip_book', frame_count: 8, fps: 0.02, ...extra });
const cell = (x, uv) => img('textures/ne1/flip', [14, 14], { uv_size: [16, 16], uv, offset: [x, 0], layer: 1 });
const bar = (x, bag, extra = {}) => custom('progress_bar_renderer', x, [30, 10], { '#progress_bar_visible': true, '#touch_progress_bar_visible': true, '#progress_bar_total_amount': 100, ...bag }, extra);
const barCols = { primary_color: [0.4, 0.4, 1, 1], full_storage_color: [1, 0.4, 0.4] };
const titleText = { binding_name: '#hud_title_text_string', binding_name_override: '#t', ...always };
const doll = (x, bindings, extra = {}) => custom('paper_doll_renderer', x, [45, 80], extra.bag, { camera_tilt_degrees: -10, starting_rotation: 30, bindings, ...extra.props });
const counter = (cond) => panel([0, 0], [], { property_bag: { '#n': 0 }, bindings: [{ binding_type: 'view', source_property_name: '(#n + 1)', target_property_name: '#n', ...(cond ? { binding_condition: cond } : {}) }] });
const shown = (x, source) => lbl('#x', { offset: [x, 0], bindings: [{ binding_type: 'view', source_control_name: source, source_property_name: "('c' + #n)", target_property_name: '#x', ...always }] });

export const extraFiles = {
  'textures/ne1/flip.png': asset('flip.png'),
  'textures/ne1/rgb.gif': asset('rgb.gif'),
  'textures/ne1/pano.png': asset('pano.png'),
  [`ui/${N}.json`]: {
    namespace: N,
    f_uv: flip({ initial_uv: [48, 0] }),
    f_frame: flip({ initial_frame: 3 }),
    f_none: flip({}),
  },
};

export const cases = [
  { id: 'n08-flipbook', root: root(16, { uv: cell(0, `@${N}.f_uv`), frame: cell(20, `@${N}.f_frame`), none: cell(40, `@${N}.f_none`), ref0: cell(80, [0, 0]), ref3: cell(100, [48, 0]) }) },
  { id: 'n04-panorama', root: root(34, { bg: dark(34), with: custom('panorama_renderer', 0, [60, 32], { '#texture': 'textures/ne1/pano', '#texture_file_system': 'InUserPackage' }), without: custom('panorama_renderer', 70, [60, 32]), offs: custom('panorama_renderer', 140, [60, 32], { '#texture': 'textures/ne1/pano', '#texture_file_system': 'InUserPackage', '#uv_offset_x': 0.5 }) }) },
  { id: 'n04-gif', root: root(34, { bg: dark(34), noext: custom('animated_gif_renderer', 0, [32, 32], { '#gif_path': 'textures/ne1/rgb' }), ext: custom('animated_gif_renderer', 40, [32, 32], { '#gif_path': 'textures/ne1/rgb.gif' }), paused: custom('animated_gif_renderer', 80, [32, 32], { '#gif_path': 'textures/ne1/rgb.gif', '#pause_gif': true }), none: custom('animated_gif_renderer', 120, [32, 32]) }) },
  { id: 'n04-qr', root: root(42, { bg: dark(42), with: custom('qr_code_renderer', 0, [40, 40], { '#qr_code_content': 'https://wiki.mcbe.dev/ne1' }), without: custom('qr_code_renderer', 50, [40, 40]), empty: custom('qr_code_renderer', 100, [40, 40], { '#qr_code_content': '' }) }) },
  { id: 'n04-bar-half', root: root(12, { bg: dark(12), plain: bar(0, { '#progress_bar_current_amount': 50 }, barCols), storage: bar(35, { '#progress_bar_current_amount': 50, is_storage_bar: true }, barCols), dur: bar(70, { '#progress_bar_current_amount': 50, is_durability: true }, barCols) }) },
  { id: 'n04-bar-full', root: root(12, { bg: dark(12), plain: bar(0, { '#progress_bar_current_amount': 100 }, barCols), storage: bar(35, { '#progress_bar_current_amount': 100, is_storage_bar: true }, barCols), dur: bar(70, { '#progress_bar_current_amount': 100, is_durability: true }, barCols) }) },
  { id: 'n20-rate', root: root(12, { bg: dark(12), ne1_ca: counter('always'), ne1_cv: counter('always_when_visible'), ne1_cd: counter(null), la: shown(0, 'ne1_ca'), lv: shown(70, 'ne1_cv'), ld: shown(140, 'ne1_cd') }) },
  {
    id: 'n04-doll',
    root: root(82, {
      bg: dark(82),
      ne1_t: panel([0, 0], [], { bindings: [titleText] }),
      ctl: doll(0, []),
      played: doll(55, [{ binding_type: 'view', source_control_name: 'ne1_t', source_property_name: '#t', target_property_name: '#animation_to_play', ...always }]),
      rot: doll(110, [], { bag: { '#skin_rotation': true }, props: { rotation: 'auto' } }),
      rotkey: doll(165, [], { bag: { '#custom_rot_y': 90.0 }, props: { rotation: 'custom_y' } }),
    }),
  },
];
