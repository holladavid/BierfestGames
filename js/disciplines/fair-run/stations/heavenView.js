import { inLight } from '../../../render/light.js';
import { plate } from '../../../render/plate.js';
import { castShadow } from '../../../render/raster.js';
import { box, grain } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { getLook } from '../../../shared/athlete/looks.js';
import { angel, note } from '../../../shared/trickArt.js';
import { rgb } from '../../../render/palette.js';
import { drawRunner } from '../../../shared/fair/folk.js';
import { disc, lettering, line } from '../stalls.js';
import { TRICKS } from '../tricks.js';
import { PANEL } from './panel.js';

// The trick of the lucky ones at the loo: nobody has to run two kilometres if the loo comes from above. It is made
// of gold, more or less, it is free, and there is paper.

const { x: X, y: Y, w: W, h: H } = PANEL;
const flip = (time, pace) => Math.floor(time * pace) % 2;
const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const SMALL = { w: 60, h: 78 };
const FLOOR = Y + 110;
const AT = X + 122;             // the middle of it
const BIG = { x: 40, w: 116, door: 90 };        // on the panel; `door`: how far down one can look over it

/** With a heart in the door, as it should be; and a sun on the roof, as it should not. */
const small = plate(SMALL.w + 14, SMALL.h, (ctx) => ctx.lamp(() => {
    for (let i = 0; i < 14; i++) { box(ctx, '#000000', 7 - (i >> 1), 6 + i, SMALL.w + (i >> 1) * 2, 1); if (i) box(ctx, i % 4 === 3 ? [6, 4, 0] : [7, 6, 1], 8 - (i >> 1), 6 + i, SMALL.w - 2 + (i >> 1) * 2, 1); }
    box(ctx, '#000000', 9, 19, SMALL.w - 4, SMALL.h - 19); box(ctx, [7, 6, 3], 10, 20, SMALL.w - 6, SMALL.h - 20);
    for (let x = 10; x < SMALL.w + 4; x += 9) box(ctx, [6, 4, 1], x, 20, 1, SMALL.h - 20);
    box(ctx, '#000000', 19, 30, 36, SMALL.h - 30); box(ctx, [7, 7, 6], 20, 31, 34, SMALL.h - 31); for (const x of [28, 37, 46]) box(ctx, [6, 5, 3], x, 31, 1, SMALL.h - 31);
    for (const [x, y, w] of [[28, 36, 7], [39, 36, 7], [27, 37, 20], [27, 38, 20], [27, 39, 20], [28, 40, 18], [29, 41, 16], [30, 42, 14], [31, 43, 12], [32, 44, 10], [33, 45, 8], [34, 46, 6], [35, 47, 4], [36, 48, 2]]) box(ctx, [7, 1, 2], x, y, w, 1);
    box(ctx, '#000000', 49, 54, 4, 5); box(ctx, [7, 6, 1], 50, 55, 2, 3);
}));

/** The same from so close that one can look in over the door. */
const inside = plate(W, H, (ctx) => ctx.lamp(() => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) box(ctx, Math.floor((Math.atan2(y - 40, x - 98) / Math.PI) * 14 + 28) % 2 ? [7, 7, 5] : [7, 6, 3], x, y, 1, 1); // rays, all round
    const { x, w } = BIG;
    box(ctx, '#000000', x - 1, 14, w + 2, H - 14); box(ctx, [6, 4, 1], x, 15, w, H - 15);
    for (let i = x + 11; i < x + w; i += 13) box(ctx, [4, 2, 0], i, 15, 1, H - 15);
    grain(ctx, x + 1, 17, w - 2, H - 20, [[7, 5, 2], [5, 3, 0]], 6);
    for (let i = 0; i < 16; i++) { box(ctx, '#000000', x - 14 + i, 15 - i, w + 28 - i * 2, 1); box(ctx, i % 5 === 4 ? [6, 4, 0] : [7, 6, 1], x - 13 + i, 15 - i, w + 26 - i * 2, 1); }
    // what hangs on the wall: paper, a cistern with a chain, and a picture of the King
    box(ctx, '#000000', x + 10, 48, 16, 13); box(ctx, '#FFFFFF', x + 11, 49, 14, 11); box(ctx, [5, 5, 6], x + 17, 53, 3, 3); box(ctx, '#000000', x + 21, 59, 9, 18); box(ctx, '#FFFFFF', x + 22, 59, 7, 17);
    box(ctx, '#000000', x + 80, 22, 27, 14); box(ctx, [7, 7, 7], x + 81, 23, 25, 12); box(ctx, [5, 6, 7], x + 81, 31, 25, 4);
    for (let y = 36; y < 58; y += 3) box(ctx, [7, 6, 1], x + 101, y, 1, 2); box(ctx, '#000000', x + 98, 58, 7, 7); box(ctx, [7, 7, 7], x + 99, 59, 5, 5);
    box(ctx, '#000000', x + 9, 22, 19, 22); box(ctx, [7, 6, 1], x + 10, 23, 17, 20); box(ctx, [2, 4, 7], x + 12, 25, 13, 16); box(ctx, [7, 5, 3], x + 15, 29, 7, 8); box(ctx, [2, 1, 0], x + 14, 27, 9, 3); box(ctx, [2, 1, 0], x + 15, 34, 7, 4); box(ctx, [1, 1, 4], x + 13, 38, 11, 3); box(ctx, '#000000', x + 16, 31, 1, 1); box(ctx, '#000000', x + 20, 31, 1, 1);
}));
const door = plate(BIG.w - 16, H - BIG.door, (ctx) => ctx.lamp(() => {
    const [w, h] = [BIG.w - 16, H - BIG.door];
    box(ctx, '#000000', 0, 0, w, h - 12); box(ctx, [7, 7, 6], 1, 1, w - 2, h - 14);
    for (let x = 13; x < w; x += 13) box(ctx, [6, 5, 3], x, 1, 1, h - 14);
    box(ctx, '#000000', 1, 5, w - 2, 5); box(ctx, [7, 6, 1], 1, 6, w - 2, 3);
    for (const [x, y, wide] of [[41, 13, 7], [52, 13, 7], [40, 14, 20], [40, 15, 20], [41, 16, 18], [42, 17, 16], [44, 18, 12], [46, 19, 8], [48, 20, 4]]) box(ctx, [7, 1, 2], x, y, wide, 1);
}));

/** Painted before anybody needs it. */
export function prepareHeaven() { [small, inside, door].forEach((picture) => picture(null)); }

function drawBeam(ctx, x, time) {
    for (let y = 0; y < FLOOR - Y; y += 2) { const half = 30 + Math.round(y * 0.14); for (let i = (y >> 1) % 2; i < 6; i++) box(ctx, [7, 7, 4], Math.round(x - half + ((i * 23 + y * 7) % (half * 2))), Y + y, 2, 1); }
    for (let i = 0; i < 9; i++) { const t = (time * 0.5 + i / 9) % 1; box(ctx, i % 2 ? '#FFFFFF' : [7, 6, 1], Math.round(x - 40 + ((i * 37) % 82)), Math.round(Y + 8 + t * 92), 2, 2); }
}

/** It comes down on two ropes, and somebody pays them out. `field` is the picture behind. */
export function drawAngelComes(ctx, run, rules, field, { time, light }) {
    const p = part(rules.age, 0.25, TRICKS.lucky.comes - 0.4);
    const lands = part(rules.age, TRICKS.lucky.comes - 0.4, TRICKS.lucky.comes - 0.15);
    const top = Math.round(FLOOR - SMALL.h + 1 - (1 - p) * (SMALL.h + 34) - Math.sin(lands * Math.PI) * 3);
    ctx.drawImage(field(light), X, Y);
    drawBeam(ctx, AT, time);
    const sway = Math.round(Math.sin(time * 3) * 2 * (1 - p));
    const left = AT - 37 + sway;
    const hover = Math.round(Math.sin(time * 5) * 2);
    const ay = top - 25 + hover;
    for (const d of [18, 56]) { line(ctx, '#000000', left + d, top + 9, AT + (d - 37) * 0.3, ay + 12, 2, 2); line(ctx, [7, 7, 6], left + d, top + 9, AT + (d - 37) * 0.3, ay + 12, 1, 2); }
    if (p > 0.9) castShadow(ctx, AT, FLOOR - 1, 34, 3);
    ctx.drawImage(small(light), left, top);
    angel(ctx, AT - 10, ay, flip(time, 7), 1, true);
    if (lands > 0 && lands < 1) for (let i = 0; i < 10; i++) box(ctx, [6, 5, 3], Math.round(AT + (i - 4.5) * (7 + lands * 4)), Math.round(FLOOR - 3 - lands * (4 + (i % 3) * 4)), 4, 3);
    // whoever it is for has nearly given up hope
    const goes = part(rules.age, TRICKS.lucky.comes - 0.35, TRICKS.lucky.comes);
    const x = Math.round(X + 46 + goes * 44);
    castShadow(ctx, x, FLOOR - 1);
    inLight(ctx, light, () => drawRunner(ctx, run.player.look, goes > 0 ? `pinch_${Math.floor(goes * 6) % 4}` : `squirm_${flip(time, 7)}`, x, FLOOR));
    if (rules.age > 0.2 && goes <= 0) { box(ctx, '#000000', x - 6, FLOOR - 68, 13, 14); box(ctx, [7, 6, 1], x - 5, FLOOR - 67, 11, 12); lettering(ctx, '!', x + 1, FLOOR - 57, '#000000'); }
}

/** With the paper of the day. Whoever sits here has time. */
export function drawThrone(ctx, run, rules, { time }) {
    const look = getLook(run.player.look);
    const done = rules.ends !== null;
    ctx.drawImage(inside(null), X, Y);
    const mid = X + BIG.x + BIG.w / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(X, Y, W, H - 10);
    ctx.clip();
    const at = drawFrontFigure(ctx, look, mid, Y + H - 20, { time, level: 'mouth', shadow: false, eyes: done ? 'shut' : 'mug', mouth: done ? 'grin' : 'yodel', right: { x: 19, y: 5 }, free: { x: -19, y: 5 }, bob: flip(time, 1.5), flush: done ? 1 : 0 });
    ctx.restore();
    // the news: he is in it
    const [px, py] = [mid - 24, Math.round(at.mouth.y) + 11];
    box(ctx, '#000000', px - 1, py - 1, 50, 30); box(ctx, [7, 7, 6], px, py, 48, 28); box(ctx, [5, 5, 5], px + 23, py, 2, 28);
    lettering(ctx, 'NEWS', px + 13, py + 8, '#000000', { font: 'bold 7px monospace' });
    for (let i = 0; i < 4; i++) { box(ctx, [4, 4, 4], px + 3, py + 12 + i * 4, 17 - (i % 2) * 4, 1); box(ctx, [4, 4, 4], px + 28, py + 4 + i * 5, 17 - ((i + 1) % 2) * 5, 1); }
    for (const [hx, s] of [[px - 3, 1], [px + 45, 0]]) { box(ctx, '#000000', hx - 1, py + 9, 8, 9); box(ctx, look.skin.base, hx, py + 10, 6, 7); for (const d of [2, 4]) box(ctx, look.skin.shade, hx + s, py + 10 + d, 4, 1); }
    ctx.drawImage(door(null), X + BIG.x + 8, Y + BIG.door);
    for (const s of [-1, 1]) { box(ctx, '#000000', mid + s * 11 - 6, Y + H - 8, 13, 8); box(ctx, [2, 1, 0], mid + s * 11 - 5, Y + H - 7, 11, 7); box(ctx, [6, 6, 7], mid + s * 11 - 2, Y + H - 5, 5, 2); } // two shoes below it
    // she keeps watch, and she has brought something to pass the time
    angel(ctx, X + W - 32, Y + 38 + Math.round(Math.sin(time * 4) * 2), flip(time, 5), 1, true);
    for (let i = 0; i < 2; i++) { const t = (time * 0.8 + i / 2) % 1; note(ctx, Math.round(X + 16 + i * 8 + Math.sin(t * 6) * 3), Math.round(Y + 66 - t * 30), rgb(i ? [6, 2, 1] : [2, 3, 6])); }
    disc(ctx, '#000000', X + 21, Y + 98, 15); disc(ctx, [2, 6, 2], X + 21, Y + 98, 14); lettering(ctx, 'FREE', X + 22, Y + 101, '#FFFFFF', { font: 'bold 8px monospace' });
}
