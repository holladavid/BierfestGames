import { inLight, litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { drawn } from '../../render/phases.js';
import { plate } from '../../render/plate.js';
import { box, grainAt } from '../../render/woodwork.js';
import { poured } from '../../render/occasion.js';
import { athleteSheet } from '../../shared/athlete/sheet.js';
import { CELL } from '../../shared/athlete/pixels.js';
import { WAITRESS } from '../../shared/athlete/sideSheet.js';
import { drawCowFront } from '../../shared/tent/cow.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { drawWaldi } from '../../shared/Waldi.js';
import { drawTractor } from '../can-stab/yard.js';
import { KINDS } from './course.js';
import { BAND, GRANDPA_LOOK, GUESTS, LOWER, WAITRESS_LOOK, drawFolk } from '../../shared/fair/folk.js';
import { MASTER_OF_WALDI } from '../../shared/fair/guests.js';
import { disc, lettering, line } from './stalls.js';

// What is in the way, seen from the side. LANE is where one runs; what moves comes from the stalls (BACK) and goes
// back there. Every picture says when it is in the way: then it stands on the lane.

export const LANE = 177;
const BACK = 159;
const flip = (time, pace) => Math.floor(time * pace) % 2;
const ease = (p) => p * p * (3 - 2 * p);

/** 0: back at the stalls, 1: on the lane. `p` is roundOf(): in the way from 0 to `busy`. */
function depthOf(p, busy, takes = 0.13) {
    if (p < busy) return 1;
    if (p < busy + takes) return 1 - ease((p - busy) / takes);
    return p > 1 - takes ? ease((p - 1 + takes) / takes) : 0;
}

const puddle = plate(48, 18, (ctx) => { // somebody has cried over it already
    for (const [grow, c] of [[1, '#000000'], [0, poured([7, 5, 0])]]) for (let y = 0; y < 14; y++) { const half = Math.round(Math.sqrt(1 - ((y - 7) / 7.2) ** 2) * (17 + Math.sin(y * 1.3) * 3)); box(ctx, c, 23 - half - grow, y + 2 - (grow && y === 0 ? 1 : 0), half * 2 + 1 + grow * 2, grow ? 2 : 1); }
    for (const [x, y, w] of [[12, 5, 9], [18, 8, 14], [14, 11, 6]]) box(ctx, poured([7, 6, 2]), x, y, w, 1);
    for (const [x, y, w] of [[9, 9, 4], [30, 6, 6], [26, 13, 7], [20, 3, 5]]) box(ctx, '#FFFFFF', x, y, w, 2);
});
const crate = plate(26, 30, (ctx) => {
    for (const y of [0, 14]) { box(ctx, '#000000', 0, y + 3, 26, 13); box(ctx, y ? [6, 1, 0] : [1, 3, 6], 1, y + 4, 24, 11); box(ctx, y ? [4, 0, 0] : [0, 2, 4], 1, y + 12, 24, 3); box(ctx, '#000000', 9, y + 6, 8, 3); }
    for (let x = 3; x < 24; x += 5) { box(ctx, '#000000', x - 1, 0, 5, 4); box(ctx, [4, 2, 0], x, 0, 3, 4); box(ctx, [6, 6, 6], x, 0, 3, 1); }
});
const bale = plate(34, 20, (ctx) => {
    box(ctx, '#000000', 0, 0, 34, 20); box(ctx, [6, 5, 1], 1, 1, 32, 18);
    for (let i = 0; i < 90; i++) box(ctx, [[7, 7, 3], [5, 4, 0], [7, 6, 2]][i % 3], 1 + Math.floor(grainAt(i, 1) * 28), 1 + Math.floor(grainAt(i, 2) * 18), 3 + (i % 3), 1);
    for (const x of [9, 23]) box(ctx, [6, 1, 1], x, 1, 1, 18);
});

function goose(ctx, x, y, time, c, angry) {
    const step = flip(time, 9);
    const neck = angry ? 2 : 0;
    for (const [d, k] of [[-1, step], [4, 1 - step]]) { box(ctx, '#000000', x + d - 1, y - 6, 3, 6); box(ctx, c([7, 4, 0]), x + d, y - 6, 1, 5 - k); box(ctx, c([7, 4, 0]), x + d - 2, y - 1 - k, 3, 1); }
    disc(ctx, '#000000', x + 3, y - 10, 9, 0.6); disc(ctx, c([7, 7, 7]), x + 3, y - 10, 8, 0.55); box(ctx, c([5, 5, 6]), x + 3, y - 9, 8, 2); box(ctx, c([7, 7, 7]), x + 10, y - 14 - step, 4, 4);
    line(ctx, '#000000', x - 5, y - 12, x - 9 - neck, y - 22 + neck * 2, 5); line(ctx, c([7, 7, 7]), x - 4, y - 11, x - 8 - neck, y - 21 + neck * 2, 3); // she lowers her head, and that means something
    const [hx, hy] = [x - 11 - neck, y - 24 + neck * 2];
    box(ctx, '#000000', hx - 1, hy - 1, 8, 7); box(ctx, c([7, 7, 7]), hx, hy, 6, 5); box(ctx, '#000000', hx + 1, hy + 1, 1, 1);
    box(ctx, c([7, 4, 0]), hx - 5, hy + 1, 5, 2); if (angry) box(ctx, c([7, 4, 0]), hx - 5, hy + 4 + step, 5, 1);
    for (const s of [0, 1]) if (angry) box(ctx, c([7, 7, 7]), x + 2 + s * 4, y - 20 - step * 2 + s * 2, 5, 6);
}

/** Whoever is chased by her; she looks to the left, or to the right with `flip`. */
export function drawGoose(ctx, x, y, { time, light, angry = false, flip: turned = false }) {
    ctx.save();
    ctx.translate(x, y);
    if (turned) ctx.scale(-1, 1);
    goose(ctx, 0, 0, time, (colour) => litStyle(rgb(colour), light), angry);
    ctx.restore();
}

/** The bass drum, the trumpet, the tuba: what a folk figure of the band has with it. */
function instrument(ctx, n, x, y, c, time) {
    if (n === 1) { disc(ctx, '#000000', x + 8, y - 20, 10); disc(ctx, c([7, 7, 6]), x + 8, y - 20, 9); disc(ctx, c([6, 1, 1]), x + 8, y - 20, 9 - 6); if (flip(time, 4)) box(ctx, c([6, 4, 2]), x + 14, y - 31, 2, 8); }
    else if (n === 2) { box(ctx, '#000000', x + 2, y - 30, 17, 5); box(ctx, c([7, 6, 1]), x + 3, y - 29, 13, 3); box(ctx, c([7, 6, 1]), x + 16, y - 31, 4, 7); }
    else { // the tuba: a ring, a neck and a mouth like a barn door; and somebody lives in there
        for (const [r, colour] of [[9, '#000000'], [8, c([7, 5, 0])], [4, '#000000'], [3, c([1, 2, 6])]]) disc(ctx, colour, x + 5, y - 23, r);
        for (let i = 0; i < 16; i++) { const half = i < 9 ? 11 - Math.round(i * 0.9) : 3; box(ctx, '#000000', x + 13 - half - 1, y - 50 + i, half * 2 + 3, 1); if (i) box(ctx, c(i < 3 ? [7, 7, 4] : [7, 6, 1]), x + 13 - half, y - 50 + i, half * 2 + 1, 1); }
        box(ctx, '#000000', x + 5, y - 49, 17, 2);
        if (Math.floor(time * 0.7) % 3 === 0) for (const d of [10, 15]) box(ctx, [7, 7, 7], x + d, y - 51, 2, 2);
    }
}

/**
 * The parts of one thing, for whoever sorts them by depth.
 * @param {object} one an obstacle of course.js, `x` on the screen, `p`: roundOf(), `met`: null, 'missed' or 'hit'
 * @returns {[number, () => void][]} [y of the feet, draw]
 */
export function partsOf(ctx, one, x, { p, time, met, light, who = GUESTS, hitFor = null, near = false }) {
    const c = (colour) => litStyle(rgb(colour), light);
    const lit = (draw) => () => inLight(ctx, light, draw);
    const busy = KINDS[one.kind].moves?.[1] ?? 0;
    const t = drawn(time);
    const seed = one.id;
    const image = (picture, dx, y) => () => ctx.drawImage(picture(light), Math.round(x) + dx, y);
    switch (one.kind) {
        case 'puddle': return [[LANE - 12, () => { ctx.drawImage(puddle(light), Math.round(x) - 22, LANE - 11); if (flip(time + seed, 2)) box(ctx, [7, 7, 6], Math.round(x) - 6 + (seed % 9), LANE - 6, 3, 1); }], [BACK + 6, () => { const mx = Math.round(x) + 26; box(ctx, '#000000', mx - 1, LANE - 9, 11, 8); box(ctx, c([5, 6, 7]), mx, LANE - 8, 9, 6); box(ctx, c(poured([7, 5, 0])), mx, LANE - 4, 6, 2); }]];
        case 'crate': return [[LANE, image(crate, -13, LANE - 28)]];
        case 'bale': return [[LANE, image(bale, -17, LANE - 18)]];
        case 'hen': {
            const flies = hitFor !== null && hitFor < 1.4;
            const at = Math.round(x - 3 + (flies ? hitFor * 60 : Math.sin(t * 1.3 + seed) * 4));
            return [[LANE, lit(() => { drawTheHen(ctx, at, LANE + 1, { kind: flies ? 'flutters' : near ? 'stands' : flip(time + seed, 1) ? 'pecks' : 'stands', left: !flies, step: flip(time, 8), up: flies ? Math.round(Math.sin(Math.min(1, hitFor / 1.4) * Math.PI) * 38) : 0 }); if (flies) for (let i = 0; i < 6; i++) box(ctx, [7, 7, 7], Math.round(x + Math.sin(i * 2 + hitFor * 4) * 14), Math.round(LANE - 34 + hitFor * 22 + i * 3), 2, 1); })]];
        }
        case 'goose': return [[LANE, () => goose(ctx, Math.round(x), LANE + 1, time, c, near)]];
        case 'floss': return [[LANE, () => { const fx = Math.round(x); line(ctx, c([6, 5, 3]), fx + 6, LANE - 1, fx + 16, LANE - 5, 2); for (const [dx, r] of [[-5, 6], [4, 7]]) disc(ctx, '#000000', fx + dx, LANE - 6, r + 1, 0.8); for (const [dx, r] of [[-5, 6], [4, 7]]) disc(ctx, c([7, 4, 6]), fx + dx, LANE - 6, r, 0.8); disc(ctx, c([7, 6, 7]), fx - 2, LANE - 8, 3, 0.8); for (const d of [0, 1, 2]) box(ctx, '#000000', fx - 12 + d * 9 + flip(time * 3 + d, 5), LANE - 15 - d * 2, 1, 1); }]]; // three wasps
        case 'leash': { // Waldi stands in the middle of the way, as long as he is, and his master pulls from the stalls
            const pull = flip(time, 6);
            const hops = hitFor !== null && hitFor < 0.5 ? Math.round(Math.sin((hitFor / 0.5) * Math.PI) * 9) : 0; // he is quicker than one thinks
            const [mx, dx] = [Math.round(x) - 42, Math.round(x) - 9];
            return [
                [BACK + 3, lit(() => drawFolk(ctx, MASTER_OF_WALDI, `pull_${pull}`, mx, BACK + 3, { flip: false }))],
                [LANE - 1, () => { for (const [grow, colour] of [[1, '#000000'], [0, c([7, 0, 1])]]) for (let i = 0; i <= 30; i++) { const s = i / 30; box(ctx, colour, Math.round(mx + 12 + (dx - mx - 12) * s) - grow, Math.round(BACK - 15 + (LANE - 9 - hops - BACK + 15) * s + Math.sin(s * Math.PI) * 3 + (pull ? 1 : 0)) - grow, 2 + grow * 2, 2 + grow * 2); } }],
                [LANE, lit(() => drawWaldi(ctx, dx, LANE - hops, { step: pull, eager: time }))]
            ];
        }
        case 'rope': { // they have been holding it since four o'clock, and nobody has told them
            const pull = flip(time + seed, 3);
            return [
                [BACK, lit(() => { drawFolk(ctx, LOWER[seed % 4], `pull_${1 - pull}`, x - 46, BACK - 2, { flip: false }); drawFolk(ctx, LOWER[(seed + 1) % 4], `pull_${pull}`, x - 24, BACK + 1); })],
                [LANE - 1, () => { for (let i = 0; i <= 46; i++) { const s = i / 46; const [rx, ry] = [Math.round(x - 38 + s * 48), Math.round(BACK - 17 + s * 44 + (pull ? Math.sin(s * 9) : 0))]; box(ctx, '#000000', rx - 1, ry - 1, 4, 5); } for (let i = 0; i <= 46; i++) { const s = i / 46; box(ctx, c(i % 4 < 2 ? [7, 7, 5] : [6, 5, 2]), Math.round(x - 38 + s * 48), Math.round(BACK - 17 + s * 44 + (pull ? Math.sin(s * 9) : 0)), 2, 3); } const f = Math.round(x - 8); box(ctx, c([6, 0, 1]), f, LANE - 9, 5, 6); }] // the flag in the middle
            ];
        }
        case 'hose': return [[LANE - 1, () => { // it leaks, so it has been found
            const hx = Math.round(x) + 3;
            for (const [grow, colour] of [[1, '#000000'], [0, c([6, 5, 4])], [-2, c([6, 0, 1])]]) for (let i = 0; i <= 40; i++) { const s = i / 40; box(ctx, colour, Math.round(hx - 14 + s * 26 + Math.sin(s * 7) * 5) - 2 - grow, Math.round(BACK - 2 + s * 36) - grow, 5 + grow * 2, Math.max(2, 2 + grow * 2)); }
            for (let i = 0; i < 9; i++) { const a = (time * 1.6 + i / 9) % 1; box(ctx, i % 2 ? [5, 6, 7] : '#FFFFFF', Math.round(hx + (i - 4) * a * 4), Math.round(LANE - 7 - Math.sin(a * Math.PI) * 19), 2, 2); }
        }]];
        case 'sleeper': return [[LANE, lit(() => { drawFolk(ctx, who[0], `sleep_${flip(time, 1)}`, x + 3, LANE + 2); const z = (time * 0.5 + seed * 0.3) % 1; lettering(ctx, 'Z', Math.round(x + 18 + z * 8), Math.round(LANE - 14 - z * 16), z < 0.75 ? '#FFFFFF' : [4, 4, 6]); })]];
        case 'tray': {
            const { image: sheet, data } = athleteSheet(WAITRESS_LOOK, WAITRESS);
            const { x: sx, y: sy } = data.frames[`${met === 'hit' ? 'back' : 'carry'}_${Math.floor(time * 6) % 4}`].frame;
            void sheet;
            return [[LANE, lit(() => {
                const own = athleteSheet(WAITRESS_LOOK, WAITRESS).image;
                ctx.save(); ctx.translate(Math.round(x), LANE - 47); ctx.scale(-1, 1); ctx.drawImage(own, sx, sy, CELL, CELL, -24, 0, CELL, CELL); ctx.restore();
            })]];
        }
        case 'drunks': {
            const d = depthOf(p, busy, 0.16);
            const y = Math.round(BACK + 2 + (LANE - BACK) * d);
            const lean = [0, 1, 2, 1][Math.floor(time * 3) % 4];
            const hugs = hitFor !== null && hitFor < 2;
            return [[y, lit(() => {
                drawFolk(ctx, who[0], `sway_${lean}`, x - (hugs ? 17 : 10), y);
                drawFolk(ctx, who[1], `sway_${2 - lean}`, x + (hugs ? 17 : 10), y - 1, { flip: true });
                for (let i = 0; i < 2; i++) { const a = (time * 0.7 + i * 0.5) % 1; const [nx, ny] = [Math.round(x - 12 + i * 22 + Math.sin(a * 9) * 3), Math.round(y - 52 - a * 14)]; box(ctx, '#FFFFFF', nx + 2, ny, 1, 6); box(ctx, '#FFFFFF', nx, ny + 5, 3, 2); box(ctx, '#FFFFFF', nx + 3, ny, 2, 1); }
            })]];
        }
        case 'band': return [0, 1, 2, 3].map((k) => { // in step, more or less
            const q = p > 0.8 ? p - 1 : p;
            const y = Math.round(LANE + (q - 0.05 - k * 0.115) * 118);
            const [bx, by] = [Math.round(x - 18 + (y - BACK) * 0.7), Math.max(BACK - 2, y)];
            if (by > 236) return [0, () => {}];
            return [by, lit(() => { drawFolk(ctx, BAND, `walk_${(Math.floor(time * 6) + k) % 4}`, bx, by); instrument(ctx, (k + 1) % 4 || 3, bx, by, (v) => rgb(v), time); })];
        });
        case 'cow': {
            const y = Math.round(BACK + (LANE + 3 - BACK) * depthOf(p, busy));
            return [[y, lit(() => drawCowFront(ctx, Math.round(x) - 28, y + (depthOf(p, busy) % 1 ? flip(time, 6) : 0), t, { mood: hitFor !== null && hitFor < 1 ? 'moos' : 'chews', swing: Math.sin(t * 5) * (depthOf(p, busy) % 1 ? 1 : 0.2) }))]];
        }
        case 'tractor': {
            const d = depthOf(p, busy);
            const y = Math.round(BACK + (LANE + 5 - BACK) * d);
            return [[y, lit(() => { ctx.save(); ctx.translate(Math.round(x) - 24, y - 156 - (d % 1 ? flip(time, 11) : 0)); drawTractor(ctx, { time, lamp: 1, hoots: hitFor !== null && hitFor < 0.6 ? hitFor : null }); ctx.restore(); })]];
        }
        case 'grandpa': {
            const d = depthOf(p, busy, 0.18);
            const y = Math.round(BACK + (LANE - BACK) * d);
            const walks = d % 1 !== 0;
            return [[y, lit(() => drawFolk(ctx, GRANDPA_LOOK, walks ? `walk_${Math.floor(time * 5) % 4}` : `stand_${flip(time, 2)}`, x, y, { flip: p > busy && p < 0.8 ? true : flip(time, 0.8) === 1 }))]];
        }
        default: return [];
    }
}
