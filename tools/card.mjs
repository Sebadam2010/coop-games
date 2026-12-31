// The main page with only ONE game's card changed: node tools/card.mjs <page as published> <page with the new card> <game>   (prints the page)
// Without a game: node tools/card.mjs <page> <folder with games/>   takes out the cards of games that are not there.
import fs from 'node:fs'; const [a, b, g] = process.argv.slice(2), read = (f) => fs.readFileSync(f, 'utf8').replace(/\r/g, '').split('\n'), of = (l) => l.match(/^(?:<div class="g">)?<a href="games\/([a-z0-9-]+)\/"/)?.[1], page = read(a);
if (!g) process.stdout.write(page.filter((l) => !of(l) || fs.existsSync(`${b}/games/${of(l)}/index.html`)).join('\n'));
else { const mine = read(b).find((l) => of(l) === g), i = page.findIndex((l) => of(l) === g); if (mine) { if (i >= 0) page[i] = mine; else page.splice(page.findIndex((l) => of(l)) + 1, 0, mine); } process.stdout.write(page.join('\n')); }
