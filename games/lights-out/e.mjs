import { ed } from './ed.mjs';
ed('view.js',["this.delay -= dt; if (this.delay > 0) return;","this.delay -= dt; if (this.delay > 0) { this.g.visible = false; return; }"]);
ed('main.js',["<button class=\"btn alt\" data-a=\"play\" data-v=\"0\">","<button class=\"btn ${o.win < .25 ? '' : 'alt'}\" data-a=\"play\" data-v=\"0\">"],["<button class=\"btn\" data-a=\"play\" data-v=\"1\">","<button class=\"btn ${o.win < .25 ? 'alt' : ''}\" data-a=\"play\" data-v=\"1\">"]);
