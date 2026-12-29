// node tools/sheet.mjs out.jpg cols cell img...   Contact sheet with names
import sharp from 'sharp'; import path from 'node:path'; const [out, cols, cell, ...f] = process.argv.slice(2), C = +cols, S = +cell;
const t = await Promise.all(f.map(async (x, i) => ({ input: await sharp(x).resize(S, S, { fit: 'contain', background: '#222' }).composite([{ input: Buffer.from(`<svg width="${S}" height="22"><rect width="100%" height="100%" fill="#000a"/><text x="4" y="16" fill="#fff" font-size="14" font-family="Arial">${path.basename(x)}</text></svg>`), top: 0, left: 0 }]).png().toBuffer(), left: (i % C) * S, top: Math.floor(i / C) * S })));
await sharp({ create: { width: C * S, height: Math.ceil(f.length / C) * S, channels: 3, background: '#222' } }).composite(t).jpeg({ quality: 82 }).toFile(out);
