// node tools/gen-audio.mjs sfx|music|voice   Skips files that exist. Stops if credits fall below FLOOR.
import fs from 'node:fs'; import { eleven, pool } from './keys.mjs';
const KEY = eleven(), H = { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, API = 'https://api.elevenlabs.io/v1/', FLOOR = 100000;
const dry = ', close microphone, dry, no background noise, no music, no voices';
const SFX = {
  // shared cards, chips, reward
  card_flick: ['A single thick playing card flicked fast across felt, crisp papery swish and snap' + dry, .5], card_land: ['A heavy playing card slapped down on a felt table, short satisfying thwack' + dry, .5],
  card_flip: ['A single playing card flipped over, crisp snap' + dry, .5], card_grab: ['A card snatched quickly off a table, short papery swipe' + dry, .5],
  chips_bet: ['A stack of heavy clay poker chips pushed into a pile, rich clinking clatter' + dry, 1], chips_win: ['A huge avalanche of clay poker chips and gold coins pouring onto a wooden table, long glittering satisfying cascade' + dry, 3],
  chip_one: ['One heavy clay poker chip clinks onto another, one clean bright click' + dry, .5], ui_click: ['A short soft wooden button click, warm and tactile' + dry, .5],
  win_small: ['A short jazzy brass and vibraphone win sting, bright and cheeky, one second', 1.4], win_big: ['A huge triumphant big band brass jackpot fanfare with cymbal crash and glittering bells, casino jackpot', 4], win_epic: ['An outrageous over the top orchestral and big band jackpot fanfare, timpani, choir-like brass swell, slot machine bells, final huge chord', 6],
  lose: ['A sad comedic muted trombone wah wah descending, short', 1.8], ready: ['A bright two note bell ding, friendly confirm sound' + dry, .6], tick: ['One tense clock tick, sharp wooden tock' + dry, .5], heartbeat: ['One deep tense cinematic heartbeat, lub dub, low bass' + dry, .9], riser: ['A tense cinematic riser building suspense for a reveal, strings and rushing air, cut off suddenly', 3],
  explosion: ['A big chunky cartoon explosion with deep bass boom and debris crumbling' + dry, 2.2], glass: ['A big window smashing, bright glass shatter and tinkling shards' + dry, 1.5], wood_break: ['A wooden table smashing apart, loud splintering crack and planks falling' + dry, 1.5],
  // lights out
  lights_off: ['A heavy industrial breaker switch thrown, loud clunk, electric hum dying down to silence, power cut' + dry, 1.6], lights_on: ['A loud electric breaker clunk and fluorescent lights buzzing and flickering back on' + dry, 1.2], lighter_flick: ['A metal flip lighter opened with a clink and struck, flame whoosh' + dry, .9], lighter_toss: ['A metal lighter spinning through the air, small whooshes and jingles, then caught in a hand' + dry, .8],
  table_slam: ['A giant heavy fist slamming a wooden poker table, deep boom, chips jumping' + dry, 1.1], knuckles: ['Big knuckles cracking loudly, menacing crunchy pops' + dry, 1], boss_grab: ['A long stretchy springy arm shooting out and snatching something, rubbery whip and slap, cartoon' + dry, .8],
  bulb_pop: ['A light bulb popping with an electric spark' + dry, .7], wave_crash: ['A huge flood of water bursting through a door and crashing' + dry, 3], fire_whoosh: ['A huge fireball whoosh roaring past' + dry, 1.8],
  // under the table
  duck: ['Quick cloth rustle and creak of a wooden chair as a person ducks down' + dry, .6], shoe_hook: ['A leather shoe scuffing and dragging a card on a wooden floor, short scrape' + dry, .5], card_slide: ['A stiff card sliding fast along a polished wooden floor, smooth hiss' + dry, .8], card_bounce: ['A stiff card bouncing off a wooden chair leg, small sharp tick' + dry, .5],
  alert: ['A sharp suspenseful cartoon sting, sudden string stab, someone turning to look', 1], caught: ['A loud police whistle and a table slam, busted moment, comedic' + dry, 1.6], dog_yip: ['A small sleeping dog woken up, one short grumpy cute yip' + dry, .6], table_flip: ['An angry man flipping a poker table, wooden crash, chips and glasses flying everywhere' + dry, 2.2],
  // scrapball
  magnet_loop: ['A powerful electromagnet humming, deep throbbing electric buzz, steady seamless loop' + dry, 3, { loop: true }], ball_whoosh: ['A gigantic heavy wrecking ball swinging fast past the camera, deep massive whoosh' + dry, 1], ball_drop: ['A gigantic iron ball dropping on concrete, enormous deep metal thud' + dry, 1.3],
  crunch_1: ['A small tin robot crushed flat, crunchy metal squash with springs popping out, satisfying cartoon' + dry, .6], crunch_2: ['A metal can robot smashed, short punchy metallic crunch and a bolt pinging away' + dry, .6], crunch_3: ['Several tin robots flattened at once by something heavy, thick crunchy metal pile-up' + dry, .9],
  squash: ['A cartoon character flattened, comedic wet splat with a squeaky toy squeak' + dry, .9], pass_perfect: ['A bright heroic metallic ping with shimmering tail, perfect timing sound' + dry, .7], grow: ['Scrap metal clanging and locking together into something bigger, rising in pitch, power up' + dry, 1.1], machine_break: ['An enormous industrial machine exploding, metal tearing, boom, sparks and falling scrap' + dry, 3], robot_chatter: ['A small angry tin robot making short beeps and boops' + dry, .8], shredder_loop: ['An industrial metal shredder grinding, menacing steady seamless loop' + dry, 3, { loop: true }],
};
const inst = '. Instrumental only, steady tempo throughout, no long intro, no ending, no fade out, loops cleanly, leaves space for sound effects.';
const MUSIC = {
  lights_out: ['Sneaky smoky noir casino jazz, 100 BPM, upright walking bass, brushed drums, muted trumpet, vibraphone, finger snaps, mischievous heist mood' + inst, 60000],
  lights_dark: ['Frantic tiptoe heist chase music, 150 BPM, pizzicato strings, bongos, ticking percussion, pulsing upright bass, tense but funny' + inst, 30000],
  under_the_table: ['Cheeky gypsy jazz caper, 118 BPM, bouncy acoustic guitar, clarinet, accordion, upright bass, sly comedic card cheats' + inst, 60000],
  scrapball: ['High energy industrial funk rock, 135 BPM, slap bass, crunchy distorted guitar riffs, clanging metal percussion, big drums, fun destruction' + inst, 60000],
};
const G = 'JBFqnCBsd6RMkjVDRZzb', B = 'nPczCjzI2devNBz1zQrb', W = 'pFZP5JQG7iQjIQuC4Bku', M = 'onwK4e9ZLuTAKqWW03F9';
const VOICE = {
  pit_intro: [B, 'Sit down, boys. Nobody leaves my table with my money.'], pit_dark: [B, "Hey! Who touched the lights?"], pit_steal: [B, "Mine now."], pit_steal2: [B, "Ha! I'll take that."], pit_junk: [B, "What the... this card is garbage!"], pit_win: [B, 'Pay up, suckers.'], pit_lose: [B, 'That is impossible. Impossible!'], pit_bust: [B, 'No! My casino!'],
  lady_intro: [W, 'I cannot see you, darlings. But I can hear every little card you move.'], lady_dark: [W, 'Ah. Now we are all equal.'], lady_steal: [W, 'I heard that.'], lady_win: [W, 'How sweet. How foolish.'], lady_lose: [W, 'You two sound very lucky. Too lucky.'], lady_bust: [W, 'Well played, my darlings. Well played.'],
  magic_intro: [G, 'Watch closely, gentlemen. Nothing here is what it seems.'], magic_dark: [G, 'And now... the vanishing act!'], magic_steal: [G, 'Is this your card? Not any more!'], magic_swap: [G, 'Abracadabra!'], magic_win: [G, 'Ta da! Your money has disappeared.'], magic_lose: [G, 'That was not in the rehearsal!'], magic_bust: [G, 'My greatest trick... ruined!'],
  utt_look: [M, 'What was that?'], utt_look2: [M, 'Hmm. Somebody is up to something.'], utt_caught: [M, 'Caught you! Cheater!'], utt_flop: [M, 'The flop.'], utt_turn: [M, 'The turn.'], utt_river: [M, 'The river.'], utt_show: [M, 'Show your cards.'], utt_clear: [M, 'I do not like you two. Not one bit.'],
  scrap_go: [B, 'Smash everything!'], scrap_perfect: [B, 'Perfect!'], scrap_ouch: [B, 'Flattened!'], scrap_break: [B, 'Demolished!'], scrap_streak: [B, 'Unstoppable!'], scrap_win: [B, 'Total destruction! You magnificent maniacs!'], scrap_over: [B, 'Game over. The robots win.'],
};
const left = async () => { const j = await (await fetch(API + 'user/subscription', { headers: H })).json(); return j.character_limit - j.character_count; };
const post = async (url, body, file) => { if (fs.existsSync(file)) return; if (await left() < FLOOR) throw new Error('credit floor reached');
  const r = await fetch(API + url, { method: 'POST', headers: H, body: JSON.stringify(body), signal: AbortSignal.timeout(170000) }); if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200)); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); console.log('ok', file); };
const what = process.argv[2], t0 = await left();
if (what === 'sfx') await pool(Object.entries(SFX), 4, ([k, [text, s, x = {}]]) => post('sound-generation?output_format=mp3_44100_128', { text, duration_seconds: Math.max(.5, s), prompt_influence: .6, model_id: 'eleven_text_to_sound_v2', ...x }, `assets/sfx/${k}.mp3`));
if (what === 'music') await pool(Object.entries(MUSIC), 2, ([k, [prompt, ms]]) => post('music?output_format=mp3_44100_128', { prompt, music_length_ms: ms, force_instrumental: true }, `assets/music/${k}.mp3`));
if (what === 'voice') await pool(Object.entries(VOICE), 3, ([k, [v, text]]) => post(`text-to-speech/${v}?output_format=mp3_44100_128`, { text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: .35, similarity_boost: .8, style: .6 } }, `assets/voice/${k}.mp3`));
console.log(what, 'done. credits left', await left(), '(at start', t0 + ')');
