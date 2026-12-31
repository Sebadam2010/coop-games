// The lands as plain numbers (no three.js) and the holes in them. One land is "on" at a time: use('village'); gh = height of the ground, wet = water, surf = what the ground is made of.
// x to the right, z towards the first tee, y up, metres.
import * as VI from './village.js'; import * as HA from './harbour.js'; import * as FA from './fair.js';
export let L = null; export const LANDS = {}; export const use = (name) => (L = LANDS[name]); export const land = (name, o) => { LANDS[name] = { name, ...o }; };
export const gh = (x, z) => L.gh(x, z), wet = (x, z, m = 0) => L.wet(x, z, m), surf = (x, z) => L.surf ? L.surf(x, z) : 'grass';
export const LEVELS = [];
land('village', VI.LAND); land('harbour', HA.LAND); land('fair', FA.LAND); LEVELS.push(...VI.HOLES, ...HA.HOLES, ...FA.HOLES); use('village');
