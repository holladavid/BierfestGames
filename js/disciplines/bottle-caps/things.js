import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { snoreBubble } from '../../shared/trickArt.js';
import { EDGE, disc, project } from './perspective.js';

// What lies, stands, snores and walks on the table, and the caps between all of that. Every drawing
// stands on the point of the table that project() gives.

const PHASES = 12;
export const drawn = (seconds) => Math.floor(seconds * PHASES + 1e-6) / PHASES;
const flip = (time, rate) => Math.floor(time * rate) % 2;

function stamp(ctx, rows, x, y, colours, turned = false) {
    rows.forEach((row, dy) => [...row].forEach((dot, dx) => {
        if (colours[dot]) box(ctx, colours[dot], x + (turned ? row.length - 1 - dx : dx), y + dy, 1, 1);
    }));
}

// --- Caps ------------------------------------------------------------------------------------------

/** The two colours of a player's caps. */
export const coloursOf = ({ sponsor }) => [sponsor?.flag?.primary_color ?? '#CC2200', sponsor?.ui_accent ?? '#FFDB00'];

/** (x, y) is its middle, `size` 0.5 to 1.4 of what it is at the front edge; `turn`: how far it has spun. */
export function drawCap(ctx, x, y, size, [body, mark], turn = 0) {
    const half = Math.max(4, Math.round(size * 7));
    const high = Math.max(2, Math.round(size * 3));
    const [px, py] = [Math.round(x), Math.round(y)];
    const oval = (rx, ry, paint) => {
        for (let dy = -ry; dy <= ry; dy++) paint(dy, Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.7)) ** 2)));
    };
    oval(half + 1, high + 1, (dy, wide) => box(ctx, '#000000', px - wide, py + dy, wide * 2 + 1, 1));
    oval(half, high, (dy, wide) => { // the crimped rim: every other pixel shines
        box(ctx, [6, 6, 7], px - wide, py + dy, wide * 2 + 1, 1);
        if (dy === high) for (let dx = -wide; dx <= wide; dx += 2) box(ctx, [3, 3, 4], px + dx, py + dy, 1, 1);
    });
    oval(half - 1, high - 1, (dy, wide) => box(ctx, body, px - wide, py + dy, wide * 2 + 1, 1));
    const spot = half > 4 ? Math.round(Math.sin(turn) * (half - 4)) : 0; // what is printed on it goes round
    const wide = half > 5 ? 5 : 3;
    box(ctx, mark, px + spot - (wide >> 1), py - (high > 2 ? 1 : 0), wide, high > 2 ? 3 : 1);
    box(ctx, '#FFFFFF', px - half + 2, py - high + 1, 2, 1);
}

/** One of those on the table. */
export function drawLying(ctx, cap, colours, time) {
    const { x, y, size } = project(cap.x, cap.z);
    const speed = Math.hypot(cap.vx, cap.vz);
    const shivers = cap.bitten ? flip(time, 24) * 2 - 1 : 0;
    if (speed > 0.5) for (let i = 1; i < 4; i++) { // it has been here a moment ago
        const back = project(cap.x - cap.vx * i * 0.03, cap.z - cap.vz * i * 0.03);
        box(ctx, [7, 6, 3], Math.round(back.x) - 4 + i, Math.round(back.y), 9 - i * 2, 1);
    }
    drawCap(ctx, x + shivers, y, size, colours, cap.z * 16);
}

/** One that has gone over the edge: in front of the table, on its way down. `age` s since. */
export function drawFalling(ctx, { leaves, gone }, colours, age) {
    const at = project(Math.max(-0.56, Math.min(0.56, leaves.x)), Math.min(1.5, leaves.z));
    const far = gone === 'mug' ? 0.25 : 0.55;
    if (age > far) return;
    const x = at.x + leaves.vx * 200 * age;
    const y = at.y - (gone === 'mug' ? 34 : 60) * age + 300 * age * age;
    if (gone === 'mug' && y > EDGE + 6) return;
    drawCap(ctx, x, y, 1 + age * 0.9, colours, age * 30);
}

// --- Things ----------------------------------------------------------------------------------------

const RADISH = [
    '..kk.kkk.kk....', '.kgGkgGgkgGk...', '..kggkGgkggk...', '..kkggGGgkkk...', '....kkGGkk.....', '...kkWWWWkk....', '..kWWWWWWsWk...', '..kkkkkkkkkk...',
    '.kWWWWWWWWsWk..', '.kkkkkkkkkkkk..', '..kWWWWWWWsk...', '..kkkkkkkkkk...', '...kWWWWWsk....', '....kkkkkk.....'
];
const RADISH_COLOURS = { k: '#000000', W: '#FFFFFF', s: rgb([5, 5, 5]), g: rgb([1, 5, 1]), G: rgb([3, 6, 1]) };
const TEETH_OPEN = [
    '..kkkkkkkkkkk..', '.kppppppppppPk.', 'kppppppppppppPk', 'kpWkWkWkWkWkWpk', 'kkWkWkWkWkWkWkk', 'krrrrrrrrrrrrrk', '.krrrrrrrrrrrk.', '.krrrrrrrrrrrk.', '.krrrrrrrrrrrk.', 'krrrrrrrrrrrrrk', 'kkWkWkWkWkWkWkk', 'kpWkWkWkWkWkWpk',
    'kppppppppppppPk', '.kPPPPPPPPPPPk.', '..kkkkkkkkkkk..'
];
const TEETH_SHUT = [
    '..kkkkkkkkkkk..', '.kppppppppppPk.', 'kppppppppppppPk', 'kpWkWkWkWkWkWpk', 'kpWkWkWkWkWkWpk', 'kkkkkkkkkkkkkkk', 'kpWkWkWkWkWkWpk', 'kppppppppppppPk', '.kPPPPPPPPPPPk.', '..kkkkkkkkkkk..'
];
const TEETH_COLOURS = { k: '#000000', p: rgb([7, 3, 4]), P: rgb([5, 1, 2]), W: '#FFFFFF', r: rgb([2, 0, 0]) };

function puddle(ctx, thing, time) {
    const { x, z, r } = thing;
    const long = thing.long;
    const flat = (radius, colour) => disc(x, z, radius, (y, from, wide) => {
        const middle = project(x, z).y;
        const dy = Math.round((y - middle) * long);
        box(ctx, colour, from + ((y * 7) % 3), Math.round(middle) + dy, wide - ((y * 5) % 4), 1);
    });
    flat(r + 0.012, [4, 2, 0]);
    flat(r, [7, 5, 0]);
    flat(r * 0.72, [7, 6, 1]);
    const at = project(x, z);
    const [px, py] = [Math.round(at.x), Math.round(at.y)];
    box(ctx, '#FFFFFF', px - 9 + flip(time, 1.5), py - 2, 6, 1);
    box(ctx, '#FFFFFF', px + 3, py + 1, 3, 1);
    for (const [dx, dy] of [[-12, 0], [10, -2], [6, 3]]) box(ctx, [7, 7, 5], px + dx, py + dy, 2, 1);
}

/** Grandpa has gone to sleep at the side of the table, and one arm has not. */
function arm(ctx, thing, time) {
    const hand = project(thing.to, thing.z);
    const y = Math.round(hand.y);
    const edge = Math.round(project(thing.x, thing.z).x);
    const [from, to] = [Math.round(hand.x) + 3, edge + 9];
    const twitch = time - thing.hitAt < 0.5 ? flip(time, 12) : 0;
    const breath = flip(time, 0.6);
    box(ctx, '#000000', from + 3, y - 9 - twitch, to - from, 12);
    box(ctx, [3, 4, 5], from + 4, y - 8 - twitch, to - from, 10);
    box(ctx, [5, 6, 7], from + 4, y - 8 - twitch, to - from, 2);
    box(ctx, '#FFFFFF', from + 4, y - 8 - twitch, 3, 10);
    box(ctx, '#000000', from - 6, y - 7 - twitch, 10, 9); // the hand
    box(ctx, [7, 5, 3], from - 5, y - 6 - twitch, 9, 7);
    for (const dy of [-4, -2, 0]) box(ctx, [6, 4, 2], from - 5, y + dy - twitch, 5, 1);
    // a head on the table, a hat on the head
    const [hx, hy] = [edge + 2, y - 15 - breath];
    box(ctx, '#000000', hx - 1, hy - 1, 21, 15);
    box(ctx, [7, 5, 3], hx, hy, 19, 13);
    box(ctx, [7, 3, 2], hx + 3, hy + 7, 4, 3);
    box(ctx, '#000000', hx + 4, hy + 4, 4, 1);
    box(ctx, [6, 6, 6], hx - 1, hy + 9, 12, 4); // the moustache does most of the snoring
    box(ctx, [5, 5, 5], hx + 14, hy - 1, 6, 14);
    box(ctx, '#000000', hx + 2, hy - 8, 22, 9);
    box(ctx, [1, 3, 1], hx + 3, hy - 7, 20, 7);
    box(ctx, [3, 5, 1], hx + 3, hy - 3, 20, 2);
    box(ctx, '#FFFFFF', hx + 20, hy - 13, 2, 7);
    snoreBubble(ctx, hx - 4, hy + 5, 2 + Math.round((Math.sin(drawn(time) * 3) + 1) * 2));
}

/** The rest of him sits beside the table: behind it, so that it is drawn before. */
export function drawGrandpa(ctx, thing) {
    const { x, y } = project(thing.x, thing.z);
    const [left, top] = [Math.round(x) + 6, Math.round(y) - 6];
    box(ctx, '#000000', left - 1, top - 1, 24, 40); // his back
    box(ctx, [3, 4, 5], left, top, 22, 38);
    box(ctx, [2, 3, 4], left + 15, top, 7, 38);
    box(ctx, [4, 2, 0], left + 5, top, 3, 38); // braces
    box(ctx, '#000000', left - 6, top + 38, 30, 11); // Lederhosen on a stool
    box(ctx, [3, 1, 0], left - 5, top + 39, 28, 9);
    box(ctx, '#000000', left - 6, top + 48, 10, 17);
    box(ctx, [6, 6, 5], left - 5, top + 49, 8, 11);
    box(ctx, [2, 1, 0], left - 8, top + 60, 11, 4);
    box(ctx, '#000000', left + 2, top + 49, 22, 5);
    box(ctx, [6, 4, 1], left + 3, top + 50, 20, 3);
    for (const dx of [5, 18]) { box(ctx, '#000000', left + dx - 1, top + 53, 5, 12); box(ctx, [4, 2, 0], left + dx, top + 53, 3, 11); }
}

/** `age`: s since it was put there, and it comes from above. */
export function drawThing(ctx, thing, time) {
    const age = drawn(time - thing.since);
    const { x, y, size } = project(thing.x, thing.z);
    const falls = Math.max(0, 1 - age / 0.25);
    const hop = age > 0.25 && age < 0.45 ? 3 : 0;
    const drop = Math.round(falls * falls * 70) + hop;
    const [px, py] = [Math.round(x), Math.round(y) - drop];
    const hit = time - thing.hitAt < 0.25 ? flip(time, 24) * 2 - 1 : 0;
    if (thing.id === 'puddle') {
        if (age > 0.2) puddle(ctx, thing, time);
        return;
    }
    if (thing.id === 'arm') { arm(ctx, thing, time); return; }
    if (drop < 20) disc(thing.x, thing.z, thing.r, (row, from, wide) => box(ctx, [3, 1, 0], from + 2, row, wide, 1)); // its shadow
    if (thing.id === 'radish') stamp(ctx, RADISH, px - 7 + hit, py - 12, RADISH_COLOURS);
    else if (thing.id === 'teeth') {
        const rows = thing.solid || age < 0.4 ? TEETH_SHUT : TEETH_OPEN;
        stamp(ctx, rows, px - 7, py - rows.length + 3 + hit, TEETH_COLOURS);
    } else if (thing.id === 'hen') {
        const flies = time - thing.hitAt;
        const up = flies < thing.up ? Math.round(Math.sin((flies / thing.up) * Math.PI) * 22) : 0;
        const kind = up ? (flip(time, 12) ? 'flutters' : 'stands') : thing.walks || flip(time, 3) ? 'stands' : 'pecks';
        drawTheHen(ctx, px, py + 1, { kind, left: thing.walks < 0, step: thing.walks ? flip(time, 6) : 0, up });
        if (up) for (let i = 0; i < 4; i++) box(ctx, [7, 7, 6], px - 9 + i * 6, Math.round(py - 14 + ((flies * 30 + i * 7) % 18)), 2, 1);
    }
    return size;
}
