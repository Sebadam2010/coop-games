// All the prompts and full-screen cards. One short prompt at a time, and each player is told what HE does.
const h = (t, b) => `<span class="h">${t}</span>${b}`;
export function lessonText({ S, me, bro, stage, seen, faceHTML: f, myBalls, R }) {
  const ph = S.phase, mine = S.turn === me, K = f(3);
  if (ph === 'shake') return S.slam[me] ? '' : h('Shake!', 'Click to slam your cups down');
  if (S.les === 1) {
    if (ph === 'climb') { const c = S.claims.length;
      if (c === 0) return mine ? stage.col < 0 ? h('Ten dice, one goal: matching tops', `Drag your ${f(1)} onto the glowing square`) : seen(stage.die, bro) !== 3 ? h('Turn it', `Right click until HE SEES ${K}. That side lands on top when he knocks it over`) : h('Now promise', 'Press PROMISE FIVE KINGS. It also earns you a ball') : h('Your brother goes first', 'He pushes out one die. In a real hand that is the only hint you get');
      if (c === 1) return mine ? stage.col < 0 ? h('He turned a king towards you', `You can knock that side up. Drag your ${f(0)} onto the square in front of it`) : seen(stage.die, me) !== 3 ? h('Turn it', `Right click until YOU SEE ${K}`) : h('Two in a row', 'One roll knocks both over. Promise SIX KINGS') : h('He is building on your die', 'Dice that stand close fall in one roll');
      return mine ? h('Six is plenty', 'Press LIFT. The cups go up, and then you two make it true') : h('Your brother can lift now', 'Nobody may lift his own promise'); }
    if (ph === 'reveal') return h('Count the kings', `A ${f(5)} matches anything`);
    if (ph === 'make') return !myBalls ? h('His turn to roll', 'Talk to him: what do you see on your side?') : me === 0 ? h('Point at his marked die', `Its ${K} side faces you. Hold the mouse, pull back, let go when the line swings over it`) : h('Point at your row', `Hold the mouse, pull back to KNOCKS A ROW, let go when the line is on it`);
    if (ph === 'choice') return h('You made it true!', 'Both click TAKE. ONE MORE is for the brave');
  }
  if (S.les === 2) { if (ph === 'climb') return mine ? S.claims.length ? h('Your turn', 'Promise one more, any face, or LIFT') : h('Practice again: you decide', 'Pick a face many dice show. Push out a die with a good side for one of you') : S.claims.length ? '' : h('Last practice', 'Cups stay up this once, so look at his dice too'); if (ph === 'make' && !S.shots) return h('Make it true', 'Each of you sees other sides. Ask what he sees'); return ''; }
  if (S.table === 0 && S.hand === 1 && ph === 'climb' && S.claims.length < 2) return mine ? h('Cups down now', 'He cannot see your dice. Do not say what you have: push a die out instead') : h('Say nothing', 'Watch which die he pushes out and which side he turns to you');
  return '';
}
const btn = (S, me, t, a = 'go') => `<button class="btn ${S.go[me] ? 'alt' : 'hot'}" data-a="${a}">${S.go[me] ? 'Waiting for your brother' : t}</button>`;
export function panelHTML({ S, me, bro, R, faceHTML: f, jar, D, showing }) {
  const ph = S.phase;
  if (ph === 'intro') { const left = S.again; return `<div class="box"><h2>TABLE ${S.table + 1} OF 4</h2><h1>${R.TABLES[S.table]}</h1><p>Win <b style="color:var(--gold)">${S.price} chips</b> in three hands.${S.chips ? ` You bring ${S.chips}.` : ''}</p><div class="stats" style="grid-template-columns:repeat(5,1fr);text-align:center">${[5, 6, 7, 8, 9].map((n) => `<div><b>${R.pay(n)}</b>${n} matching</div>`).join('')}</div>${S.twist.map((t) => `<p><span class="tw" style="font-size:20px">${R.TWISTS[t][0]}</span><br>${R.TWISTS[t][1]}</p>`).join('')}<p style="opacity:.85">Ten matching wins the jar: <b style="color:var(--gold)">${S.jar} chips</b>. Broken promises feed it.${left ? ` If you fail, you get ${left === 1 ? 'one more try' : left + ' more tries'} at a table.` : ' No second tries.'}</p>${btn(S, me, 'SIT DOWN')}</div>`; }
  if (ph === 'pick') { const o = S.offers[me], p = S.picks[me]; return `<div class="box"><h2>TABLE BEATEN</h2><h1>SWAP IN ONE DIE</h1><p>It replaces one of your five for the rest of the run. Your brother does not see what you take.</p><div class="cards">${o.map((k, i) => `<div class="card ${p === i ? 'on' : ''}" data-a="pick" data-v="${i}">${k.kind === 'twin' ? f(k.f) + f(k.f) : k.kind === 'wild' || k.kind === 'steel' ? f(5) + f(5) : f(k.f) + f(k.f)}<b>${R.KINDS[k.kind][0]}</b>${R.KINDS[k.kind][1]}</div>`).join('')}</div><p>${p == null ? 'Click one' : S.picks[bro] == null ? 'Waiting for your brother' : 'Next table...'}</p></div>`; }
  if (ph === 'win' || ph === 'lose') { if (showing) return ''; const w = ph === 'win', t = S.st, n = t.best;
    return `<div class="end"><h1>${w ? 'THE HOUSE IS BEATEN' : 'OUT OF HANDS'}</h1><p class="sub">${w ? 'All four tables. She wants to see your dice.' : `Table ${S.table + 1} wanted ${S.price} chips, you had ${S.chips || 'none'}.`}</p><div class="pic"></div><h2>${n ? `${R.NUM[n].toUpperCase()} ${R.WORD[t.bestF].toUpperCase()}` : 'NOT ONE PROMISE KEPT'}</h2><p class="sub">${n ? 'your best hand' : 'The jar loves you'}. The jar holds ${S.jar} and waits for next time.</p><div class="stats">${funny(S, me, bro).map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div>${btn(S, me, 'PLAY AGAIN')}</div>`; }
  return '';
}
// Four lines worth reading out loud. Nothing that did not happen, no zeros.
function funny(S, me, bro) { const t = S.st, q = t.p, out = [], add = (w, a, b) => out.push([w, a, b]), top = (k) => { const v = Math.max(q[0][k], q[1][k]); return { v, tie: q[0][k] === q[1][k], who: q[0][k] === q[1][k] ? 'Both of you' : q[me][k] === v ? 'You' : 'Your brother' }; }, s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`; let x;
  if (t.tens) add(99, t.tens > 1 ? `${t.tens} times ten` : 'Ten of a kind', 'Tell people. They will not believe you');
  if ((x = top('bad')).v > 1) add(80 + x.v, x.who, `ruined ${s(x.v, 'perfectly good dice').replace('dices', 'dice')}${x.tie ? ' each' : ''}`);
  if (t.more) add(78, `One more: ${t.moreWon ? t.moreWon + ' of ' + t.more : 'never'}`, t.moreWon === t.more ? 'paid off. Do not get used to it' : t.moreWon ? 'paid off. You remember that one' : `${t.more === 1 ? 'You tried once' : 'You tried ' + t.more + ' times'}. Worth it`);
  if ((x = top('soft')).v) add(70 + x.v * 3, x.who, `rolled ${s(x.v, 'ball')}${x.tie ? ' each' : ''} too gently to wake a die`);
  if (t.cat[1]) add(76, 'The cat', `ruined ${s(t.cat[1], 'die').replace('dies', 'dice')}. No regrets`); else if (t.cat[0]) add(76, 'The cat', 'helped you. She will bring it up again');
  if ((x = top('row')).v > 2) add(74 + x.v, `Row of ${x.v}`, `in one roll, by ${x.who.toLowerCase()}`);
  if ((x = top('clips')).v > 1) add(60 + x.v, x.who, `spun ${x.v} dice${x.tie ? ' each' : ''} like tops`);
  if ((x = top('good')).v) add(66, x.who, `turned ${s(x.v, 'die').replace('dies', 'dice')}${x.tie ? ' each' : ''} the right way`);
  if (t.made) add(64, t.made === t.hands ? 'Every promise' : `${t.made} of ${t.hands} promises`, t.made === t.hands ? 'kept. Suspicious' : 'kept. The rest was poetry'); if (t.tojar) add(62, s(t.tojar, 'chip'), 'fed to the jar. It says thanks');
  return out.sort((a, b) => b[0] - a[0]).slice(0, 4).map(([, a, b]) => [a, b]); }
