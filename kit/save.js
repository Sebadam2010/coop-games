// Runs and records kept in this browser. Every call is safe when storage is blocked.
//   saveRun(game, data, text, mode)   data: anything JSON; text: short, shown on the "Carry on" button ("Boss 2, $850")
//   loadRun(game) -> {data,text,mode,at} | null;   clearRun(game)
//   finish(game, {id, won, mode, note})   call on BOTH pages when a run ends; the same id only counts once
//   records(game) -> {runs, wins, best:{relaxed,normal,nasty}, note}
//   shelve(game)                  put the run aside for a new one;  shelf(game) -> runs put aside, newest first;  pick(game, key) takes one back and puts the present one aside
//   history(game) -> [{at,won,mode,note}]  finished runs, newest first, on both PCs
const get = (k) => { try { return JSON.parse(localStorage[k] || 'null'); } catch { return null; } }, put = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} };
export const MODES = ['relaxed', 'normal', 'nasty'];
const write = (k, v) => { try { localStorage[k] = JSON.stringify(v); return true; } catch { return false; } }, SHELF = 12, HIST = 60, OLD = 90 * 864e5;
// storage full: the oldest run on the shelf makes room for the one being played
export const saveRun = (g, data, text = '', mode = 'normal') => { const now = Date.now(), r = { v: 1, at: now, born: get('duoRun-' + g)?.born || now, data, text, mode }; while (!write('duoRun-' + g, r)) { const l = shelf(g); if (!l.length) return; l.pop(); write('duoShelf-' + g, l); } };
export const shelf = (g) => { const l = get('duoShelf-' + g); return Array.isArray(l) ? l.filter((r) => r?.v === 1 && Date.now() - r.at < OLD) : []; };
export const shelve = (g) => { const r = get('duoRun-' + g); if (r?.v === 1 && r.at - (r.born || 0) > 45000) { /* a run of a few seconds is not worth keeping */ const l = [{ ...r, key: r.at.toString(36) }, ...shelf(g)].slice(0, SHELF); while (!write('duoShelf-' + g, l)) { if (l.length < 2) return false; l.pop(); } } clearRun(g); return true; };
export const pick = (g, key) => { const l = shelf(g), r = l.find((x) => x.key === key); if (!r) return null; if (!write('duoShelf-' + g, l.filter((x) => x !== r))) return null; shelve(g); put('duoRun-' + g, { ...r, key: undefined }); return r; };
export const history = (g) => { const l = get('duoHist-' + g); return Array.isArray(l) ? l : []; };
export const loadRun = (g) => { const r = get('duoRun-' + g); return r && r.v === 1 && Date.now() - r.at < OLD ? r : null; };
export const clearRun = (g) => { try { delete localStorage['duoRun-' + g]; } catch {} };
export const records = (g) => ({ runs: 0, wins: 0, best: {}, note: '', ...get('duoRec-' + g) });
export const finish = (g, { id, won, mode = 'normal', note = '' }) => { const r = records(g), h = history(g); if (id && r.last === id) { if (won && !r.lastWon) { if (h[0]?.id === id) { Object.assign(h[0], { won: true, note }); put('duoHist-' + g, h); } r.lastWon = true; r.wins++; r.best[mode] = (r.best[mode] || 0) + 1; if (note) r.note = note; put('duoRec-' + g, r); } return r; } /* lost, tried again and won: still one run */ h.unshift({ id, at: Date.now(), won: !!won, mode, note }); put('duoHist-' + g, h.slice(0, HIST)); r.last = id; r.lastWon = !!won; r.runs++; if (won) { r.wins++; r.best[mode] = (r.best[mode] || 0) + 1; if (note) r.note = note; } put('duoRec-' + g, r); return r; };
export const room = { get: (g) => { const r = get('duoRoom-' + g); return r && Date.now() - r.at < 12 * 36e5 ? r.code : null; }, set: (g, code) => put('duoRoom-' + g, { code, at: Date.now() }) };
export const live = { get: (g) => { try { return sessionStorage['duoLive-' + g] === '1'; } catch { return false; } }, set: (g) => { try { sessionStorage['duoLive-' + g] = '1'; } catch {} } };
// a new run was asked for: remembered over one reload of this tab ('H' or 'G' and the room)
export const fresh = { set: (g, v) => { try { sessionStorage['duoNew-' + g] = v; delete sessionStorage['duoLive-' + g]; } catch {} }, take: (g) => { try { const v = sessionStorage['duoNew-' + g] || null; delete sessionStorage['duoNew-' + g]; return v; } catch { return null; } } };
