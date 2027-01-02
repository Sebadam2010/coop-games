// What is said. en = the subtitle (far too polite while he is winning), real = what it means. Both are shown when you have won.
export const SFX = ['roar', 'clap', 'hum', 'cough', 'gasp', 'glass', 'lamp', 'open', 'door', 'rain', 'bar'];
const b = (ja, en, real) => ({ ja, en, real, who: 'boss' }), o = (who, ja, en) => ({ ja, en, who });
export const LINES = {
  b_open1: b('いらっしゃい…って、なんだ。ガキじゃねえか。帰れ帰れ。', 'Welcome! What a pleasure to see young people here.', 'Welc... oh. Kids. Go home.'),
  b_open2: b('おい、その楽器の持ち方、誰に習った？ 猫か？', 'May I ask who your wonderful teacher was?', 'Who taught you to hold that? A cat?'),
  b_again: b('まだいたのか。カビか、お前らは。', 'How lovely. You stayed.', 'Still here? What are you, mould?'),
  b_mock1: b('今のは…ゴミ収集車の音か？', 'What a fresh and modern sound.', 'Was that the bin lorry?'),
  b_mock2: b('うちの冷蔵庫のほうが、まだスイングしてるぞ。', 'You have a lovely sense of rhythm.', 'My fridge swings harder than you.'),
  b_mock3: b('うわ…耳が腐る。おい、誰か、塩持ってこい。', 'My ears are very grateful.', 'My ears are rotting. Somebody bring salt.'),
  b_mid1: b('ふん。三点だな。百点満点で。', 'That was very nearly perfect.', 'Three points. Out of a hundred.'),
  b_mid2: b('あーあ。眠くなってきた。', 'How relaxing.', 'You are putting me to sleep.'),
  b_hurt1: b('なっ…！ まぐれだ！ まぐれに、決まってる！', 'Oh! How delightful!', 'Wh... Luck! That was pure luck!'),
  b_hurt2: b('ちょっと待て、誰だ、こいつら呼んだの！', 'Please, do go on.', 'Hold on. Who let these two in?!'),
  b_hurt3: b('くそっ、指が、つった…！', 'I am enjoying this very much.', 'Damn it! My finger cramped!'),
  b_over1: b('遅い！ 俺の番だ！', 'Pardon me. May I?', 'Too slow! My turn!'),
  b_over2: b('どけっ！ へたくそ！', 'After you. Oh, thank you.', 'Move it, you hacks!'),
  b_over3: b('はっはっは！ 待つかよ、バーカ！', 'I do hope you do not mind.', 'Ha ha ha! Me, wait? Idiots!'),
  b_won: b('十年早い。母ちゃんのとこへ帰んな。', 'Do visit us again soon.', 'Come back in ten years. Go home to your mums.'),
  b_lost: o('boss', '……また来い。いや、来るな。……いや。来い。', 'Come back. No. Do not come back. ... No. Come back.'),
  m_open: o('mama', 'いらっしゃい。傘は、そこにね。', 'Come in. Umbrellas go there.'), m_sweat: o('mama', 'あら先生。汗、かいてるわよ。', 'Oh my, Master. You are sweating.'), m_won: o('mama', '今夜は、店のおごりよ。', 'Tonight is on the house.'),
  g_go1: o('guest', 'いいぞー！ もっとやれー！', 'Yes! Give us more!'), g_go2: o('guest', 'うわあ！ 聞いたか、今の！', 'Wow! Did you hear that?!'), g_shut: o('guest', 'よーし！ 黙らせろ！', 'That\'s it! Shut him up!') };
const TAG = { open: ['b_open1', 'b_open2'], again: ['b_again'], hurt: ['b_hurt1', 'b_hurt2', 'b_hurt3'], mock: ['b_mock1', 'b_mock2', 'b_mock3'], mid: ['b_mid1', 'b_mid2', 'b_mock1'], over: ['b_over1', 'b_over2', 'b_over3'], won: ['b_won'], lost: ['b_lost'], yes: ['g_go2', 'g_go1'], shut: ['g_shut', 'g_go1', 'g_go2'] };
// not the same one again while there is another one. Both PCs choose the same
const said = {}; export const pick = (tag, seed = 0) => { const L = TAG[tag]; if (!L) return null; const n = said[tag] = (said[tag] ?? -1) + 1; return L[(n + (seed % L.length)) % L.length]; };
