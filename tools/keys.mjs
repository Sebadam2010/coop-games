// Reads API keys from the sibling Roblox projects at run time. Never prints or copies them.
import fs from 'node:fs';
const R = new URL('../../../RobloxGames/', import.meta.url);
const read = (names) => { for (const n of names) { const u = new URL(n, R); if (fs.existsSync(u)) return fs.readFileSync(u, 'utf8').replace(/\s/g, ''); } throw new Error('key file not found'); };
export const eleven = () => read(['TreeEvolution/.elevenlabs-key', 'AntHighway/.elevenlabs-key']);
export const meshy = () => read(['TreeEvolution/.meshy-key', 'AntHighway/.meshy-key']);
export async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const x = q.shift(); try { await fn(x); } catch (e) { console.log('FAIL', x[0] ?? x, e.message.slice(0, 250)); } } })); }
