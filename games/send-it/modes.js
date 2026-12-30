// SEND IT!: the plug-in hub. A new mode is its own files: mode-<name>.js (rules, runs in node), mode-<name>-view.js (pictures, sound), mode-<name>-check.mjs. Add one line to MODES here and one to VIEWS in main.js.
// Rules side, every hook may be left out:   id, KINDS { id: { name, line, svg } }                shown as buttons after the lesson; a press calls start(s, kind)
//   on(s) true while it runs    start(s, kind)    act(s, who, a, out) true if the button was his    step(s, dt, out) host only, 10 times a second
//   feel(s, who, e, out)   host only: something a runner did: e = { k: 'trick', id, q, name, pts, n, mult, tw, double, x, lane } | { k: 'cash', sum, n } | { k: 'fall', x } | { k: 'land', x, v } | { k: 'at', x, y, lane } (4 times a second)
//   spawn(s, who) { x, lane, dir } where R brings him     solids(s) extra things for the place, same form as place.js (both pages must get the same)
// State: one plain object s[<id>], small, JSON. Only the host changes it. out.push({ k: 'name', ... }) reaches both pages' View.on[name](d).
// View side: class View { constructor(ctx) } ctx = { st, me, net, se, runner, sound, act(a), shout(text, sub), toast(text) };  on {};  frame(dt, s);  screen(s) html | '';  key(code) true if used;  dispose()
export const MODES = [];
export const of = (s) => MODES.find((m) => m.on?.(s)) || null;
export const act = (s, who, a, out) => MODES.some((m) => m.act?.(s, who, a, out));
export const step = (s, dt, out) => { of(s)?.step?.(s, dt, out); };
export const feel = (s, who, e, out) => { of(s)?.feel?.(s, who, e, out); };
export const spawn = (s, who) => of(s)?.spawn?.(s, who) || null;
