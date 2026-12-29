import { ed } from './ed.mjs';
ed('rules.js',["bad: 'Every dark is 1 second shorter.'","bad: 'Every dark is 2 seconds shorter.'"],["- (has('rubber') ? 1 : 0)","- (has('rubber') ? 2 : 0)"]);
ed('main.js',["- (S.tricks.includes('rubber') ? 1 : 0)","- (S.tricks.includes('rubber') ? 2 : 0)"]);
