// node tools/gen-models.mjs concept|model [keys...]   Hard cap: stops when the Meshy balance falls below FLOOR.
import fs from 'node:fs'; import { meshy, pool } from './keys.mjs';
const H = { Authorization: 'Bearer ' + meshy(), 'Content-Type': 'application/json' }, API = 'https://api.meshy.ai/openapi/v1', FLOOR = 140, SF = 'assets/_raw/state.json';
fs.mkdirSync('assets/_raw', { recursive: true }); const st = fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF)) : {}; const save = () => fs.writeFileSync(SF, JSON.stringify(st, null, 1));
const S = '. Stylised chunky 3D animated film look, exaggerated shapes, rich saturated colours, clean readable silhouette, single isolated subject, full view, three quarter front angle, plain light grey background, no text';
const bust = ', from the waist up only, cut flat at the waist, both arms resting down at the sides, facing forward';
const A = {
  boss_pit: ['A huge burly casino pit boss with a square jaw, bald head, gold tooth, thin moustache and tight burgundy pinstripe suit with bow tie' + bust, 12000],
  boss_lady: ['An elegant sinister old lady gambler with round black glasses, tall silver beehive hair, emerald velvet dress, pearls and long gloves' + bust, 12000],
  boss_magician: ['A theatrical magician with a very tall top hat, curled moustache, purple star-lined cape, white gloves, sly grin' + bust, 12000],
  mark_cowboy: ['A smug cowboy gambler with a gigantic ten gallon hat, ginger handlebar moustache, turquoise bolo tie, fringe jacket' + bust, 10000],
  mark_heiress: ['A glamorous rich heiress gambler with red bob hair, feather boa, huge diamond earrings, gold dress, haughty look' + bust, 10000],
  lighter: ['A shiny gold flip lighter with its lid open, engraved with a spade symbol, no flame', 4000],
  shoe: ['One polished two-tone brown and white leather brogue shoe with a short striped sock coming out of the top', 5000],
  dog: ['A chubby sleeping bulldog lying flat on the floor, eyes closed, tongue out', 8000],
  hero: ['A cheerful stocky stuntman in a padded orange jumpsuit and round helmet wearing one enormous horseshoe magnet strapped on his back, standing, full body, arms slightly out', 11000],
  robot: ['A small angry wind-up tin robot with stubby legs, one big round glowing yellow eye, clamp hands, dented teal metal, standing, full body', 5000],
  wrecking_ball: ['A giant rusty iron wrecking ball covered with rivets, dents and welded scrap plates, perfectly round sphere', 7000],
  machine: ['A tall chunky evil factory machine with pipes, glowing orange furnace mouth like a face, gauges and smoke stacks', 10000],
  mover: ['A cheerful stocky removal man in blue dungarees, white shirt, flat cap and huge work gloves, standing, full body, both arms stretched out to the sides', 11000],
  whale: ['A fat round happy cartoon blue whale with a white belly and small fins, side view', 9000],
  car: ['A small chunky red vintage family car, side view', 9000],
  piano: ['An upright wooden piano with ivory keys and brass candle holders', 7000],
  cow: ['A plump black and white cow with a startled face, standing, side view', 9000],
  goose: ['An angry white goose with its neck stretched forward and beak open, standing, side view', 6000],
  van: ['An old rounded cream and green removal van with an open flat loading bed at the back, side view', 10000],
  helicopter: ['A tiny round yellow helicopter with a glass bubble cockpit, side view', 9000],
  jukebox: ['A glowing 1950s jukebox with a rounded top, chrome and coloured light tubes', 7000],
  teapot: ['A round blue and white porcelain teapot with a gold lid knob', 4000],
  gymnast2: ["A cheerful athletic cartoon trampoline gymnast young man with a slightly big head, messy spiky blond hair, freckles, a cheeky lopsided grin, thick eyebrows, bright blue eyes, a plain white long-sleeved leotard with one wide white stripe, plain white gymnastics trousers and white socks, no logo, standing in a strict T-pose, arms straight out to the sides, hands open flat, legs straight and slightly apart, front view, full body, nothing in the hands",14000],
  fan_gran: ["A tiny jolly cartoon grandmother with a big grey bun, round glasses, rosy cheeks, lilac knitted cardigan, flowery skirt just above the ankles showing both legs, and pink slippers, standing in a strict T-pose, arms straight out to the sides, hands open flat, legs straight and slightly apart, front view, full body, nothing in the hands",3200],
  fan_dad: ["A big friendly cartoon dad with a round belly, ginger beard, bald head, green football shirt without any logo or text, beige shorts, socks and sandals, standing in a strict T-pose, arms straight out to the sides, hands open flat, legs straight and slightly apart, front view, full body, nothing in the hands",3200],
  fan_kid: ["An excited cartoon little girl with two black pigtails, dark brown skin, a missing front tooth in a huge smile, yellow dungarees over a striped shirt, red wellington boots, standing in a strict T-pose, arms straight out to the sides, hands open flat, legs straight and slightly apart, front view, full body, nothing in the hands",3200],
  gymnast: ['A cheerful athletic cartoon trampoline gymnast with a slightly big head, short tidy brown hair, big friendly eyes, a plain white long-sleeved leotard with one wide white stripe, plain white gymnastics trousers and white socks, no logo, standing in a strict T-pose, arms straight out to the sides, hands open flat, legs straight and slightly apart, front view, full body', 14000],
  cat: ['A smug fat ginger cat walking with its tail up, side view', 7000],
};
const call = async (m, u, b) => { const r = await fetch(API + u, { method: m, headers: H, body: b && JSON.stringify(b), signal: AbortSignal.timeout(60000) }); const t = await r.text(); if (!r.ok) throw new Error(`${u} ${r.status} ${t.slice(0, 200)}`); return JSON.parse(t); };
const bal = async () => (await call('GET', '/balance')).balance;
const wait = async (k, id) => { for (;;) { const t = await call('GET', `/${k}/${id}`); if (t.status === 'SUCCEEDED') return t; if (/FAILED|CANCELED/.test(t.status)) throw new Error(k + ' ' + t.status + JSON.stringify(t.task_error)); await new Promise(r => setTimeout(r, 5000)); } };
const dl = async (u, f) => fs.writeFileSync(f, Buffer.from(await (await fetch(u)).arrayBuffer()));
const [mode, ...only] = process.argv.slice(2), jobs = Object.entries(A).filter(([k]) => !only.length || only.includes(k)); const b0 = await bal();
await pool(jobs, 4, async ([k, [p, tris]]) => {
  if (await bal() < FLOOR + 40) throw new Error('credit floor reached'); st[k] ??= {};
  if (mode === 'concept') { if (fs.existsSync(`assets/_raw/${k}.png`)) return; const { result: id } = await call('POST', '/text-to-image', { ai_model: 'nano-banana-2', prompt: p + S, aspect_ratio: '1:1', remove_background: false }); const t = await wait('text-to-image', id); await dl(t.image_urls[0], `assets/_raw/${k}.png`); st[k].concept = id; }
  if (mode === 'model') { if (fs.existsSync(`assets/_raw/${k}.glb`)) return; if (!st[k].model) { st[k].model = (await call('POST', '/image-to-3d', { input_task_id: st[k].concept, ai_model: 'meshy-7.1', model_type: 'standard', should_remesh: true, target_polycount: tris, topology: 'triangle', should_texture: true, enable_pbr: true, texture_resolution: '2k', image_enhancement: true, target_formats: ['glb'] })).result; save(); } const t = await wait('image-to-3d', st[k].model); await dl(t.model_urls.glb, `assets/_raw/${k}.glb`); }
  save(); console.log('ok', mode, k);
});
console.log(mode, 'done. Meshy balance', await bal(), '(at start', b0 + ')');
