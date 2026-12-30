// Stands in for modes.js until the game's builder has written it: versus.js and mode-more.js behind one face. Used by mode-more-check.mjs and the browser test.
import * as VS from '../versus.js'; import * as MM from '../mode-more.js';
const L = [VS, MM], first = (n) => (...a) => { for (const m of L) if (m[n]?.(...a)) return true; return false; }, all = (n) => (...a) => { for (const m of L) m[n]?.(...a); }, here = (s) => L.find((m) => m.on(s));
export const on = (s) => !!here(s), act = first('act'), step = first('step'), leave = first('leave'), feel = all('feel'), back = all('back'), go = all('go'), body = all('body'), heard = all('heard'), run = all('run'), rival = (H, u, was) => { VS.rival(H, u, was); }, stage = (s) => here(s).stage(s), wish = (H) => here(H.se.s).wish(H), of = here;
