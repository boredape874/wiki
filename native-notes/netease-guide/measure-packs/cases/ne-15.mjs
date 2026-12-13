import { make } from './lib/ne-world.mjs';
export const { extraFiles, behavior, cases } = make({ big: false, small: true, water: { water_surface_color: '#ff0000', water_fog_color: '#ff0000', water_surface_transparency: 1.0, water_fog_distance: 60 }, legacy: { l0: 'ne5_arr', l1: 'ne5_arr:1', l2: 'ne5_arr:2', l5: 'ne5_arr:5', lb: 'ne5_arr:2147483648' } });
