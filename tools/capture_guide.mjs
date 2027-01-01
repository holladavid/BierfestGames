/**
 * Takes the pictures of the festival booklet, and those of the README, out of the running game:
 *
 *   node tools/capture_guide.mjs             all of them
 *   node tools/capture_guide.mjs cover run-  only those whose names begin like that
 *
 * What is on them is written down in tools/guide/motifs.js. They are as small as the game draws them, and the page makes
 * them bigger (guide/booklet.css). Taken twice, they are the same byte for byte: whatever turns up in `git status`
 * afterwards has changed in the game.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve } from '../tests/e2e/serve.mjs';
import { ROOT } from './collect_site.mjs';
import { encode } from './guide/png.mjs';

const TARGET = path.join(ROOT, 'guide', 'pictures');
const FRONT_PAGE = path.join(ROOT, 'doc', 'pictures'); // for the README, twice as large
const FRONT = 2;
const HIGH = 400;                  // CSS pixels: the game is 200 high
const NOON = '2026-09-19T12:00:00'; // the first Saturday of the big one; so that no calendar turns up on a picture

const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.some((start) => name.startsWith(start));

const { base, close } = await serve();
const browser = await chromium.launch();
const problems = [];

/** Every pixel `times` as wide and as high: GitHub would blur it. */
function bigger(pixels, w, times) {
    const from = new Uint32Array(pixels.buffer, pixels.byteOffset, pixels.byteLength / 4);
    const wide = w * times;
    const to = new Uint32Array(from.length * times * times);
    for (let i = 0; i < to.length; i++) to[i] = from[Math.floor(Math.floor(i / wide) / times) * w + Math.floor((i % wide) / times)];
    return new Uint8Array(to.buffer);
}

/** Before anybody in the game has got hold of Math.random: dice that always fall the same way, from the beginning again after `sameAgain()`. */
function loadDice() {
    let s = 21;
    window.sameAgain = () => { s = 21; };
    Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** The game on a screen that shows `wide` pixels, and the darkroom in it. */
async function open(wide) {
    const context = await browser.newContext({ viewport: { width: wide * 2, height: HIGH }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(e.message));
    await page.clock.setFixedTime(new Date(NOON));
    await page.addInitScript(loadDice);
    await page.goto(`${base}/index.html`);
    await page.waitForFunction(() => window.app?.isLoaded);
    return { page, close: () => context.close() };
}

const probe = await open(320);
const list = await probe.page.evaluate(async () => {
    const { MOTIFS } = await import('/tools/guide/motifs.js');
    return Object.entries(MOTIFS).map(([name, { wide }]) => ({ name, wide }));
});
await probe.close();

for (const folder of [TARGET, FRONT_PAGE]) fs.mkdirSync(folder, { recursive: true });
let total = 0;
for (const { name, wide } of list.filter((one) => wanted(one.name))) {
    const { page, close: leave } = await open(wide); // everybody gets a clean tent
    try {
        const { w, h, ms, frames } = await page.evaluate(async (motif) => {
            const [{ MOTIFS }, { default: Darkroom }] = await Promise.all([import('/tools/guide/motifs.js'), import('/tools/guide/darkroom.js')]);
            const room = new Darkroom(window.app);
            const { crop, draw = null, frames: many = 1, ms: stays = 0, empty } = await MOTIFS[motif].shoot(room);
            const text = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); };
            return { w: crop[2], h: crop[3], ms: Math.round(stays), frames: Array.from({ length: many }, (_, i) => text(room.take(crop, draw && ((ctx) => draw(ctx, i)), { empty }))) };
        }, name);
        const front = name.startsWith('readme-');
        const pictures = frames.map((one) => new Uint8Array(Buffer.from(one, 'base64')));
        const file = front ? encode({ w: w * FRONT, h: h * FRONT, frames: pictures.map((one) => bigger(one, w, FRONT)) }) : encode({ w, h, ms, frames: pictures });
        fs.writeFileSync(path.join(front ? FRONT_PAGE : TARGET, `${name}.png`), file);
        if (frames.length > 1) fs.writeFileSync(path.join(TARGET, `${name}-still.png`), encode({ w, h, frames: [new Uint8Array(Buffer.from(frames[0], 'base64'))] })); // for paper, and for whoever wants it quiet
        total += file.length;
        console.log(`${name.padEnd(20)} ${w} x ${h}${frames.length > 1 ? `, ${frames.length} pictures` : ''}, ${(file.length / 1024).toFixed(1)} kB`);
    } catch (e) {
        problems.push(`${name}: ${e.message.split('\n')[0]}`);
    }
    await leave();
}
await browser.close();
close();
console.log(`${(total / 1024).toFixed(0)} kB in ${path.relative(ROOT, TARGET)}`);
if (problems.length) {
    console.error([...new Set(problems)].join('\n'));
    process.exit(1);
}
