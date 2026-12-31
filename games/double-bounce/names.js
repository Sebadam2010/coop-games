// DOUBLE BOUNCE: what a trick name means, in plain words. Each PC chooses for itself: simple names, or names with their meaning.
//   explain('Rudy (tuck)') -> 'Front somersault with 1½ twists'     '' where the name already says it
//   ex(name)  the same, but '' while the simple names are chosen
const F = 'Front somersault', B = 'Back somersault', DF = 'Double front somersault', DB = 'Double back somersault', H = ' with ½ twist', O = ' with 1 full twist', W = (n) => ` with ${n} twists`;
const MEAN = {
  'Barani': F + H, 'Full front': F + O, 'Rudy': F + W('1½'), 'Randy': F + W('2½'), 'Adolph': F + W('3½'),
  'Back half': B + H, 'Back full': B + O, 'Back 1½ twist': B + W('1½'), 'Double full': B + W(2), 'Triple full': B + W(3),
  'Crash dive': '¾ front somersault onto your back', 'Lazy back': '¾ back somersault onto your front',
  'Ball out': 'From your back: 1¼ front somersault to your feet', 'Barani ball out': 'From your back: 1¼ front somersault' + H, 'Rudy ball out': 'From your back: 1¼ front somersault' + W('1½'), 'Randy ball out': 'From your back: 1¼ front somersault' + W('2½'), 'Double ball out': 'From your back: 2¼ front somersaults to your feet',
  'Cody': 'From your front: 1¼ back somersault to your feet', 'Full Cody': 'From your front: 1¼ back somersault' + O, 'Double Cody': 'From your front: 2¼ back somersaults to your feet',
  'Cradle': 'From your back: ½ somersault' + H + ', land on your back', 'Swivel hips': 'Seat to seat' + H, 'Roller': 'Seat to seat' + O, 'Cat twist': 'Back to back' + O,
  'Double back': '2 back somersaults in one jump', 'Double front': '2 front somersaults in one jump', 'Triple back': '3 back somersaults in one jump', 'Triple front': '3 front somersaults in one jump', 'Quad back': '4 back somersaults in one jump', 'Quad front': '4 front somersaults in one jump',
  'Back half-in': DB + ', ½ twist in the first', 'Back half-out': DB + ', ½ twist in the second', 'Barani-in': DF + ', ½ twist in the first', 'Half-out': DF + ', ½ twist in the second',
  'Back half-in half-out': DB + ', ½ twist in each', 'Half-in half-out': DF + ', ½ twist in each', 'Full-in': DB + ', full twist in the first', 'Full-out': DB + ', full twist in the second', 'Front Full-in': DF + ', full twist in the first', 'Front Full-out': DF + ', full twist in the second',
  'Full-half': DF + ', full twist, then ½ twist', 'Rudy-in': DF + ', 1½ twists in the first', 'Rudy-out': DF + ', 1½ twists in the second', 'Full-in full-out': DB + ', full twist in each', 'Double full double back': DB + W(2), 'Miller': DB + W(3), 'Randy-out': DF + W('2½'), 'Triffis': 'Triple front somersault' + H,
  '1½ twist jump': 'Turn 1½ times, stand on your feet', 'Back drop with full twist': 'Fall back, turn once, land on your back', 'Front drop with full twist': 'Fall forward, turn once, land on your front', 'Double back with full twist': DB + ', full twist in the second', 'Double front with half twist': DF + ', ½ twist in the second', 'Double back with half twist': DB + ', ½ twist in the second',
  'Tuck jump': 'Pull your knees to your chest', 'Pike jump': 'Straight legs up, touch your toes', 'Seat drop': 'Land sitting, legs straight', 'Back drop': 'Land flat on your back', 'Front drop': 'Land flat on your front', 'Knee drop': 'Land on your knees',
};
const PART = { seat: 'your seat', knees: 'your knees', back: 'your back', front: 'your front' };
export function explain(name) {
  let n = String(name || '').replace(/ \((tuck|pike|straight)\)$/, ''), to = ''; if (MEAN[n]) return MEAN[n];
  if (/^\d?[¼½¾]|^\d[¼½¾]/.test(n) && / (back|front) somersault to /.test(n)) { const [, k, d, p] = /^(\S+) (back|front) somersault to (\w+)/.exec(n); return `${{ '1¼': 'One turn and a quarter', '1¾': 'Nearly two turns', '2¼': 'Two turns and a quarter', '2¾': 'Nearly three turns' }[k] || k} ${d === 'back' ? 'backwards' : 'forwards'}, land on ${PART[p]}`; }
  n = n.replace(/ to (seat|knees|back|front)$/, (_, p) => ((to = p), '')); const m = MEAN[n];
  return m && to ? `${m}, land on ${PART[to]}` : '';
}
let on = true; try { on = localStorage.dbNames !== 'simple'; } catch {}
export const explained = () => on;
export function flip() { on = !on; try { localStorage.dbNames = on ? 'explained' : 'simple'; } catch {} return on; }
export const ex = (name) => (on ? explain(name) : '');
