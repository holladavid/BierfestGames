import { inLight, litStyle } from '../../../render/light.js';
import { plate } from '../../../render/plate.js';
import { rgb } from '../../../render/palette.js';
import { box, grain, grainAt } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { BURGL_LOOK, FIREMEN, HOST_LOOK } from '../../../shared/athlete/looks.js';
import { note } from '../../../shared/trickArt.js';
import { dithered } from '../../../shared/fair/backdrop.js';
import { BAND } from '../../../shared/fair/folk.js';
import { disc, lettering } from '../stalls.js';
import { PANEL, ball } from './panel.js';

// What stands about and is about as high as a hat. Each place has a back, something to stand behind, somebody to
// whom it belongs, and something that happens to it: the more is `done` (0 to 1), the more.

const { x: X, y: Y, w: W, h: H } = PANEL;
export const COVER = 68;        // px below the top of the frame: here the cover begins, and the hat ends
const flip = (time, pace) => Math.floor(time * pace) % 2;
const back = (paint) => plate(W, H, paint);
/** Something round that has a rim, on a plate as well. */
const round = (ctx, colour, x, y, r, flat = 1) => { disc(ctx, '#000000', x, y, r + 1, flat); disc(ctx, colour, x, y, r, flat); };

function night(ctx, ground) {
    for (let y = 0; y < ground; y++) for (let x = 0; x < W; x++) box(ctx, dithered(x, y, y / ground) ? [2, 4, 7] : [1, 3, 6], x, y, 1, 1);
}
function meadow(ctx, from) {
    box(ctx, [2, 4, 1], 0, from, W, H - from);
    for (let i = 0; i < 160; i++) box(ctx, i % 3 ? [1, 3, 1] : [3, 5, 2], Math.floor(grainAt(i, 3) * W), from + Math.floor(grainAt(i, 5) * (H - from)), 2, 1);
}

/** Somebody comes from the right to see what it is that one hears. */
function drawGuard(ctx, look, { guard, stunned, age }, time, light, { feet = Y + H + 10, out = 66, state = {} } = {}) {
    const { does, left } = guard;
    if (does === 'away' && !stunned) return;
    const comes = does === 'comes' ? 1 - Math.max(0, left) / 0.34 : 1;
    const x = X + W + 22 - Math.round((out * Math.ceil(comes * 4)) / 4);
    void age;
    inLight(ctx, light, () => drawFrontFigure(ctx, look, x, feet - flip(time, does === 'comes' ? 10 : 2), {
        time, mirrored: true, eyes: stunned ? 'wide' : 'chase', mouth: stunned ? 'wail' : 'flat', flush: stunned ? 3 : 0, free: stunned ? { x: -17, y: -2 - flip(time, 9) * 4 } : null, bob: stunned ? flip(time, 12) * 2 : 0, ...state
    }));
}

// --- The geraniums of the innkeeper --------------------------------------------------------------------------------

const WINDOW = { x: 118, y: 20, w: 46, h: 46 };
const inn = back((ctx) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) box(ctx, (x * 5 + y * 3) % 17 === 0 ? [6, 5, 3] : [7, 6, 5], x, y, 1, 1);
    for (const [x, y, w, h] of [[0, 0, W, 7], [0, 0, 6, H], [100, 0, 6, H], [W - 6, 0, 6, H], [0, 76, W, 6]]) { box(ctx, '#000000', x - 1, y - 1, w + 2, h + 2); box(ctx, [3, 2, 1], x, y, w, h); }
    for (let i = 0; i < 70; i++) { box(ctx, '#000000', 5 + i * 1.35 | 0, 8 + i, 8, 1); box(ctx, [3, 2, 1], 6 + i * 1.35 | 0, 8 + i, 6, 1); }
    box(ctx, '#000000', 27, 14, 56, 34); box(ctx, [1, 2, 1], 28, 15, 54, 32); // what there is
    lettering(ctx, 'TODAY:', 55, 23, [7, 7, 7], { font: '6px monospace' }); lettering(ctx, 'DUMPLINGS', 55, 30, [7, 6, 1], { font: '6px monospace' });
    lettering(ctx, 'TOMORROW:', 55, 38, [7, 7, 7], { font: '6px monospace' }); lettering(ctx, 'DUMPLINGS', 55, 45, [7, 6, 1], { font: '6px monospace' });
    const { x, y, w, h } = WINDOW;
    box(ctx, '#000000', x - 3, y - 3, w + 6, h + 6); box(ctx, [6, 4, 2], x - 2, y - 2, w + 4, h + 4); box(ctx, '#000000', x, y, w, h);
    for (const dx of [-15, w + 3]) { box(ctx, '#000000', x + dx, y - 3, 12, h + 6); box(ctx, [1, 4, 2], x + dx + 1, y - 2, 10, h + 4); for (let k = 0; k < h; k += 4) box(ctx, [0, 3, 1], x + dx + 1, y + k, 10, 1); for (const [hx, hy, hw] of [[3, 14, 2], [7, 14, 2], [2, 15, 8], [3, 17, 6], [4, 18, 4], [5, 19, 2]]) box(ctx, [7, 6, 4], x + dx + hx, y + hy, hw, hy === 15 ? 2 : 1); }
    meadow(ctx, 112);
});
const trough = plate(W, 60, (ctx) => {
    box(ctx, '#000000', 14, 26, 98, 18); box(ctx, [5, 3, 1], 15, 27, 96, 16); grain(ctx, 15, 29, 96, 13, [[6, 4, 2], [4, 2, 0]], 3);
    for (const x of [22, 96]) { box(ctx, '#000000', x, 44, 8, 16); box(ctx, [4, 2, 1], x + 1, 44, 6, 16); }
    lettering(ctx, 'DO NOT TOUCH', 63, 38, [7, 7, 5], { font: 'bold 7px monospace' });
});
function drawGeraniums(ctx, rules, time) {
    const { done, flows } = rules;
    const top = Y + COVER;
    for (let i = 0; i < 46; i++) { // leaves; they have been waiting for this all summer
        const x = X + 15 + Math.floor(grainAt(i, 3) * 94);
        const y = top + 3 + Math.floor(grainAt(i, 7) * 22);
        const [sx, sy] = flows ? [flip(time + i * 0.1, 8), 0] : [0, 0];
        box(ctx, '#000000', x - 1 + sx, y - 1 + sy, 9, 7);
    }
    for (let i = 0; i < 46; i++) {
        const x = X + 15 + Math.floor(grainAt(i, 3) * 94);
        const y = top + 3 + Math.floor(grainAt(i, 7) * 22);
        box(ctx, [[1, 4, 1], [2, 6, 1], [2, 5, 2]][i % 3], x + (flows ? flip(time + i * 0.1, 8) : 0), y, 7, 5);
    }
    const n = 6 + Math.round(done * 13);
    for (let i = 0; i < n; i++) {
        const grown = Math.min(1, Math.max(0.35, (done * 13 + 6 - i) / 4));
        const x = X + 18 + Math.round(((i * 0.618) % 1) * 90);
        const high = i % 5 === 4 ? 0 : 3 + (i % 3) * 5; // those in front of the hat stay low
        const y = top + 10 - Math.round(high * done) + (i % 4) * 4;
        box(ctx, [1, 4, 1], x, y, 1, 8);
        const r = 1 + Math.round(grown * 2);
        round(ctx, [[7, 1, 1], [7, 2, 3], [7, 0, 2]][i % 3], x, y, r);
        box(ctx, [7, 5, 5], x - 1, y - 1, 1, 1);
    }
    if (done > 0.6) for (let i = 0; i < 2; i++) { // and somebody has noticed
        const a = time * 2 + i * 3;
        const [x, y] = [Math.round(X + 30 + i * 52 + Math.sin(a) * 12), Math.round(top - 14 + Math.cos(a * 1.7) * 6)];
        const open = flip(time + i, 9) ? 3 : 1;
        box(ctx, i ? [7, 6, 2] : [6, 4, 7], x - open, y, open, 3); box(ctx, i ? [7, 6, 2] : [6, 4, 7], x + 1, y, open, 3); box(ctx, '#000000', x, y - 1, 1, 5);
    }
}
function drawHost(ctx, rules, time) { // he does not come out, he only opens the window
    const { guard: { does, left }, stunned } = rules;
    const { x, y, w, h } = WINDOW;
    const [wx, wy] = [X + x, Y + y];
    const lit = does !== 'away' || stunned > 0;
    ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, w, h); ctx.clip();
    box(ctx, lit ? [7, 6, 2] : [1, 1, 2], wx, wy, w, h);
    if (lit) box(ctx, [7, 5, 1], wx, wy + h - 14, w, 14);
    if (does === 'looks' || stunned > 0) {
        const up = does === 'looks' && !stunned ? 0 : flip(time, 11) * 2;
        drawFrontFigure(ctx, HOST_LOOK, wx + (w >> 1) - 1, wy + h + 30 - up, { time, mirrored: true, eyes: stunned ? 'wide' : 'chase', mouth: stunned ? 'wail' : 'flat', flush: stunned ? 3 : 0, free: stunned ? { x: -15, y: -2 } : null });
    } else if (lit && left < 0.24) box(ctx, [2, 1, 1], wx + 14, wy + 16, 18, 30); // his shadow is quicker than he is
    if (!lit || does === 'comes') for (const dx of [0, w - 11]) { box(ctx, lit ? [7, 7, 6] : [4, 4, 5], wx + dx, wy, 11, h); for (let k = 2; k < 11; k += 3) box(ctx, lit ? [6, 5, 4] : [3, 3, 4], wx + dx + k, wy, 1, h); }
    ctx.restore();
    if (does === 'away' && !stunned) { box(ctx, '#000000', wx + (w >> 1) - 1, wy, 3, h); box(ctx, '#000000', wx, wy + (h >> 1), w, 2); }
}

/** He has been playing it for forty years, and it has not got better. */
const TUBIST = { ...BAND, hair: [[6, 6, 6], [4, 4, 5]] };

// --- The tuba ----------------------------------------------------------------------------------------------------------------

const bandstand = back((ctx) => {
    night(ctx, 90);
    for (const [x, y] of [[12, 16], [44, 24], [70, 12], [152, 20], [184, 30]]) box(ctx, '#FFFFFF', x, y, 1, 1);
    for (let x = 0; x < W; x++) { const y = 6 + Math.round(Math.sin(((x % 49) / 49) * Math.PI) * 7); box(ctx, '#000000', x, y, 1, 1); if (x % 9 < 6) { const h = 7 - Math.abs((x % 9) - 2.5) * 2 | 0; box(ctx, [[7, 7, 7], [2, 4, 7]][Math.floor(x / 9) % 2], x, y + 1, 1, Math.max(1, h)); } }
    for (const x of [4, W - 10]) { box(ctx, '#000000', x - 1, 0, 8, 100); box(ctx, [6, 6, 6], x, 0, 6, 100); for (let y = 0; y < 100; y += 12) for (let k = 0; k < 6; k++) box(ctx, [2, 4, 7], x + k, y + k, 1, 5); }
    box(ctx, '#000000', 0, 92, W, H - 92); box(ctx, [5, 3, 1], 0, 93, W, 5); box(ctx, [4, 2, 1], 0, 98, W, H - 98); grain(ctx, 0, 100, W, 24, [[5, 3, 1], [3, 1, 0]], 4);
    for (const [x, back] of [[22, 1], [140, 1], [168, 0]]) { // they have only gone for a beer
        box(ctx, '#000000', x - 1, 60 + back * 4, 3, 36); box(ctx, '#000000', x + 17, 60 + back * 4, 3, 36); box(ctx, '#000000', x - 1, 74, 21, 7); box(ctx, [6, 4, 2], x, 75, 19, 5); box(ctx, '#000000', x - 1, 60 + back * 4, 21, 8); box(ctx, [6, 4, 2], x, 61 + back * 4, 19, 6);
    }
    box(ctx, '#000000', 27, 24, 54, 22); box(ctx, [7, 7, 5], 28, 25, 52, 20);
    lettering(ctx, 'BREAK.', 54, 33, [6, 0, 1], { font: 'bold 7px monospace' }); lettering(ctx, 'HANDS OFF', 54, 42, '#000000', { font: '6px monospace' });
});
const tuba = plate(120, 100, (ctx) => { // it stands on its own, that is how it was made
    const gold = [[5, 3, 0], [7, 5, 0], [7, 6, 1], [7, 7, 4]];
    for (let i = 0; i < 54; i++) { const half = Math.round(4 + 23 * Math.max(0, 1 - i / 40) ** 2.4); box(ctx, '#000000', 84 - half - 1, 8 + i, half * 2 + 3, 1); for (let dx = -half; dx <= half; dx++) box(ctx, gold[dx < -half * 0.5 ? 3 : dx < 0 ? 2 : dx < half * 0.6 ? 1 : 0], 84 + dx, 8 + i, 1, 1); }
    disc(ctx, '#000000', 84, 8, 28, 0.24); disc(ctx, gold[2], 84, 8, 27, 0.22); disc(ctx, '#000000', 84, 8, 23, 0.18);
    for (const [r, c] of [[36, '#000000'], [35, gold[0]], [32, gold[1]], [28, gold[2]], [25, gold[3]], [23, gold[1]], [20, '#000000']]) disc(ctx, c, 50, 65, r, 0.94);
    disc(ctx, [3, 2, 1], 50, 65, 19, 0.94);
    for (const [r, c] of [[16, '#000000'], [15, gold[1]], [12, gold[3]], [9, gold[0]], [7, '#000000']]) disc(ctx, c, 50, 66, r, 0.94);
    for (const x of [36, 46, 56]) { box(ctx, '#000000', x, 44, 9, 34); box(ctx, gold[2], x + 1, 45, 7, 32); box(ctx, gold[3], x + 2, 45, 1, 32); box(ctx, '#000000', x + 1, 38, 7, 7); box(ctx, [7, 7, 7], x + 2, 39, 5, 3); }
});
function drawTuba(ctx, rules, time, light) {
    const [x, y] = [X + 24, Y + 26];
    const { flows, done } = rules;
    const [bx, by] = [x + 84, y + 8];
    ctx.drawImage(tuba(light), x + (flows ? flip(time, 16) : 0), y);
    // it is lived in, and whoever that is knows what to do in the rain
    const up = flows ? 5 : done > 0 ? 2 : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(X, Y, W, by + 3 - Y); ctx.clip();
    for (const dx of [-7, 3]) { box(ctx, '#FFFFFF', bx + dx, by - 1 - up, 5, 5); box(ctx, '#000000', bx + dx + 1 + flip(time, 1.3), by + 1 - up, 2, 2); }
    ctx.restore();
    if (!flows) return;
    const ty = by - 27 + flip(time, 6);
    box(ctx, '#000000', bx + 11, ty, 1, 26);
    for (let i = 0; i < 9; i++) { const half = Math.round(Math.sqrt(1 - ((8 - i) / 9) ** 2) * 20); box(ctx, '#000000', bx + 5 - half - 1, ty + i, half * 2 + 3, 1); for (let d = -half; d <= half; d++) box(ctx, Math.floor((d + 60) / 8) % 2 ? [7, 1, 1] : [7, 7, 7], bx + 5 + d, ty + i, 1, 1); }
    for (let i = 0; i < 3; i++) { const a = (time * 0.9 + i / 3) % 1; note(ctx, Math.round(bx - 30 - a * 10 + Math.sin(a * 9 + i) * 4), Math.round(by - 2 - a * 18), [[7, 6, 1], [5, 6, 7], [7, 4, 6]].map(rgb)[i]); }
}

// --- The radiator of the Bulldog --------------------------------------------------------------------------------------------------

const barn = back((ctx) => {
    box(ctx, [4, 2, 1], 0, 0, W, 104);
    for (let x = 0; x < W; x += 14) { box(ctx, '#000000', x, 0, 1, 104); box(ctx, [5, 3, 1], x + 1, 0, 1, 104); }
    grain(ctx, 0, 4, W, 98, [[5, 3, 1], [3, 1, 0]], 6);
    box(ctx, '#000000', 104, 12, 68, 28); box(ctx, [7, 6, 1], 105, 13, 66, 26);
    lettering(ctx, 'PARKED HERE', 138, 22, '#000000', { font: 'bold 7px monospace' }); lettering(ctx, 'SINCE 1958', 138, 33, '#000000', { font: '6px monospace' });
    for (const [x, y] of [[34, 12], [48, 16]]) { box(ctx, [6, 6, 6], x, y, 2, 24); for (let i = 0; i < 4; i++) box(ctx, [6, 6, 6], x - 4 + i * 3, y + 24, 1, 8); box(ctx, [6, 6, 6], x - 4, y + 23, 10, 1); }
    for (let i = 0; i < 20; i++) { const a = -0.5 + (i / 19) * (Math.PI + 1); box(ctx, [5, 5, 6], 137 + Math.round(Math.cos(a) * 9), 54 + Math.round(Math.sin(a) * 8), 3, 3); } // a horseshoe, for luck
    meadow(ctx, 104);
});
const bulldog = plate(110, 78, (ctx) => {
    for (const x of [0, 84]) { box(ctx, '#000000', x, 22, 26, 56); box(ctx, [2, 2, 2], x + 1, 23, 24, 55); for (let y = 26; y < 78; y += 6) { box(ctx, [3, 3, 4], x + 2, y, 10, 2); box(ctx, [3, 3, 4], x + 14, y + 3, 10, 2); } box(ctx, '#000000', x - (x ? 2 : 0), 16, 28, 9); box(ctx, [1, 5, 1], x + (x ? -1 : 1), 17, 25, 6); }
    box(ctx, '#000000', 24, 2, 62, 76); box(ctx, [1, 4, 1], 25, 3, 60, 75); box(ctx, [2, 6, 2], 27, 3, 56, 4); box(ctx, [0, 3, 0], 80, 8, 5, 70);
    box(ctx, '#000000', 33, 14, 44, 50); box(ctx, [4, 4, 4], 34, 15, 42, 48); for (let y = 17; y < 62; y += 4) box(ctx, [1, 1, 1], 35, y, 40, 2); box(ctx, [5, 5, 5], 54, 15, 2, 48);
    box(ctx, '#000000', 40, 65, 30, 10); box(ctx, [7, 7, 7], 41, 66, 28, 8); lettering(ctx, 'MUH 1', 55, 73, '#000000', { font: 'bold 7px monospace' });
    box(ctx, '#000000', 48, -1, 14, 5); box(ctx, [6, 6, 7], 49, 0, 12, 3); // the cap
});
function drawBulldog(ctx, rules, time, light) {
    const { done, flows } = rules;
    const [x, y] = [X + 20, Y + COVER - 3];
    const shakes = flip(time, done < 0.9 ? 15 : 4);
    ctx.drawImage(bulldog(light), x, y + shakes);
    for (const lx of [18, 92]) { // its lamps are eyes, and it feels better every moment
        const [ex, ey] = [x + lx, y + 14 + shakes];
        round(ctx, [7, 7, 3], ex, ey, 8);
        const lid = Math.round(done * 8);
        ctx.save(); ctx.beginPath(); ctx.rect(ex - 8, ey - 8, 17, lid); ctx.clip(); ball(ctx, litStyle(rgb([1, 4, 1]), light), ex, ey, 8); ctx.restore();
        box(ctx, '#000000', ex - 1, ey - 1 + (lid >> 1), 3, 4);
    }
    box(ctx, '#000000', x + 66, y + 7, 13, 5); // hot, less hot, never been better
    box(ctx, done < 0.4 ? [7, 0, 0] : done < 0.8 ? [7, 5, 0] : [2, 7, 2], x + 67, y + 8, Math.max(2, Math.round(11 * (1 - done * 0.8))), 3);
    const n = flows ? 9 : Math.round((1 - done) * 5);
    for (let i = 0; i < n; i++) {
        const a = (time * (flows ? 1.3 : 0.6) + i * 0.382) % 1;
        ball(ctx, a < 0.5 ? '#FFFFFF' : [6, 6, 6], x + 34 - (i % 4) * 9 + Math.sin(a * 6 + i) * 4, y + 4 - a * (flows ? 44 : 26), 1 + Math.round(a * 4), a < 0.5 ? [6, 6, 6] : [5, 5, 5]);
    }
}

// --- The fire of the fire brigade ------------------------------------------------------------------------------------------------------

const station = back((ctx) => {
    box(ctx, [6, 3, 2], 0, 0, W, 104);
    for (let y = 0; y < 104; y += 6) { box(ctx, [4, 1, 1], 0, y, W, 1); for (let x = (y / 6) % 2 ? 0 : 7; x < W; x += 14) box(ctx, [4, 1, 1], x, y, 1, 6); }
    box(ctx, '#000000', 112, 10, 78, 94); box(ctx, [6, 0, 1], 113, 11, 76, 93); for (let y = 24; y < 104; y += 13) box(ctx, [4, 0, 0], 113, y, 76, 2);
    box(ctx, '#000000', 113, 28, 76, 9); box(ctx, [7, 7, 7], 114, 29, 74, 7); lettering(ctx, 'FIRE: KNOCK LOUD', 151, 35, '#000000', { font: '6px monospace' });
    for (const x of [126, 158]) { box(ctx, '#000000', x, 44, 18, 14); box(ctx, [2, 2, 4], x + 1, 45, 16, 12); }
    box(ctx, '#000000', 25, 14, 84, 13); box(ctx, [7, 6, 1], 26, 15, 82, 11); lettering(ctx, '0 FIRES SINCE 3 PM', 67, 23, '#000000', { font: '6px monospace' });
    meadow(ctx, 104);
});
const drums = plate(108, 62, (ctx) => {
    for (const [x, c, d] of [[0, [2, 4, 6], [1, 3, 5]], [72, [6, 1, 1], [4, 0, 0]], [34, [4, 4, 4], [3, 3, 3]]]) {
        const top = x === 34 ? 0 : 4;
        box(ctx, '#000000', x, top, 38, 62 - top); box(ctx, c, x + 1, top + 1, 36, 61 - top); box(ctx, d, x + 26, top + 1, 11, 61 - top);
        for (const y of [18, 40]) { box(ctx, '#000000', x, top + y, 38, 3); box(ctx, c, x + 1, top + y + 1, 36, 1); }
    }
    for (let i = 0; i < 9; i++) ctx.lamp(() => box(ctx, i % 2 ? [7, 4, 0] : [7, 2, 0], 40 + (i % 3) * 9, 24 + Math.floor(i / 3) * 5, 5, 3)); // holes, and it glows in there
    lettering(ctx, 'SAND', 91, 36, [7, 7, 7], { font: 'bold 7px monospace' }); lettering(ctx, 'BEER', 17, 36, [7, 7, 7], { font: 'bold 7px monospace' });
});
function drawDrum(ctx, rules, time, light) {
    const { done, flows } = rules;
    const [x, y] = [X + 18, Y + COVER];
    ctx.drawImage(drums(light), x, y);
    const mid = x + 53;
    if (done > 0) box(ctx, litStyle(rgb([4, 4, 4]), light), x + 35, y + 21, Math.round(done * 25), 18); // one hole after the other goes out
    const high = Math.round(26 * (1 - done));
    for (let dx = -14; dx <= 14; dx++) { // it stands between the runner and whoever comes, and it gets smaller
        const h = Math.round(high * (1 - (Math.abs(dx) / 15) ** 2) * (0.6 + 0.4 * Math.abs(Math.sin(dx * 1.7 + Math.floor(time * 10)))));
        if (h < 1) continue;
        box(ctx, [7, 1, 0], mid + dx, y + 2 - h, 1, h); box(ctx, [7, 4, 0], mid + dx, y + 2 - Math.round(h * 0.7), 1, Math.round(h * 0.7)); if (Math.abs(dx) < 8) box(ctx, [7, 7, 2], mid + dx, y + 2 - Math.round(h * 0.4), 1, Math.round(h * 0.4));
    }
    if (flows || done > 0.95) for (let i = 0; i < (flows ? 10 : 4); i++) {
        const a = (time * 0.9 + i * 0.382) % 1;
        ball(ctx, [6, 6, 6], mid - 10 + (i * 7) % 21 + Math.sin(a * 6 + i) * 5, y - a * 46, 2 + Math.round(a * 4), [5, 5, 5]);
    }
}

// --- All of them --------------------------------------------------------------------------------------------------------------------------

/**
 * hatX: where whoever hides stands; `cover`: how high what is in front of them is, if it is not COVER. `front(ctx, rules, time, light)`: what is in front of them; `guard`: the same, for
 * whoever it belongs to. `found`, `caught`, `thanks`: what there is to say.
 */
export const SPOTS = {
    geraniums: {
        behind: inn, hatX: 64, front: (ctx, rules, time, light) => { drawGeraniums(ctx, rules, time); ctx.drawImage(trough(light), X, Y + COVER - 1); }, guard: drawHost,
        found: 'THE GERANIUMS!', caught: 'MY GERANIUMS!!', thanks: 'THEY GROW ALREADY.'
    },
    tuba: {
        behind: bandstand, hatX: 74, cover: 57, front: drawTuba, guard: (ctx, rules, time, light) => drawGuard(ctx, TUBIST, rules, time, light, { out: 48 }),
        found: 'THE TUBA!', caught: 'MY TUBA!!', thanks: 'IT NEVER PLAYED BETTER.'
    },
    bulldog: {
        behind: barn, hatX: 74, front: drawBulldog, guard: (ctx, rules, time, light) => drawGuard(ctx, BURGL_LOOK, rules, time, light, { out: 50 }),
        found: 'IT IS BOILING ANYWAY!', caught: 'MY BULLDOG!!', thanks: 'COOLED TO 80 DEGREES.'
    },
    drum: {
        behind: station, hatX: 46, front: drawDrum, guard: (ctx, rules, time, light) => drawGuard(ctx, FIREMEN[1], rules, time, light, { out: 50 }),
        found: 'A FIRE! PUT IT OUT!', caught: 'THAT IS OUR FIRE!!', thanks: 'FIRE OUT. A MEDAL!'
    }
};
