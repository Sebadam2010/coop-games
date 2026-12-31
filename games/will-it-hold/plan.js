// The best the weight can do: two slow passes give every beam's load for the weight at the front and at the back; in between it is a straight line.
// A small table search then finds where the weight should be along the road. Used by the planning bot and to measure how much skill can matter.
import { World, WB, PANEL } from './truss.js';
const DX = .4;
export function passes(br, cuts, cargo) { const out = []; for (const w0 of [-1, 1]) { const w = new World(br, cargo); w.unbreakable = true; for (const i of cuts) w.on[i] = 0; w.tr.w = w0; for (let i = 0; i < 40; i++) w.step(false); const rows = []; let n = 0; while (!w.tr.home && !w.tr.down && n++ < 1500) { w.input(1, w0); w.step(); const k = Math.floor((w.tr.x + WB) / DX); if (k >= 0 && !rows[k]) rows[k] = Float64Array.from(w.load()); } for (let i = 1; i < rows.length; i++) rows[i] ??= rows[i - 1]; out.push(rows); } return out; }
export function schedule(br, cuts, cargo, speed = 3) {
  const [A, C] = passes(br, cuts, cargo), n = Math.min(A.length, C.length), W = 9, B = br.beams, slew = 1.75 / speed * DX * (W - 1) / 2; if (!n) return () => 0;
  const cost = (x, j) => { if (!A[x] || !C[x]) return 0; const q = j / (W - 1); let s = 0; for (let i = 0; i < A[x].length; i++) { const r = Math.abs(A[x][i] * (1 - q) + C[x][i] * q); if (r > .85) s += (r - .85) ** 2 * 4 + (r > 1 ? .5 : 0); } return s; };
  const best = Array.from({ length: n }, () => new Float64Array(W)), to = Array.from({ length: n }, () => new Uint8Array(W)), R = Math.max(1, Math.round(slew));
  for (let x = n - 1; x >= 0; x--) for (let j = 0; j < W; j++) { let m = 1e9, a = j; if (x === n - 1) m = 0; else for (let d = -R; d <= R; d++) { const g = j + d; if (g < 0 || g >= W) continue; const v = best[x + 1][g] + Math.abs(d) * .001; if (v < m) { m = v; a = g; } } best[x][j] = cost(x, j) + m; to[x][j] = a; }
  const path = []; let j = (W - 1) / 2; for (let x = 0; x < n; x++) { path.push(j / (W - 1) * 2 - 1); j = to[x][j]; } return (tx) => path[Math.max(0, Math.min(n - 1, Math.floor((tx + WB) / DX)))] ?? 0;
}
