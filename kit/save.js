// Runs and records kept in this browser. Every call is safe when storage is blocked.
//   saveRun(game, data, text, mode)   data: anything JSON; text: short, shown on the "Carry on" button ("Boss 2, $850")
//   loadRun(game) -> {data,text,mode,at} | null;   clearRun(game)
//   finish(game, {id, won, mode, note})   call on BOTH pages when a run ends; the same id only counts once
//   records(game) -> {runs, wins, best:{relaxed,normal,nasty}, note}
const get = (k) => { try { return JSON.parse(localStorage[k] || 'null'); } catch { return null; } }, put = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} };
export const MODES = ['relaxed', 'normal', 'nasty'];
export const saveRun = (g, data, text = '', mode = 'normal') => put('duoRun-' + g, { v: 1, at: Date.now(), data, text, mode });
export const loadRun = (g) => { const r = get('duoRun-' + g); return r && r.v === 1 && Date.now() - r.at < 7 * 864e5 ? r : null; };
export const clearRun = (g) => { try { delete localStorage['duoRun-' + g]; } catch {} };
export const records = (g) => ({ runs: 0, wins: 0, best: {}, note: '', ...get('duoRec-' + g) });
export const finish = (g, { id, won, mode = 'normal', note = '' }) => { const r = records(g); if (id && r.last === id) { if (won && !r.lastWon) { r.lastWon = true; r.wins++; r.best[mode] = (r.best[mode] || 0) + 1; if (note) r.note = note; put('duoRec-' + g, r); } return r; } /* lost, tried again and won: still one run */ r.last = id; r.lastWon = !!won; r.runs++; if (won) { r.wins++; r.best[mode] = (r.best[mode] || 0) + 1; if (note) r.note = note; } put('duoRec-' + g, r); return r; };
export const room = { get: (g) => { const r = get('duoRoom-' + g); return r && Date.now() - r.at < 12 * 36e5 ? r.code : null; }, set: (g, code) => put('duoRoom-' + g, { code, at: Date.now() }) };
export const live = { get: (g) => { try { return sessionStorage['duoLive-' + g] === '1'; } catch { return false; } }, set: (g) => { try { sessionStorage['duoLive-' + g] = '1'; } catch {} } };
