// Draws public/og.png, the card shown when the site is linked: the homepage's
// opening screen in small, its words on the left and the Ising field on the right.
// Run by hand: npm run og
import { readFile, writeFile } from 'node:fs/promises';
import { ImageResponse } from 'next/og.js';

const W = 1200, H = 630, GAP = 15;
const INK = '#e8e8e8', DIM = '#999', GROUND = '#141414';

// Seeded, so the card only changes when this file does
let seed = Number(process.argv[2] ?? 7);
const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// The same field as the page: Metropolis steps just below the critical point
const cols = 36, rows = H / GAP;
const x = Int8Array.from({ length: cols * rows }, () => (random() < 0.5 ? 1 : -1));
for (let k = 0; k < x.length * 90; k++) {
    const i = (random() * x.length) | 0, col = i % cols, row = (i / cols) | 0;
    const sum = x[row * cols + ((col + 1) % cols)] + x[row * cols + ((col - 1 + cols) % cols)]
        + x[((row + 1) % rows) * cols + col] + x[((row - 1 + rows) % rows) * cols + col];
    if (random() < Math.exp(-2 * x[i] * 0.41 * sum)) x[i] = -x[i];
}

const dots = Array.from(x, (spin, i) => {
    const col = i % cols, row = (i / cols) | 0;
    const near = Math.min(1, col / 9); // fades toward the words, as on the page
    const [r, alpha] = spin > 0 ? [2.9, 0.78] : [1.6, 0.16];
    return `<circle cx="${W - (cols - col - 0.5) * GAP}" cy="${(row + 0.5) * GAP}" r="${r}" fill="${INK}" opacity="${(alpha * near).toFixed(3)}"/>`;
}).join('');
const field = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${dots}</svg>`).toString('base64')}`;

const box = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const font = (weight) => readFile(new URL(`../src/app/writing/[slug]/og-fonts/Switzer-${weight}.ttf`, import.meta.url));
const [regular, medium] = await Promise.all([font('Regular'), font('Medium')]);

const card = box({ width: W, height: H, position: 'relative', background: GROUND, fontFamily: 'Switzer' }, [
    { type: 'img', props: { src: field, width: W, height: H, style: { position: 'absolute', top: 0, left: 0 } } },
    box({ flexDirection: 'column', height: H, padding: '76px 0 72px 76px' }, [
        box({ fontSize: 88, fontWeight: 500, lineHeight: 1, letterSpacing: -4.4, color: INK }, 'Agrim Jaimini'),
        box({ flexDirection: 'column', marginTop: 34, fontSize: 38, lineHeight: 1.26, letterSpacing: -1.1, color: INK }, [
            box({}, 'I build machine learning systems'),
            box({}, 'and the infrastructure behind them.'),
        ]),
        box({ marginTop: 'auto', fontSize: 28, letterSpacing: -0.3, color: DIM }, 'agrimjaimini.com'),
    ]),
]);
const image = new ImageResponse(card, {
    width: W,
    height: H,
    fonts: [{ name: 'Switzer', data: regular, weight: 400 }, { name: 'Switzer', data: medium, weight: 500 }],
});
await writeFile(new URL('../public/og.png', import.meta.url), Buffer.from(await image.arrayBuffer()));
