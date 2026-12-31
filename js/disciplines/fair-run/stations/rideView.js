import { inLight, litStyle } from '../../../render/light.js';
import { plate } from '../../../render/plate.js';
import { drawText, textWidth } from '../../../render/PixelFont.js';
import { rgb } from '../../../render/palette.js';
import { box, grainAt } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { getLook } from '../../../shared/athlete/looks.js';
import { bubble, nightcap, note, snoreBubble } from '../../../shared/trickArt.js';
import { dithered } from '../../../shared/fair/backdrop.js';
import { GUESTS } from '../../../shared/fair/folk.js';
import { disc, lettering, line } from '../stalls.js';
import { BACK, BAR, GULP, LOOK, SHOWN, STOPS, TOWERS, SURGES } from './Ride.js';
import { PANEL, ball, drawPanel } from './panel.js';

// The chairoplane from the seat opposite: somebody hangs on four chains, and the whole village goes past behind them,
// always the same way round, until somebody has the idea with the reverse gear.

const { x: X, y: Y, w: W, h: H } = PANEL;
const flip = (time, pace) => Math.floor(time * pace) % 2;
const mod = (a, b) => ((a % b) + b) % b;
const ROUND = 640;              // px once round
const TOWER = 320;              // where it stands in that
const RING = { x: 128, y: 52, r: 17 };
const RIDER = 66;
const MEADOW = 82, PEOPLE = 106;        // px below the top of the frame
const BAND = 558;               // the string trio: left of whoever rides, when it comes to a stop and when it is all over
const COWS = [96, 208], SIGNS = [30, 214, 440];

const hill = (x) => 62 + Math.round(Math.sin((x / ROUND) * Math.PI * 4 + 1) * 5 + Math.sin((x / ROUND) * Math.PI * 10) * 2);
const alp = (x) => { const a = (x / ROUND) * Math.PI * 2; return 38 + Math.round(Math.abs(Math.sin(a * 4 + 0.6)) * -15 + Math.abs(Math.sin(a * 7)) * -7 + Math.sin(a * 23) * 2); };

function house(ctx, x, base, w, wall, roof) {
    const h = Math.round(w * 0.55);
    box(ctx, '#000000', x - 1, base - h - 1, w + 2, h + 1); box(ctx, wall, x, base - h, w, h);
    for (let i = 0; i < 8; i++) { box(ctx, '#000000', x - 4 + i, base - h - 1 - i, w + 8 - i * 2, 1); box(ctx, roof, x - 3 + i, base - h - 1 - i, w + 6 - i * 2, 1); }
    for (let i = 5; i < w - 5; i += 9) { box(ctx, '#000000', x + i, base - h + 4, 5, 5); box(ctx, [7, 6, 2], x + i + 1, base - h + 5, 3, 3); }
}
function cow(ctx, x, y) {
    box(ctx, '#000000', x - 9, y - 11, 19, 9); box(ctx, '#FFFFFF', x - 8, y - 10, 17, 7); box(ctx, [4, 2, 1], x - 6, y - 10, 6, 5); box(ctx, [4, 2, 1], x + 4, y - 9, 4, 4);
    for (const d of [-7, -3, 3, 7]) box(ctx, '#000000', x + d, y - 3, 2, 4);
    box(ctx, '#000000', x + 8, y - 15, 9, 9); box(ctx, [4, 2, 1], x + 9, y - 14, 7, 7); box(ctx, [7, 4, 4], x + 11, y - 10, 5, 3); box(ctx, '#000000', x + 13, y - 13, 1, 2);
}

const panorama = plate(ROUND, H, (ctx) => {
    for (let y = 0; y < 70; y++) for (let x = 0; x < ROUND; x++) box(ctx, dithered(x, y, y / 70) ? [5, 6, 7] : [3, 5, 7], x, y, 1, 1);
    for (let x = 0; x < ROUND; x++) { const top = alp(x); box(ctx, [4, 4, 6], x, top, 1, 70 - top); box(ctx, alp(x + 1) > top ? [7, 7, 7] : [5, 5, 7], x, top, 1, 5 + (x % 3)); }
    for (let x = 0; x < ROUND; x++) { const top = hill(x); box(ctx, [1, 4, 2], x, top, 1, MEADOW - top); box(ctx, [2, 5, 2], x, top, 1, 2); if (grainAt(x, 3) > 0.86) { box(ctx, [0, 3, 1], x - 1, top - 5, 3, 7); box(ctx, [0, 3, 1], x, top - 7, 1, 3); } }
    box(ctx, [2, 5, 1], 0, MEADOW - 6, ROUND, H - MEADOW + 6);
    for (let i = 0; i < 700; i++) box(ctx, i % 3 ? [1, 4, 1] : [3, 6, 2], Math.floor(grainAt(i, 5) * ROUND), MEADOW - 6 + Math.floor(grainAt(i, 7) * 32), 2, 1);
    for (const [x, w, wall, roof] of [[250, 26, [7, 6, 5], [6, 2, 1]], [286, 20, [7, 7, 6], [5, 1, 1]], [344, 24, [6, 6, 7], [6, 2, 1]], [376, 30, [7, 6, 4], [5, 2, 1]], [596, 34, [7, 6, 5], [4, 1, 1]], [150, 38, [6, 5, 4], [5, 1, 1]]]) house(ctx, x, MEADOW + 4, w, wall, roof);
    // the church tower: it has always stood still, and just now that is worth a lot
    box(ctx, '#000000', TOWER - 10, 39, 21, MEADOW - 33); box(ctx, '#FFFFFF', TOWER - 9, 40, 19, MEADOW - 34); box(ctx, [5, 5, 6], TOWER + 5, 40, 5, MEADOW - 34);
    disc(ctx, '#000000', TOWER, 50, 6); disc(ctx, [7, 6, 2], TOWER, 50, 5); box(ctx, '#000000', TOWER, 46, 1, 5); box(ctx, '#000000', TOWER, 50, 4, 1);
    for (const x of [TOWER - 5, TOWER + 2]) { box(ctx, '#000000', x, 61, 4, 8); box(ctx, '#000000', x + 1, 60, 2, 1); }
    [1, 1, 1, 2, 3, 3, 2, 2, 3, 5, 8, 10, 12, 12, 13, 12, 12, 10, 9, 11].forEach((half, i) => { const y = 19 + i; box(ctx, '#000000', TOWER - half - 1, y, half * 2 + 3, 1); box(ctx, [2, 5, 4], TOWER - half, y, half * 2 + 1, 1); box(ctx, [4, 7, 6], TOWER - Math.round(half * 0.6), y, Math.max(1, half >> 2), 1); });
    box(ctx, '#000000', TOWER, 16, 1, 4); box(ctx, [7, 6, 1], TOWER - 3, 15, 6, 3); box(ctx, [7, 6, 1], TOWER + 2, 13, 2, 3); box(ctx, [6, 0, 1], TOWER + 4, 14, 1, 1); // and the cock on top of it is a hen
    // what else there is, for whoever looks in the wrong place
    for (const x of COWS) cow(ctx, x, MEADOW + 9);
    box(ctx, '#000000', 429, 12, 5, MEADOW); for (let y = 12; y < MEADOW + 10; y++) box(ctx, mod(y, 8) < 4 ? [2, 4, 7] : '#FFFFFF', 430, y, 3, 1); disc(ctx, '#000000', 431, 22, 12, 0.3); disc(ctx, [1, 5, 2], 431, 22, 11, 0.2); // the maypole
    box(ctx, '#000000', 520, 24, 22, MEADOW - 18); box(ctx, [5, 5, 5], 521, 25, 20, MEADOW - 20); disc(ctx, '#000000', 531, 25, 11, 0.6); disc(ctx, [6, 6, 6], 531, 25, 10, 0.5); lettering(ctx, 'OATS', 532, 54, [1, 1, 4], { font: 'bold 7px monospace' }); // the silo
    for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; const [px, py] = [62 + Math.round(Math.cos(a) * 24), 48 + Math.round(Math.sin(a) * 24)]; line(ctx, [4, 4, 5], 62, 48, px, py, 1); if (i % 2) { box(ctx, '#000000', px - 3, py - 1, 7, 6); box(ctx, [[7, 1, 1], [7, 6, 1], [2, 4, 7], [2, 6, 2]][(i >> 1) % 4], px - 2, py, 5, 4); } } for (const d of [-12, 12]) line(ctx, [3, 3, 4], 62, 48, 62 + d, MEADOW + 2, 2);
    // a fence, and those who stand behind it with their mouths open
    for (let x = 0; x < ROUND; x += 16) { box(ctx, '#000000', x, PEOPLE + 3, 4, 20); box(ctx, [6, 5, 3], x + 1, PEOPLE + 4, 2, 19); }
    for (const y of [PEOPLE + 7, PEOPLE + 14]) { box(ctx, '#000000', 0, y, ROUND, 4); box(ctx, [6, 5, 3], 0, y + 1, ROUND, 2); }
    for (const x of SIGNS) { box(ctx, '#000000', x - 26, PEOPLE + 4, 53, 13); box(ctx, [7, 6, 1], x - 25, PEOPLE + 5, 51, 11); lettering(ctx, 'SPLASH ZONE', x + 1, PEOPLE + 13, '#000000', { font: '6px monospace' }); }
});

/**
 * Where the balalaikas come from: three from the string quartet of the dairy, on what they could get. A wedge of cheese has
 * three corners as well, and the holes are there already. When it goes backwards so do they, and nobody has told them why.
 */
function drawBand(ctx, at, time, beat, backwards) {
    const x = mod(BAND - at, ROUND) + X - 40;
    if (x > X + W + 40 || x < X - 40) return;
    const base = Y + PEOPLE - 18;
    box(ctx, '#000000', x - 28, base - 1, 57, 13); box(ctx, [4, 2, 1], x - 27, base, 55, 11); box(ctx, [6, 4, 2], x - 27, base, 55, 1); // a wagon
    lettering(ctx, '3 CHEESES', x + 1, base + 8, [7, 6, 2], { font: '6px monospace' });
    const sway = Math.round(Math.sin(beat / 2) * 2);
    [[[1, 4, 2], [0, 2, 1]], [[3, 2, 1], [5, 1, 1]], [[7, 1, 1], [1, 2, 4]]].forEach(([hat, coat], k) => {
        const fx = x - 18 + k * 18 + sway;
        const y = base - 24 + (backwards ? flip(time + k * 0.1, 6) : 0);
        box(ctx, '#000000', fx - 5, y + 9, 11, 15); box(ctx, coat, fx - 4, y + 10, 9, 13); box(ctx, '#FFFFFF', fx - 1, y + 10, 3, 4);
        box(ctx, '#000000', fx - 4, y + 1, 9, 10); box(ctx, [7, 5, 3], fx - 3, y + 2, 7, 8); box(ctx, [7, 3, 2], fx - 3, y + 6, 1, 1); box(ctx, [7, 3, 2], fx + 3, y + 6, 1, 1);
        const lifts = backwards ? 3 : 0; // hats that have not expected that
        if (k === 1) { box(ctx, '#000000', fx - 5, y - 3 - lifts, 11, 6); box(ctx, hat, fx - 4, y - 2 - lifts, 9, 4); } // fur, in July
        else { box(ctx, '#000000', fx - 5, y - lifts, 11, 3); box(ctx, '#000000', fx - 3, y - 3 - lifts, 7, 4); box(ctx, hat, fx - 4, y + 1 - lifts, 9, 1); box(ctx, hat, fx - 2, y - 2 - lifts, 5, 3); }
        if (backwards) { for (const dx of [-2, 1]) { box(ctx, '#FFFFFF', fx + dx, y + 3, 2, 3); box(ctx, '#000000', fx + dx + 1, y + 4, 1, 1); } box(ctx, '#000000', fx - 1, y + 7, 3, 2); }
        else { box(ctx, '#000000', fx - 2, y + 4, 2, 1); box(ctx, '#000000', fx + 1, y + 4, 2, 1); box(ctx, k === 1 ? [6, 6, 6] : [3, 2, 1], fx - 2, y + 6, 5, 2); } // they play it with their eyes shut, and with moustaches
        for (let i = 0; i < 9; i++) { box(ctx, '#000000', fx - 7 + i, y + 10 - Math.round((8 - i) * 0.5), 2, 3); } // the neck
        for (let i = 0; i < 8; i++) { box(ctx, '#000000', fx - 1 - i, y + 10 + i, i * 2 + 3, 1); if (i) box(ctx, i === 7 ? [6, 4, 0] : [7, 6, 1], fx - i, y + 10 + i, i * 2 + 1, 1); }
        box(ctx, '#000000', fx - 8, y + 18, 17, 1); box(ctx, [5, 3, 0], fx - 3, y + 15, 2, 1); box(ctx, [5, 3, 0], fx + 2, y + 13, 1, 1); box(ctx, [5, 3, 0], fx + 2, y + 16, 2, 1);
        box(ctx, '#000000', fx - 1, y + 13 + flip(time + k * 0.02, 12) * 2, 5, 4); box(ctx, [7, 5, 3], fx, y + 14 + flip(time + k * 0.02, 12) * 2, 3, 2); // twelve times a second
    });
    for (let i = 0; i < 2; i++) { const t = mod(time * 0.8 + i * 0.5, 1); note(ctx, x + 8 - i * 26 + Math.round(Math.sin(t * 8) * 2), Math.round(base - 28 - (backwards ? 1 - t : t) * 16), i ? '#FFFFFF' : '#000000'); }
}

/** Those below, arm in arm, and all of them to the same side; as soon as it is necessary everybody has an umbrella. */
function drawPeople(ctx, at, time, wet, beat) {
    for (let i = 0; i < ROUND / 20; i++) {
        const x = mod(i * 20 + 9 - at, ROUND) + X - 40 + Math.round(Math.sin(beat / 2) * 2);
        if (x > X + W + 14 || x < X - 14) continue;
        const guest = GUESTS[(i * 5) % GUESTS.length];
        const y = Y + PEOPLE - 6 + (i % 3) - (Math.cos(beat) > 0.6 ? 1 : 0);
        box(ctx, '#000000', x + 4, y + 9, 12, 4); box(ctx, guest.top[0], x + 5, y + 10, 10, 2); // an arm round whoever is next
        box(ctx, '#000000', x - 5, y - 2, 11, 14); box(ctx, guest.skin.base, x - 4, y + 1, 9, 8); box(ctx, guest.hair[0], x - 4, y - 1, 9, 3); box(ctx, guest.top[0], x - 4, y + 8, 9, 4);
        box(ctx, '#000000', x - 2, y + 3, 1, 2); box(ctx, '#000000', x + 2, y + 3, 1, 2); box(ctx, '#000000', x - 1, y + 6, 3, 1 + flip(time + i, 2));
        const open = wet < 0 ? 0 : Math.min(1, wet * 5 - (i % 4) * 0.25);
        if (open <= 0) continue;
        const [c, d] = [[[7, 1, 1], [7, 7, 7]], [[2, 4, 7], [7, 7, 7]], [[7, 6, 1], [1, 4, 1]], [[7, 4, 6], [5, 1, 4]]][i % 4];
        const half = Math.round(12 * open);
        box(ctx, '#000000', x + 5, y - 14, 1, 20);
        for (let k = 0; k < 7; k++) { const w = Math.round(Math.sqrt(1 - ((6 - k) / 7) ** 2) * half); box(ctx, '#000000', x + 5 - w - 1, y - 16 + k, w * 2 + 3, 1); for (let dx = -w; dx <= w; dx++) box(ctx, Math.floor((dx + 60) / 5) % 2 ? c : d, x + 5 + dx, y - 16 + k, 1, 1); }
    }
}

/** What the ring round the tower says: now. */
function drawRing(ctx, rules, time) {
    if (rules.asleep) return; // somebody else can look
    const [x, y] = [X + RING.x, Y + RING.y];
    const { last, age, tower } = rules;
    const since = last ? age - last.at : 9;
    const next = tower >= 0 ? TOWERS[tower] * BAR - age : 9;
    const hit = since < 0.45 && ['great', 'good'].includes(last.what);
    const colour = hit ? [2, 7, 2] : since < 0.4 && last.what === 'cow' ? [7, 1, 0] : Math.abs(next) < 0.21 ? '#FFFFFF' : [7, 6, 1];
    const r = RING.r + (hit ? 2 : 0) - (Math.abs(next) < 0.12 ? 1 : 0);
    if (rules.bar < SHOWN + 0.6) { // the first time somebody points at it
        const near = Math.abs(rules.bar - SHOWN) < 0.35;
        for (let i = 0; i < 6; i++) box(ctx, near ? '#FFFFFF' : [7, 6, 1], x - 5 + i, y - RING.r - 13 + i - flip(time, 5) * 2, 11 - i * 2, 1);
    } else if (next > 0 && next < BAR) { // it closes in, and is there on the beat
        const far = r + 1 + Math.round((Math.ceil((next / BAR) * 10) / 10) * 22);
        for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2 + 0.05; const [dx, dy] = [Math.round(x + Math.cos(a) * far), Math.round(y + Math.sin(a) * far)]; if (dx > X + 2 && dx < X + W - 24 && dy > Y + 12) { box(ctx, '#000000', dx, dy, 3, 3); box(ctx, '#FFFFFF', dx, dy, 2, 2); } }
    }
    for (const [grow, c] of [[1, '#000000'], [0, colour]]) for (let i = 0; i < 40; i++) {
        if (i % 10 === 0 || i % 10 === 9) continue; // four gaps
        const a = (i / 40) * Math.PI * 2;
        box(ctx, c, Math.round(x + Math.cos(a) * r) - 1 - grow, Math.round(y + Math.sin(a) * r) - 1 - grow, 3 + grow * 2, 3 + grow * 2);
    }
    const now = Math.abs(next) < LOOK.good;
    ball(ctx, now ? [7, 6, 1] : [6, 0, 0], x - r - 6, y - r + 3, now ? 7 : 6);
    lettering(ctx, 'A', x - r - 5, y - r + 6, now ? '#000000' : '#FFFFFF');
    if (rules.bar < SHOWN + 0.6) plaque(ctx, Math.abs(rules.bar - SHOWN) < 0.35 ? 'THERE IT IS!' : 'FIND THE CHURCH', x + 4, y + 36, Math.abs(rules.bar - SHOWN) < 0.35);
    else if (rules.bar < STOPS) plaque(ctx, 'CHURCH HERE = A', x + 4, y + 36, now);
    if (rules.bar < STOPS) for (let i = 0; i < 3; i++) { // one, two, three
        const on = Math.floor((age / BAR) * 3) % 3 === i;
        box(ctx, '#000000', x - 13 + i * 10, y + 24, 7, 7);
        box(ctx, on ? (i ? [7, 6, 1] : [2, 7, 2]) : [2, 2, 2], x - 12 + i * 10, y + 25, 5, 5);
    }
    if (hit) for (let i = 0; i < (last.what === 'great' ? 4 : 2); i++) note(ctx, Math.round(x - 16 + i * 10 + Math.sin(since * 9 + i) * 2), Math.round(y - 14 - since * 34 + (i % 2) * 6), [[7, 6, 1], [2, 7, 2], [5, 6, 7], [7, 4, 6]].map(rgb)[i]);
    if (since < 0.7 && last.what === 'cow') bubble(ctx, 'MUH?', x - 16, y - 34, 32, '#000000');
}

/** What is meant by that, on a little board of its own. */
function plaque(ctx, text, x, y, hot = false) {
    ctx.font = '6px monospace';
    const wide = textWidth(text, ctx.font) + 6;
    const left = Math.min(X + W - 24 - wide, x - (wide >> 1));
    box(ctx, '#000000', left - 1, y - 1, wide + 2, 11);
    box(ctx, hot ? [7, 6, 1] : [5, 3, 1], left, y, wide, 9);
    box(ctx, hot ? '#FFFFFF' : [6, 4, 2], left, y, wide, 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = hot ? '#000000' : '#FFFFFF';
    drawText(ctx, text, left + (wide >> 1), y + 7);
    ctx.textAlign = 'left';
}

/** From the stomach to the teeth: how one feels, and what is on its way up. */
function drawGullet(ctx, rules, time) {
    const [x, y, h] = [X + W - 15, Y + 27, 84];
    const { queasy, surge, bar, gulped } = rules;
    box(ctx, '#000000', x - 2, y - 2, 11, h + 4);
    box(ctx, [2, 1, 1], x - 1, y - 1, 9, h + 2);
    const full = Math.round(queasy * h);
    box(ctx, queasy < 0.4 ? [2, 6, 2] : queasy < 0.7 ? [7, 6, 1] : flip(time, 8) ? [7, 1, 0] : [7, 4, 0], x, y + h - full, 7, full);
    for (let i = 0; i < 3; i++) if (full > 6) box(ctx, '#FFFFFF', x + 1 + ((i * 3) % 5), y + h - 2 - Math.floor(mod(time * 14 + i * 9, full - 3)), 1, 1);
    // a face at either end of it
    for (const [fy, c, sick] of [[y - 12, [4, 6, 2], true], [y + h + 3, [7, 5, 3], false]]) { box(ctx, '#000000', x - 1, fy, 9, 9); box(ctx, c, x, fy + 1, 7, 7); box(ctx, '#000000', x + 1, fy + 3, 1, 1 + (sick ? 0 : 1)); box(ctx, '#000000', x + 5, fy + 3, 1, 1 + (sick ? 0 : 1)); box(ctx, '#000000', x + 2, fy + 6, 3, 1); if (!sick) { box(ctx, '#000000', x + 1, fy + 5, 1, 1); box(ctx, '#000000', x + 5, fy + 5, 1, 1); } }
    const i = gulped.indexOf(null);
    const near = i >= 0 && Math.abs(SURGES[i] - bar) * BAR < GULP;
    if (surge === null) return;
    const zone = y + 6;
    box(ctx, near ? '#FFFFFF' : [7, 6, 1], x - 5, zone - 1, 17, 1); box(ctx, near ? '#FFFFFF' : [7, 6, 1], x - 5, zone + 11, 17, 1);
    const at = Math.round(y + h - full + (zone + 5 - (y + h - full)) * Math.min(1.12, surge));
    ball(ctx, near ? [7, 3, 1] : [6, 2, 1], x + 3, at, 4); box(ctx, [7, 5, 3], x + 1, at - 2, 2, 1); // half a metre, or a part of it
    ball(ctx, near ? [7, 6, 1] : [0, 3, 1], x - 13, zone + 5, near ? 7 : 6); lettering(ctx, 'B', x - 12, zone + 8, near ? '#000000' : '#FFFFFF');
    plaque(ctx, near ? 'SWALLOW = B!' : 'IT COMES UP...', x - 38, Y + 17, near);
}

/** `run` is a FairRun at this station. */
export function drawRide(ctx, run, { time, lamps, light }) {
    const { rules } = run.runner.station;
    const look = getLook(run.player.look);
    const { rounds, speed, queasy, surge, spits, last, age, bar } = rules;
    const at = mod(Math.round(rounds * ROUND) + TOWER, ROUND);     // px of the village that are in the ring
    const swing = Math.max(-1, Math.min(1, speed));
    drawPanel(ctx, { picture: () => panorama(light), age, time, lamps, clipped: () => {
        const from = X + RING.x - at;
        const picture = panorama(light);
        for (const k of [-1, 0, 1]) if (from + k * ROUND < X + W && from + (k + 1) * ROUND > X) ctx.drawImage(picture, from + k * ROUND, Y);
        const since = last ? age - last.at : 9;
        const beat = (age / BAR) * Math.PI * 2;
        drawBand(ctx, mod(at - RING.x + 40, ROUND), time, beat, bar >= BACK && bar < STOPS);
        drawPeople(ctx, mod(at - RING.x + 40, ROUND), time, rules.spat ? age - rules.spatAt : -1, beat);
        if (Math.abs(speed) > 0.35) for (let i = 0; i < 9; i++) { // wind
            const y = Y + 18 + Math.floor(grainAt(i, 3) * 78);
            const x = mod(Math.round(grainAt(i, 8) * 230 - time * 420 * Math.sign(speed) * (0.7 + grainAt(i, 5) * 0.6)), 230) - 24;
            box(ctx, i % 3 ? [7, 7, 7] : [5, 6, 7], X + x, y, 10 + Math.round(Math.abs(speed) * 14), 1);
        }
        drawRing(ctx, rules, time);
        // whoever it is, on four chains
        const [sx, sy] = [X + RIDER + Math.round(swing * -9 + Math.sin(beat) * 2), Y + 122 - Math.round(Math.abs(swing) * 7 + Math.cos(beat) * 1.5)];
        const seat = sy - 29;
        const steel = litStyle(rgb([4, 4, 5]), light);
        for (const [dx, tx] of [[-17, -10], [17, 10]]) for (const d of [0, 3]) line(ctx, d ? '#000000' : steel, X + RIDER + tx + d, Y, sx + dx + (dx < 0 ? d : -d), seat, 1);
        const rises = surge !== null && spits <= 0 ? surge : 0;
        const gulps = since < 0.35 && last.what === 'gulp';
        const up = since < 0.5 && last.what === 'up';
        const bad = queasy > 0.62 || spits > 0;
        const face = rules.asleep ? { eyes: 'shut', mouth: 'snore' } : spits > 0 ? { eyes: 'strain', mouth: 'wail', puff: 1 } : up ? { eyes: 'wide', mouth: 'grit', puff: 5 } : gulps ? { eyes: 'strain', mouth: 'flat', gulp: { at: since / 0.35 } }
            : rises > 0.25 ? { eyes: 'wide', mouth: 'flat', puff: Math.round(rises * 5) } : bad ? { eyes: 'dizzy', mouth: 'grit' } : queasy > 0.38 ? { eyes: 'chase', mouth: 'flat' } : { eyes: 'mug', mouth: 'yodel' };
        box(ctx, '#000000', sx - 18, seat - 1, 37, 6); box(ctx, litStyle(rgb([5, 3, 1]), light), sx - 17, seat, 35, 4);
        const figure = inLight(ctx, light, () => drawFrontFigure(ctx, look, sx, sy, { time, seat: 27, sick: bad, shadow: false, right: { x: 17, y: 0 }, free: { x: -17, y: 0 }, bob: spits > 0 ? flip(time, 12) * 2 : 0, sway: 0, flush: 0, sweat: bad, ...face }));
        box(ctx, '#000000', sx - 19, seat - 9, 39, 3); box(ctx, steel, sx - 18, seat - 8, 37, 1); // the bar across the lap: it is only a bar
        if (rules.asleep && figure) {
            const { head, mouth } = figure;
            nightcap(ctx, head.x, head.y, flip(time, 1.6));
            snoreBubble(ctx, mouth.x + 9, mouth.y - 3, 2 + Math.round((Math.sin(time * 4.6) + 1) * 2.5));
            for (let i = 0; i < 3; i++) { const t = (time * 0.45 + i / 3) % 1; const [zx, zy] = [Math.round(head.x + 24 + t * 30), Math.round(head.y - 2 - t * 26)]; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) lettering(ctx, 'Z', zx + dx, zy + dy, '#000000'); lettering(ctx, 'Z', zx, zy, '#FFFFFF'); }
            const n = Math.floor(time * 0.9) % 3; // the whole village tiptoes
            if (time % 1.11 < 0.8) bubble(ctx, 'SHHH!', X + 96 + n * 24, Y + PEOPLE - 28, 36, '#000000');
        }
        if (spits > 0 && figure) spray(ctx, figure.mouth, 1.2 - spits, Math.sign(speed) || 1);
        drawCanopy(ctx, rounds, time, lamps);
        drawGullet(ctx, rules, time);
    } });
}

/** It is what one has had today: sausage, wheat beer, and some candy floss from this afternoon. */
function spray(ctx, mouth, age, dir) {
    for (let i = 0; i < 46; i++) {
        const a = age * 1.5 - i * 0.022;
        if (a < 0 || a > 0.9) continue;
        const x = mouth.x - dir * (6 + a * (46 + (i % 7) * 9));
        const y = mouth.y + 2 + a * a * 150 - a * (14 + (i % 5) * 5);
        if (y > Y + H) continue;
        box(ctx, [[7, 6, 1], [6, 5, 1], [6, 2, 1], [7, 4, 6], [3, 6, 2]][i % 5], Math.round(x), Math.round(y), 2 + (i % 3), 2 + (i % 2));
    }
}

/** The edge of the roof, and it goes round the other way. */
function drawCanopy(ctx, rounds, time, lamps) {
    const at = Math.round(rounds * ROUND * 0.45);
    for (let x = 0; x < W; x++) {
        const s = mod(x + at, 24);
        const deep = 8 + Math.round(Math.sin((s / 24) * Math.PI) * 5);
        box(ctx, '#000000', X + x, Y, 1, deep + 1);
        box(ctx, mod(Math.floor((x + at) / 24), 2) ? [6, 0, 1] : [7, 6, 2], X + x, Y, 1, deep);
    }
    for (let i = -1; i < W / 12 + 1; i++) { const x = X + i * 12 + 12 - mod(at, 12); box(ctx, lamps && flip(time + i * 0.3, 4) ? '#FFFFFF' : [7, 5, 1], x, Y + 2, 2, 2); }
}

/** Painted before anybody gets on. */
export const prepareRide = (light) => panorama(light);
