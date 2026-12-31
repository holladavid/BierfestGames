import { drawText } from '../../render/PixelFont.js';
import { litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { plate } from '../../render/plate.js';
import { box, grain, grainAt } from '../../render/woodwork.js';
import { dithered } from '../../shared/fair/backdrop.js';
import { COOK, GUESTS, drawFolk, idlePose } from '../../shared/fair/folk.js';
import { bulb } from './rides.js';

// The stalls along the way. Each is a hut with a lamp in it, somebody who sells something, and on the roof what it
// is, as big as the roof allows. They stand on GROUND; the way begins right in front of them.

export const GROUND = 154;
const H = 128;                  // from the ground to the beam at the top of the screen
const SIGN = 44, AWNING = 57, COUNTER = 102; // rows of a plate

const flip = (time, pace) => Math.floor(time * pace) % 2;
const mod = (a, b) => ((a % b) + b) % b;

export function disc(ctx, colour, x, y, r, flat = 1) {
    for (let dy = -Math.round(r * flat); dy <= Math.round(r * flat); dy++) {
        const half = Math.floor(Math.sqrt(Math.max(0, (r + 0.4) ** 2 - (dy / flat) ** 2)));
        box(ctx, colour, x - half, y + dy, half * 2 + 1, 1);
    }
}
export function line(ctx, colour, x0, y0, x1, y1, w = 1, h = w) {
    const steps = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) box(ctx, colour, Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), w, h);
}
export function lettering(ctx, text, x, y, colour, { font = 'bold 8px monospace', wide } = {}) {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    drawText(ctx, text, x, y, wide);
    ctx.textAlign = 'left';
}

// --- A hut --------------------------------------------------------------------------------------------------

/**
 * @param {number} w how wide
 * @param {object} o `cloth`: the two colours of the awning; `sign` and its `ground` and `ink`; `wall`: the boards
 *        below; `goods(ctx, w)`: what hangs and lies in the light; `front(ctx, w)`: what is painted on the counter;
 *        `roof(ctx, w)`: what sits on top
 */
function hut(w, { cloth = [[6, 0, 1], [7, 7, 7]], sign, ground = [2, 1, 0], ink = [7, 6, 2], wall = [5, 3, 1], back = [5, 3, 1], goods, front, roof }) {
    return plate(w + 12, H, (ctx) => {
        ctx.translate(6, 0);
        box(ctx, '#000000', 0, AWNING, w, H - AWNING);
        ctx.lamp(() => { // the light is on, and it is warm in there
            for (let y = AWNING + 8; y < COUNTER; y++) for (let x = 2; x < w - 2; x++) {
                const far = Math.hypot((x - w / 2) / (w * 0.6), (y - AWNING - 8) / 40);
                box(ctx, dithered(x, y, 1.35 - far * 1.5) ? back.map((c) => Math.min(7, c + 2)) : back, x, y, 1, 1);
            }
            goods?.(ctx, w);
        });
        box(ctx, '#000000', -1, COUNTER - 1, w + 2, H - COUNTER + 1); // the counter
        box(ctx, wall.map((c) => Math.min(7, c + 1)), 0, COUNTER, w, 3);
        box(ctx, wall, 0, COUNTER + 4, w, H - COUNTER - 5);
        for (let x = 7; x < w; x += 9) box(ctx, wall.map((c) => Math.max(0, c - 2)), x, COUNTER + 4, 1, H - COUNTER - 5);
        grain(ctx, 1, COUNTER + 6, w - 2, H - COUNTER - 8, [wall.map((c) => Math.min(7, c + 1)), wall.map((c) => Math.max(0, c - 1))], 5);
        front?.(ctx, w);
        for (const x of [0, w - 3]) { box(ctx, '#000000', x - 1, AWNING, 5, H - AWNING); box(ctx, [6, 4, 2], x, AWNING, 3, H - AWNING - 1); box(ctx, [4, 2, 1], x + 2, AWNING, 1, H - AWNING - 1); }
        for (let x = -5; x < w + 5; x++) { // the awning, a little further out than the hut
            const stripe = Math.floor((x + 5) / 6) % 2;
            const deep = 13 + (mod(x + 5, 6) === 2 || mod(x + 5, 6) === 3 ? 2 : mod(x + 5, 6) === 0 ? 0 : 1);
            box(ctx, '#000000', x, AWNING - 2, 1, deep + 3);
            box(ctx, cloth[stripe], x, AWNING - 1, 1, deep);
            box(ctx, cloth[stripe].map((c) => Math.max(0, c - 2)), x, AWNING + 7, 1, deep - 8);
        }
        const long = Math.max(38, sign.length * 6 + 8);
        const left = Math.round((w - long) / 2);
        ctx.lamp(() => roof?.(ctx, w));
        box(ctx, '#000000', left - 1, SIGN - 1, long + 2, 13);
        box(ctx, ground, left, SIGN, long, 11);
        box(ctx, ground.map((c) => Math.min(7, c + 2)), left, SIGN, long, 1);
        ctx.lamp(() => lettering(ctx, sign, left + (long >> 1) + 1, SIGN + 9, ink));
    });
}

const SMALL_HEART = [[1, 2, 5, 2], [0, 8], [0, 8], [1, 6], [2, 4], [3, 2]];
/** `r`: half as wide as it is. */
export const gingerbread = (ctx, x, y, r, colour, rim = '#000000') => {
    if (r < 6) { // too small for the formula
        SMALL_HEART.forEach((cells, dy) => { for (let i = 0; i < cells.length; i += 2) box(ctx, rim, x - 5 + cells[i], y - 4 + dy, cells[i + 1] + 2, 3); });
        SMALL_HEART.forEach((cells, dy) => { for (let i = 0; i < cells.length; i += 2) box(ctx, colour, x - 4 + cells[i], y - 3 + dy, cells[i + 1], 1); });
        return;
    }
    const inside = (dx, dy) => { const [a, b] = [dx / (r * 0.86), -dy / (r * 0.86) + 0.12]; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 <= 0; };
    for (const [c, grow] of [[rim, 1], [colour, 0]]) for (let dy = -r - 2; dy <= r + 2; dy++) for (let dx = -r - 2; dx <= r + 2; dx++) {
        if (inside(dx, dy) || (grow && (inside(dx - 1, dy) || inside(dx + 1, dy) || inside(dx, dy - 1) || inside(dx, dy + 1)))) box(ctx, c, x + dx, y + dy, 1, 1);
    }
};

/** Bottles, hearts, teddies: a row of something that hangs from the roof. */
const row = (ctx, from, to, every, y, draw) => { for (let x = from, i = 0; x <= to; x += every, i++) draw(x, y + (i % 2) * 2, i); };

const HUTS = {
    hearts: hut(84, {
        cloth: [[7, 2, 4], [7, 7, 7]], sign: 'SWEET HEARTS', ground: [5, 0, 1], ink: [7, 7, 5], wall: [6, 4, 2],
        goods: (ctx) => {
            row(ctx, 10, 76, 11, 78, (x, y, i) => { box(ctx, [6, 1, 1], x, y - 10, 1, 6); gingerbread(ctx, x, y, 5, [[5, 2, 0], [6, 3, 1]][i % 2]); box(ctx, '#FFFFFF', x - 3, y - 1, 7, 1); box(ctx, i % 3 ? [7, 2, 4] : [2, 5, 7], x - 2, y + 1, 4, 1); });
            row(ctx, 15, 72, 11, 93, (x, y, i) => { gingerbread(ctx, x, y, 4, [5, 2, 0]); box(ctx, '#FFFFFF', x - 2, y - 1, 5, 1); box(ctx, i % 2 ? [7, 6, 1] : [7, 2, 4], x - 1, y + 1, 2, 1); });
        },
        front: (ctx, w) => row(ctx, 11, w - 9, 16, COUNTER + 14, (x) => gingerbread(ctx, x, COUNTER + 14, 4, [7, 1, 2], [7, 7, 7])),
        roof: (ctx, w) => { // the biggest one says what they all say
            gingerbread(ctx, w >> 1, 24, 17, [5, 2, 0]);
            gingerbread(ctx, w >> 1, 24, 14, [6, 3, 1], '#FFFFFF');
            ctx.lamp(() => { lettering(ctx, 'I MOG', (w >> 1) + 1, 23, '#FFFFFF', { font: '6px monospace' }); lettering(ctx, 'DI', (w >> 1) + 1, 31, '#FFFFFF', { font: '6px monospace' }); });
        }
    }),
    almonds: hut(66, {
        cloth: [[5, 2, 0], [7, 6, 3]], sign: 'ALMONDS', ground: [4, 2, 0], wall: [4, 2, 1],
        goods: (ctx) => {
            row(ctx, 9, 60, 8, 74, (x, y, i) => { box(ctx, i % 2 ? [6, 1, 1] : [1, 3, 6], x - 2, y - 4, 5, 9); box(ctx, '#FFFFFF', x - 2, y - 5, 5, 1); });
            disc(ctx, '#000000', 44, 97, 13, 0.5); // the copper kettle
            disc(ctx, [7, 4, 1], 44, 97, 12, 0.45);
            disc(ctx, [4, 1, 0], 44, 95, 10, 0.3);
            for (let i = 0; i < 16; i++) box(ctx, i % 3 ? [6, 3, 1] : [7, 5, 2], 36 + Math.floor(grainAt(i, 2) * 16), 93 + Math.floor(grainAt(i, 3) * 4), 2, 1);
        },
        roof: (ctx, w) => { // one paper cone, and it is always too small
            for (let i = 0; i < 26; i++) { const half = Math.round(11 - i * 0.4); box(ctx, '#000000', (w >> 1) - half - 1, 17 + i, half * 2 + 3, 1); box(ctx, Math.floor((i + 40) / 4) % 2 ? [7, 7, 7] : [2, 4, 7], (w >> 1) - half, 17 + i, half * 2 + 1, 1); }
            for (const [dx, dy] of [[-7, 14], [0, 13], [7, 14], [-4, 8], [4, 8], [0, 3]]) { disc(ctx, '#000000', (w >> 1) + dx, dy, 5, 0.9); disc(ctx, [6, 3, 1], (w >> 1) + dx, dy, 4, 0.9); box(ctx, [7, 5, 3], (w >> 1) + dx - 2, dy - 2, 2, 1); }
        }
    }),
    wheat: hut(116, {
        cloth: [[1, 3, 7], [7, 7, 7]], sign: 'WHEAT BEER', ground: [1, 2, 6], ink: [7, 7, 7], wall: [6, 4, 2],
        goods: (ctx, w) => {
            for (const y of [80, 92]) { box(ctx, [3, 1, 0], 4, y, w - 8, 2); row(ctx, 10, w - 10, 8, y, (x, _, i) => { if (i % 5 === 4 || Math.abs(x - 58) < 14) return; glass(ctx, x, y, 9, i % 4 !== 2); }); }
            box(ctx, '#000000', 48, 90, 21, 12); // the tap
            box(ctx, [7, 6, 2], 49, 91, 19, 10);
            box(ctx, [7, 7, 5], 49, 91, 19, 2);
            for (const x of [52, 58, 64]) { box(ctx, '#000000', x, 84, 3, 7); box(ctx, '#FFFFFF', x + 1, 84, 1, 4); }
        },
        front: (ctx, w) => { for (let y = COUNTER + 5; y < H - 2; y++) for (let x = 3; x < w - 3; x++) if ((Math.floor((x + (y - COUNTER) * 0.5) / 7) + Math.floor((x - (y - COUNTER) * 0.5 + 70) / 7)) % 2) box(ctx, [2, 4, 7], x, y, 1, 1); else box(ctx, '#FFFFFF', x, y, 1, 1); },
        roof: (ctx, w) => { for (const x of [18, w - 18]) { box(ctx, [6, 5, 2], x, 20, 1, 26); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { box(ctx, [7, 6, 2], x + s * 2 - (s < 0 ? 1 : 0), 14 + i * 4, 2, 3); box(ctx, [5, 4, 1], x + s, 16 + i * 4, 1, 2); } } } // two ears of wheat
    }),
    candy: hut(70, {
        cloth: [[7, 4, 6], [7, 7, 7]], sign: 'CANDY FLOSS', ground: [6, 1, 4], ink: [7, 7, 7], wall: [6, 4, 5], back: [5, 3, 4],
        goods: (ctx) => {
            row(ctx, 10, 62, 13, 80, (x, y, i) => { box(ctx, [6, 5, 3], x, y, 1, 9); disc(ctx, i % 2 ? [7, 5, 6] : [5, 6, 7], x, y - 4, 5, 1); box(ctx, '#FFFFFF', x - 2, y - 7, 2, 1); });
            disc(ctx, [5, 5, 5], 36, 98, 14, 0.35);
            disc(ctx, [7, 5, 6], 36, 97, 10, 0.3);
        },
        roof: (ctx, w) => { // a cloud that somebody has caught
            box(ctx, [6, 5, 3], (w >> 1) - 1, 28, 3, 18);
            const puffs = [[-14, 20, 9], [14, 20, 9], [0, 14, 12], [-8, 27, 9], [9, 27, 9], [0, 24, 12]];
            for (const [dx, y, r] of puffs) disc(ctx, '#000000', (w >> 1) + dx, y, r + 1);
            for (const [dx, y, r] of puffs) disc(ctx, [7, 4, 6], (w >> 1) + dx, y, r);
            for (const [dx, y, r] of puffs) disc(ctx, [7, 6, 7], (w >> 1) + dx - 2, y - 3, r >> 1);
        }
    }),
    lottery: hut(100, {
        cloth: [[6, 5, 0], [6, 0, 1]], sign: 'EVERY TICKET LOSES', ground: [0, 3, 1], ink: [7, 7, 3], wall: [5, 1, 1],
        goods: (ctx, w) => {
            for (const y of [78, 96]) { box(ctx, [3, 1, 0], 3, y + 5, w - 6, 1); row(ctx, 10, w - 10, 13, y, (x, _, i) => teddy(ctx, x, y, [[5, 3, 1], [7, 4, 5], [2, 4, 7], [7, 7, 7], [6, 5, 1]][(i + (y > 80 ? 2 : 0)) % 5])); }
        },
        front: (ctx, w) => lettering(ctx, 'FIRST PRIZE: 1 TICKET', (w >> 1) + 1, COUNTER + 17, [7, 6, 2], { font: '6px monospace', wide: w - 6 }),
        roof: (ctx, w) => { teddy(ctx, w >> 1, 22, [5, 3, 1], 3); }
    }),
    shooting: hut(104, {
        cloth: [[0, 4, 2], [7, 7, 7]], sign: 'THREE SHOTS', ground: [1, 1, 3], wall: [3, 4, 2], back: [2, 3, 4],
        goods: (ctx, w) => { box(ctx, [2, 4, 1], 3, 94, w - 6, 7); for (let x = 3; x < w - 3; x += 3) box(ctx, [3, 5, 2], x, 92 + (x % 2), 2, 3); row(ctx, 12, w - 12, 9, 78, (x, y, i) => { box(ctx, [1, 4, 1], x, y - 8, 1, 6); disc(ctx, i % 2 ? [7, 1, 2] : [7, 6, 1], x, y - 1, 2); }); },
        roof: (ctx, w) => { for (const [r, c] of [[17, '#000000'], [16, '#FFFFFF'], [13, [6, 0, 1]], [9, '#FFFFFF'], [5, [6, 0, 1]], [2, [7, 6, 1]]]) disc(ctx, c, w >> 1, 25, r); }
    }),
    cans: hut(118, {
        cloth: [[7, 4, 0], [7, 7, 7]], sign: 'TIN CAN ALLEY', ground: [5, 1, 0], ink: [7, 7, 4], wall: [4, 3, 3],
        goods: (ctx) => {
            for (const x of [24, 59, 94]) for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) can(ctx, x - r * 4 + i * 8 - 3, 69 + r * 8, (i + r + x) % 4); // flat ones, straightened with a spoon
        },
        front: (ctx, w) => row(ctx, 14, w - 10, 18, COUNTER + 14, (x, _, i) => { disc(ctx, '#000000', x, COUNTER + 14, 6); disc(ctx, [[7, 6, 1], [6, 0, 1], [2, 4, 7]][i % 3], x, COUNTER + 14, 5); box(ctx, '#FFFFFF', x - 3, COUNTER + 12, 2, 2); }),
        roof: (ctx, w) => { // one with a dent in it, two metres high
            const x = (w >> 1) - 13;
            box(ctx, '#000000', x - 1, 3, 28, 41);
            box(ctx, [6, 0, 1], x, 4, 26, 39);
            box(ctx, '#FFFFFF', x, 14, 26, 17);
            box(ctx, [4, 0, 0], x + 20, 4, 6, 39);
            box(ctx, [5, 5, 6], x + 20, 14, 6, 17);
            for (const y of [3, 41]) box(ctx, [6, 6, 7], x, y, 26, 2);
            for (let i = 0; i < 9; i++) box(ctx, '#000000', x - 1, 18 + i, Math.round(4 * Math.sin((i / 8) * Math.PI)) + 1, 1);
            lettering(ctx, '6=1', x + 14, 26, [6, 0, 1], { font: 'bold 8px monospace' });
        }
    }),
    fish: hut(80, {
        cloth: [[2, 5, 7], [7, 7, 7]], sign: 'FISH ON A STICK', ground: [1, 2, 4], wall: [4, 4, 4], back: [2, 1, 1],
        goods: (ctx) => {
            row(ctx, 12, 70, 10, 84, (x, y, i) => { box(ctx, [5, 3, 1], x + 5, y - 12, 1, 28); for (let k = 0; k < 17; k++) { const half = Math.round(Math.sin((k / 16) * Math.PI) * 3); box(ctx, i % 2 ? [7, 6, 3] : [6, 5, 2], x + 5 - half, y - 8 + k, half * 2 + 1, 1); } box(ctx, '#000000', x + 4, y - 5, 1, 1); });
            for (let x = 5; x < 76; x += 3) box(ctx, x % 2 ? [7, 2, 0] : [5, 0, 0], x, 98 + (x % 3), 3, 4); // embers
        },
        roof: (ctx, w) => { // the one that got away, as he tells it
            const [cx, cy] = [w >> 1, 26];
            for (let x = -27; x <= 20; x++) { const half = Math.round(11 * Math.sqrt(Math.max(0, 1 - ((x + 3) / 24) ** 2))); box(ctx, '#000000', cx + x, cy - half - 1, 1, half * 2 + 3); box(ctx, [3, 5, 6], cx + x, cy - half, 1, half * 2 + 1); box(ctx, [6, 7, 7], cx + x, cy + Math.round(half * 0.3), 1, Math.max(0, Math.round(half * 0.7))); if (x % 4 === 0 && x > -14 && x < 12) for (let k = -half + 3; k < half - 3; k += 4) box(ctx, [2, 3, 5], cx + x, cy + k, 2, 2); }
            for (let i = 0; i < 11; i++) { box(ctx, '#000000', cx + 19 + i, cy - i - 1, 1, i * 2 + 3); box(ctx, [2, 4, 6], cx + 19 + i, cy - i, 1, i * 2 + 1); }
            disc(ctx, '#FFFFFF', cx - 18, cy - 3, 3);
            box(ctx, '#000000', cx - 19, cy - 4, 2, 2);
            box(ctx, '#000000', cx - 26, cy + 3, 6, 1);
        }
    }),
    sausages: hut(118, {
        cloth: [[6, 0, 1], [7, 6, 1]], sign: 'HALF A METRE', ground: [5, 0, 0], ink: [7, 7, 5], wall: [5, 2, 1],
        goods: (ctx, w) => {
            row(ctx, 8, w - 14, 9, 76, (x) => { for (let i = 0; i < 9; i++) box(ctx, [6, 2, 1], x + i, 74 + Math.round(Math.sin((i / 8) * Math.PI) * 5), 2, 3); }); // a garland that is never short
            box(ctx, [2, 2, 2], 26, 94, 70, 8);
            for (let x = 28; x < 94; x += 4) box(ctx, x % 8 ? [7, 3, 0] : [6, 1, 0], x, 98, 3, 3);
            row(ctx, 30, 82, 13, 93, (x) => { box(ctx, '#000000', x - 1, 90, 13, 5); box(ctx, [6, 3, 1], x, 91, 11, 3); box(ctx, [7, 5, 2], x + 1, 91, 8, 1); for (const d of [2, 5, 8]) box(ctx, [3, 1, 0], x + d, 92, 1, 2); });
        },
        front: (ctx, w) => lettering(ctx, 'MUSTARD IS A VEGETABLE', (w >> 1) + 1, COUNTER + 17, [7, 7, 4], { font: '6px monospace', wide: w - 6 }),
        roof: (ctx, w) => { // on a fork, and it is longer than the stall
            for (let i = -58; i <= 58; i++) { const y = Math.round(27 - Math.cos((i / 58) * 1.5) * 9); const half = Math.abs(i) > 54 ? 5 - Math.round((Math.abs(i) - 54) * 1) : 7; box(ctx, '#000000', (w >> 1) + i, y - half - 1, 1, half * 2 + 3); box(ctx, [6, 2, 1], (w >> 1) + i, y - half, 1, half * 2 + 1); box(ctx, [7, 5, 3], (w >> 1) + i, y - half + 2, 1, 2); box(ctx, [4, 1, 0], (w >> 1) + i, y + half - 2, 1, 3); if (i % 13 === 0) for (let k = -4; k < 5; k++) box(ctx, [3, 1, 0], (w >> 1) + i + (k >> 1), y + k, 2, 1); }
            for (const dx of [-5, 0, 5]) { box(ctx, '#000000', (w >> 1) + dx - 1, 2, 3, 15); box(ctx, [6, 6, 7], (w >> 1) + dx, 3, 1, 14); }
        }
    }),
    fortune: hut(74, {
        cloth: [[3, 0, 5], [7, 6, 1]], sign: 'MADAME HUBER', ground: [2, 0, 3], ink: [7, 6, 2], wall: [3, 1, 4], back: [3, 0, 4],
        goods: (ctx) => { disc(ctx, [4, 6, 7], 37, 92, 8); disc(ctx, [7, 7, 7], 34, 89, 2); box(ctx, [6, 5, 1], 28, 99, 19, 3); for (let i = 0; i < 9; i++) box(ctx, [7, 6, 2], 8 + i * 7, 74 + (i * 5) % 7, 1, 1); },
        front: (ctx, w) => { lettering(ctx, 'SHE SEES:', (w >> 1) + 1, COUNTER + 13, [7, 7, 5], { font: '6px monospace' }); lettering(ctx, 'YOU ARE THIRSTY', (w >> 1) + 1, COUNTER + 21, [7, 6, 2], { font: '6px monospace' }); },
        roof: (ctx, w) => { disc(ctx, '#000000', w >> 1, 26, 15); disc(ctx, [7, 6, 2], w >> 1, 26, 14); disc(ctx, [3, 0, 5], (w >> 1) + 6, 22, 12); for (const [x, y] of [[-20, 16], [22, 30], [-24, 34]]) { box(ctx, [7, 7, 5], (w >> 1) + x - 2, y, 5, 1); box(ctx, [7, 7, 5], (w >> 1) + x, y - 2, 1, 5); } }
    })
};

function glass(ctx, x, y, h, full = true) {
    for (let i = 0; i < h; i++) { const half = Math.round(1 + Math.max(0, 1 - i / (h * 0.55)) * 1.4); box(ctx, i < 2 && full ? '#FFFFFF' : full ? [7, 5, 0] : [4, 5, 6], x - half, y - h + i, half * 2 + 1, 1); }
}
function teddy(ctx, x, y, colour, k = 1) {
    for (const s of [-1, 1]) disc(ctx, colour, x + s * 3 * k, y - 5 * k, k);
    if (k > 1) { disc(ctx, '#000000', x, y + 3 * k, 4 * k + 1); disc(ctx, '#000000', x, y - 2 * k, 4 * k); for (const s of [-1, 1]) { disc(ctx, '#000000', x + s * 3 * k, y - 5 * k, k + 2); disc(ctx, colour, x + s * 3 * k, y - 5 * k, k + 1); } }
    disc(ctx, colour, x, y - 2 * k, k > 1 ? 4 * k - 1 : 3);
    disc(ctx, colour, x, y + 3 * k, k > 1 ? 4 * k : 3);
    disc(ctx, [7, 6, 4], x, y - k, k);
    for (const s of [-1, 1]) box(ctx, '#000000', x + s * 2 * k - (s < 0 ? 0 : k - 1), y - 3 * k, k, k);
    box(ctx, '#000000', x - (k >> 1), y - k, k, k);
}
function can(ctx, x, y, n) {
    box(ctx, '#000000', x - 1, y - 1, 9, 9);
    box(ctx, [[6, 0, 1], [1, 4, 1], [2, 4, 7], [7, 6, 1]][n], x, y, 7, 7);
    box(ctx, '#FFFFFF', x, y + 2, 7, 2);
    box(ctx, [6, 6, 7], x, y, 7, 1);
}

// --- What moves on it -------------------------------------------------------------------------------------------

/** Steam or smoke from (x, y), as many puffs as wanted. */
export function drawSmoke(ctx, x, y, time, { puffs = 5, high = 34, colour = [6, 6, 6], drift = 6 } = {}) {
    for (let i = 0; i < puffs; i++) {
        const age = mod(Math.floor(time * 10) / 10 * 0.35 + i / puffs, 1);
        const r = 2 + age * 5;
        const [cx, cy] = [Math.round(x + Math.sin(age * 7 + i) * 2 + age * drift), Math.round(y - age * high)];
        for (let dy = -Math.round(r); dy <= r; dy++) for (let dx = -Math.round(r); dx <= r; dx++) if (dx * dx + dy * dy <= r * r && dithered(cx + dx, cy + dy, 0.55 - age * 0.5)) box(ctx, colour, cx + dx, cy + dy, 1, 1);
    }
}

/** The glass on the roof of the wheat beer stand: as tall as the innkeeper, and by night it is a lamp. */
function drawGiantGlass(ctx, x, top, time) {
    for (let i = 0; i < 38; i++) {
        const half = Math.round(7 + Math.max(0, 1 - i / 20) * 5 + (i > 32 ? (i - 32) * 0.8 : 0));
        box(ctx, '#000000', x - half - 1, top + 6 + i, half * 2 + 3, 1);
        box(ctx, i < 14 ? [7, 6, 1] : i < 27 ? [7, 5, 0] : [6, 4, 0], x - half, top + 6 + i, half * 2 + 1, 1);
        box(ctx, [7, 7, 4], x - half + 2, top + 6 + i, 2, 1);
    }
    for (let i = 0; i < 9; i++) { // it never stops
        const age = mod(time * 0.6 + i * 0.37, 1);
        box(ctx, [7, 7, 5], x - 5 + ((i * 7) % 11), Math.round(top + 42 - age * 32), 1, 1);
    }
    for (const [dx, dy, r] of [[-7, 3, 5], [0, 0, 6], [7, 3, 5]]) disc(ctx, '#000000', x + dx, top + dy + 2, r + 1);
    for (const [dx, dy, r] of [[-7, 3, 5], [0, 0, 6], [7, 3, 5]]) disc(ctx, '#FFFFFF', x + dx, top + dy + 2, r);
    const runs = mod(time * 0.24, 1); // and now and then a little runs down
    box(ctx, '#FFFFFF', x + 9, Math.round(top + 8 + runs * 22), 3, 6);
}

/**
 * The stalls: how wide, who sells there and where, and what else goes on. `extra(ctx, x, top, o)`: `x` is the left
 * edge, `top` the first row of the plate; o: { time, lamps, light }.
 */
const KEEPERS = {
    hearts: { who: GUESTS[12], at: 42 }, almonds: { who: GUESTS[2], at: 20 }, wheat: { who: COOK, at: 84 }, candy: { who: GUESTS[5], at: 54 },
    lottery: { who: GUESTS[6], at: 50 }, shooting: { who: GUESTS[9], at: 84 }, cans: { who: GUESTS[10], at: 42 }, fish: { who: GUESTS[13], at: 64 },
    sausages: { who: COOK, at: 58 }, fortune: { who: GUESTS[7], at: 58 }
};
const EXTRAS = {
    almonds: (ctx, x, top, { time }) => drawSmoke(ctx, x + 44, top + 91, time, { high: 15, drift: 2 }), // all smoke stays under the roof: above it there is something to read
    wheat: (ctx, x, top, { time }) => drawGiantGlass(ctx, x + 58, top - 2, time),
    lottery: (ctx, x, top, { time }) => { // Gustl's cousin has found the bucket with the tickets
        const chews = flip(time, 5);
        const [gx, gy] = [x + 104, GROUND];
        box(ctx, '#000000', gx - 4, gy - 16, 22, 11);
        box(ctx, [7, 7, 6], gx - 3, gy - 15, 20, 9);
        for (const d of [-2, 2, 11, 15]) { box(ctx, '#000000', gx + d - 1, gy - 7, 4, 7); box(ctx, [6, 6, 5], gx + d, gy - 7, 2, 6); }
        box(ctx, '#000000', gx + 14, gy - 25 + chews, 12, 11);
        box(ctx, [7, 7, 6], gx + 15, gy - 24 + chews, 10, 9);
        for (const d of [15, 19]) box(ctx, [4, 3, 1], gx + d, gy - 28 + chews, 1, 4);
        box(ctx, '#000000', gx + 20, gy - 22 + chews, 2, 2);
        box(ctx, [7, 3, 5], gx + 24, gy - 18 + chews, 5, 2);
        box(ctx, '#000000', gx + 27, gy - 8, 11, 8);
        box(ctx, [2, 4, 6], gx + 28, gy - 7, 9, 6);
        for (let i = 0; i < 3; i++) box(ctx, i % 2 ? [7, 6, 1] : '#FFFFFF', gx + 28 + i * 3, gy - 9 - (i % 2), 2, 2);
    },
    shooting: (ctx, x, top, { time }) => { // ducks, in single file, and one of them has seen it all
        for (let i = 0; i < 6; i++) {
            const at = mod(time * 11 + i * 17, 100);
            if (at < 6 || at > 92) continue;
            const [dx, dy] = [Math.round(x + 6 + at), top + 90 - flip(time + i * 0.3, 3)];
            const hit = Math.floor(time * 0.4) % 6 === i && mod(time, 2.5) < 1.6;
            if (hit) { box(ctx, [7, 6, 1], dx - 3, dy + 1, 7, 2); continue; }
            box(ctx, [7, 6, 1], dx - 3, dy - 1, 7, 4);
            box(ctx, [7, 6, 1], dx + 1, dy - 5, 4, 4);
            box(ctx, [7, 3, 0], dx + 5, dy - 3, 2, 1);
            box(ctx, '#000000', dx + 3, dy - 4, 1, 1);
        }
    },
    fish: (ctx, x, top, { time }) => drawSmoke(ctx, x + 36, top + 94, time, { puffs: 6, high: 18, drift: 10 }),
    sausages: (ctx, x, top, { time }) => { drawSmoke(ctx, x + 34, top + 88, time, { puffs: 5, high: 14, drift: 8 }); drawSmoke(ctx, x + 80, top + 88, time + 1.3, { puffs: 5, high: 14, drift: 8 }); },
    fortune: (ctx, x, top, { time }) => { const c = [[4, 6, 7], [6, 4, 7], [7, 6, 4]][Math.floor(time * 2) % 3]; disc(ctx, c, x + 37, top + 92, 5); disc(ctx, '#FFFFFF', x + 34, top + 89, 1); }
};
export const WIDTHS = { hearts: 84, almonds: 66, wheat: 116, candy: 70, lottery: 100, shooting: 104, cans: 118, fish: 80, sausages: 118, fortune: 74 };

/** `x`: where its left post is. `shut`: nobody there just now, and a note on the counter. */
export function drawStall(ctx, id, x, o) {
    const top = GROUND - H;
    const { light, time, lamps, shut = false } = o;
    ctx.drawImage(HUTS[id](light), x - 6, top);
    const { who, at } = KEEPERS[id];
    if (!shut) drawFolk(ctx, who, idlePose(3, time), x + at, GROUND - 8, { flip: at > WIDTHS[id] / 2, shown: 29 });
    EXTRAS[id]?.(ctx, x, top, o);
    const n = Math.floor((WIDTHS[id] + 6) / 7);
    for (let i = 0; i < n; i++) bulb(ctx, x - 3 + i * 7, top + AWNING - 4, i, time, lamps);
    if (!shut) return;
    const [nx, ny] = [x + (WIDTHS[id] >> 1), top + COUNTER - 15];
    box(ctx, '#000000', nx - 33, ny - 1, 67, 13);
    box(ctx, [7, 7, 5], nx - 32, ny, 65, 11);
    lettering(ctx, 'BACK IN 5 MINUTES', nx + 1, ny + 8, '#000000', { font: '6px monospace', wide: 63 });
}

// --- What stands between them --------------------------------------------------------------------------------------

const lampPost = plate(12, 96, (ctx) => { box(ctx, '#000000', 4, 4, 5, 92); box(ctx, [5, 3, 1], 5, 5, 3, 90); box(ctx, [3, 2, 0], 7, 5, 1, 90); });
/** A pole, and the string of lamps to the next one. */
export function drawLamps(ctx, x, every, { light, time, lamps }) {
    ctx.drawImage(lampPost(light), x - 6, GROUND - 94);
    const sag = Math.min(17, 5 + every / 16);
    const hang = (s) => Math.round(GROUND - 90 + Math.sin(s * Math.PI) * sag);
    for (let dx = 0; dx < every; dx += 4) box(ctx, [1, 1, 1], x + dx, hang(dx / every), 4, 1);
    const count = Math.round(every / 11.6);
    for (let i = 1; i < count; i++) {
        const [lx, ly] = [Math.round(x + (every * i) / count), hang(i / count)];
        const c = [[7, 1, 1], [7, 6, 1], [2, 6, 2], [3, 5, 7], [7, 4, 1]][i % 5];
        const on = lamps && (i + Math.floor(time * 2)) % 4 !== 0;
        box(ctx, '#000000', lx - 1, ly + 1, 5, 6);
        box(ctx, on ? c : c.map((v) => Math.round(v * 0.55)), lx, ly + 2, 3, 4);
        if (on) box(ctx, [7, 7, 6], lx + 1, ly + 3, 1, 1);
    }
}

const keg = plate(26, 34, (ctx) => { // one stands at it, and it is always wet
    box(ctx, '#000000', 3, 8, 20, 26);
    box(ctx, [5, 3, 1], 4, 9, 18, 24);
    for (const x of [8, 13, 18]) box(ctx, [3, 1, 0], x, 9, 1, 24);
    for (const y of [12, 27]) box(ctx, [4, 4, 5], 4, y, 18, 2);
    box(ctx, '#000000', 0, 5, 26, 5);
    box(ctx, [6, 4, 2], 1, 6, 24, 3);
});
/** Three at a barrel, and the runner is the best thing that has happened all evening. */
export function drawTable(ctx, x, { light, time, mood, n = 0, folk }) {
    folk(() => {
        drawFolk(ctx, GUESTS[(n * 3 + 1) % GUESTS.length], idlePose(n, time, mood), x - 20, GROUND + 2);
        drawFolk(ctx, GUESTS[(n * 3 + 5) % GUESTS.length], idlePose(n + 2, time + 0.4, mood), x + 20, GROUND + 2, { flip: true });
    });
    ctx.drawImage(keg(light), x - 13, GROUND - 31);
    for (const dx of [-7, 6]) { box(ctx, '#000000', x + dx - 2, GROUND - 34, 6, 8); box(ctx, [7, 6, 1], x + dx - 1, GROUND - 32, 4, 5); box(ctx, '#FFFFFF', x + dx - 1, GROUND - 34, 4, 2); }
}

const signs = new Map();
/** A board on a pole that says something; `arrow`: 1 to the right, -1 to the left. */
export function drawPost(ctx, x, text, { light, arrow = 1 }) {
    const w = text.length * 4 + 14;
    if (!signs.has(text)) signs.set(text, plate(w + 4, 48, (c) => {
        box(c, '#000000', (w >> 1), 0, 5, 48); box(c, [5, 3, 1], (w >> 1) + 1, 1, 3, 47);
        box(c, '#000000', 2, 5, w, 13); box(c, [7, 6, 4], 3, 6, w - 2, 11); grain(c, 3, 7, w - 2, 9, [[7, 7, 5], [6, 5, 3]], 3);
        for (let i = 0; i < 5; i++) { const px = arrow > 0 ? w - 7 + i : 6 - i; box(c, [6, 0, 1], px, 7 + i, 1, 9 - i * 2); }
        lettering(c, text, (w >> 1) + (arrow > 0 ? -1 : 5), 14, '#000000', { font: '6px monospace' });
    }));
    ctx.drawImage(signs.get(text)(light), x - (w >> 1), GROUND - 46);
}

const birch = plate(40, 96, (ctx) => {
    box(ctx, '#000000', 17, 30, 6, 66); box(ctx, '#FFFFFF', 18, 30, 4, 66); box(ctx, [5, 5, 5], 21, 30, 1, 66);
    for (let y = 34; y < 94; y += 8) box(ctx, '#000000', 18 + (y % 3), y, 2, 1);
    const at = (i) => { const [a, r] = [grainAt(i, 5) * Math.PI * 2, Math.sqrt(grainAt(i, 6))]; return [Math.round(20 + Math.cos(a) * r * 15), Math.round(28 + Math.sin(a) * r * 25)]; };
    for (let i = 0; i < 90; i++) { const [x, y] = at(i); box(ctx, '#000000', x - 3, y - 2, 6, 5); }
    for (let i = 0; i < 90; i++) { const [x, y] = at(i); box(ctx, [[1, 4, 1], [2, 6, 1], [2, 5, 0]][i % 3], x - 2, y - 1, 4, 3); }
});
export const drawBirch = (ctx, x, { light }) => ctx.drawImage(birch(light), x - 20, GROUND - 95);

const fence = plate(96, 24, (ctx) => { for (let x = 2; x < 96; x += 12) { box(ctx, '#000000', x - 1, 1, 5, 23); box(ctx, [6, 5, 3], x, 2, 3, 22); } for (const y of [6, 15]) { box(ctx, '#000000', 0, y - 1, 96, 4); box(ctx, [6, 5, 3], 0, y, 96, 2); } });
export const drawFence = (ctx, x, { light }) => ctx.drawImage(fence(light), x, GROUND - 22);

const dung = plate(92, 40, (ctx) => { // the pride of the farm, combed every Saturday
    for (let x = 0; x < 92; x++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - ((x - 46) / 46) ** 2)) * 33 + Math.sin(x * 0.7) * 1.5); box(ctx, '#000000', x, 39 - h, 1, h + 1); box(ctx, [4, 2, 0], x, 40 - h, 1, h); }
    for (let i = 0; i < 160; i++) { const x = 4 + Math.floor(grainAt(i, 3) * 82); const h = Math.sqrt(Math.max(0, 1 - ((x - 46) / 46) ** 2)) * 31; const y = Math.round(39 - grainAt(i, 4) * h); box(ctx, i % 3 ? [6, 5, 1] : [3, 1, 0], x, y, 4, 1); }
});
export function drawDung(ctx, x, { light, time }) {
    ctx.drawImage(dung(light), x, GROUND - 38);
    line(ctx, '#000000', x + 66, GROUND - 58, x + 58, GROUND - 26, 3); line(ctx, litStyle(rgb([6, 4, 2]), light), x + 67, GROUND - 58, x + 59, GROUND - 26, 1);
    drawSmoke(ctx, x + 40, GROUND - 38, time * 0.7, { puffs: 4, high: 22, colour: [4, 5, 2], drift: 3 });
}

const van = plate(118, 66, (ctx) => { // where they sleep who work here
    box(ctx, '#000000', 0, 6, 112, 48); box(ctx, [6, 6, 5], 1, 7, 110, 46); box(ctx, [6, 1, 1], 1, 36, 110, 5); box(ctx, [7, 7, 7], 1, 7, 110, 3); box(ctx, [4, 4, 4], 1, 50, 110, 3);
    for (const x of [14, 72]) { box(ctx, '#000000', x, 15, 24, 17); ctx.lamp(() => box(ctx, x === 14 ? [7, 6, 2] : [2, 2, 4], x + 1, 16, 22, 15)); box(ctx, [7, 7, 7], x + 1, 16, 7, 15); box(ctx, [7, 7, 7], x + 16, 16, 7, 15); }
    box(ctx, '#000000', 46, 14, 18, 40); box(ctx, [2, 4, 6], 47, 15, 16, 38); box(ctx, [7, 6, 1], 60, 34, 2, 2);
    for (const x of [26, 86]) { disc(ctx, '#000000', x, 56, 8); disc(ctx, [4, 4, 4], x, 56, 4); }
    box(ctx, '#000000', 100, 0, 5, 7); box(ctx, '#000000', 111, 50, 7, 3);
});
/** A caravan and its washing: a pair of leather trousers, a tablecloth, long johns, a costume of a ghost. */
export function drawVan(ctx, x, { light, time }) {
    ctx.drawImage(van(light), x, GROUND - 65);
    const c = (colour) => litStyle(rgb(colour), light);
    for (let i = 0; i <= 84; i++) box(ctx, c([5, 5, 5]), x + 112 + i, Math.round(GROUND - 56 + Math.sin((i / 84) * Math.PI) * 7), 1, 1);
    box(ctx, '#000000', x + 195, GROUND - 60, 3, 60);
    [[4, 13, 15, [5, 3, 1]], [22, 18, 17, [7, 7, 7]], [45, 11, 22, [7, 4, 4]], [60, 16, 20, [6, 6, 7]]].forEach(([dx, w, h, colour], i) => {
        const y = Math.round(GROUND - 55 + Math.sin(((dx + w / 2) / 84) * Math.PI) * 7);
        for (let k = 0; k < h; k++) {
            const wind = Math.round(Math.sin(Math.floor(time * 8) / 8 * 2.4 + k * 0.25 + i) * (k / h) * 2.4);
            box(ctx, '#000000', x + 112 + dx + wind - 1, y + k, w + 2, 1);
            box(ctx, i === 1 && (k >> 2) % 2 ? c([6, 1, 1]) : c(colour), x + 112 + dx + wind, y + k, w, 1);
            if ((i === 0 || i === 2) && k > h * 0.4) box(ctx, '#000000', x + 112 + dx + wind + (w >> 1), y + k, 1, 1);
            if (i === 3 && k === 6) for (const d of [4, 10]) box(ctx, '#000000', x + 112 + dx + wind + d, y + k, 2, 3);
        }
    });
}
