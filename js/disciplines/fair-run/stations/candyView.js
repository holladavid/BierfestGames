import { box, grainAt } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { getLook } from '../../../shared/athlete/looks.js';
import { BITES, FULL, GOLDEN, NEAR } from './Candy.js';
import { FEET, PANEL, ball, boards, drawPanel, inside, shelf, valance } from './panel.js';
import { LENS, MOUTH, drawFace } from './wheatView.js';

// The candy floss stall from the inside: whoever holds the stick, and beside them the drum, or what has become of it.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const PINK = [[7, 4, 6], [7, 6, 7], [6, 3, 5]]; // floss, where the light falls on it, and where it does not
const STICK = [6, 5, 3];

const stall = inside((ctx) => {
    boards(ctx, [[5, 2, 4], [7, 4, 6]]);
    for (const y of [42, 74]) shelf(ctx, y, 21, (c, x, base, n) => { // clouds in bags, and jars with sugar of every colour
        if (n % 3 === 1) {
            box(c, '#000000', x - 6, base - 15, 12, 15);
            box(c, [5, 7, 7], x - 5, base - 14, 10, 14);
            box(c, [[7, 2, 4], [2, 5, 7], [7, 6, 2]][n % 2 + (y > 50 ? 1 : 0)], x - 5, base - 9, 10, 9);
            box(c, [4, 2, 1], x - 6, base - 17, 12, 3);
            return;
        }
        box(c, STICK, x, base - 10, 1, 10);
        const [floss, rim] = n % 3 ? [[5, 7, 6], [2, 4, 4]] : [[7, 5, 6], [5, 1, 3]];
        for (const [dx, dy, r] of [[-3, -12, 4], [3, -12, 4], [0, -16, 5]]) ball(c, floss, x + dx, base + dy, r, rim);
        for (const [dx, dy, r] of [[-3, -12, 3], [3, -12, 3], [0, -16, 4]]) ball(c, floss, x + dx, base + dy, r, floss);
        box(c, '#FFFFFF', x - 2, base - 19, 3, 2);
    });
    valance(ctx, [[7, 2, 4], [7, 7, 7]]);
    box(ctx, '#000000', 0, PANEL.h - 17, PANEL.w, 17);
    box(ctx, [6, 4, 2], 0, PANEL.h - 16, PANEL.w, 4);
    for (let y = PANEL.h - 11; y < PANEL.h; y++) for (let x = 0; x < PANEL.w; x++) box(ctx, Math.hypot(x % 12 - 6, (y - PANEL.h + 6)) < 3.4 ? [7, 2, 4] : '#FFFFFF', x, y, 1, 1);
});

/** Where the puffs of a cloud are, the first ones in the middle: [x, y, r] of a cloud that is one wide. */
const PUFFS = [[0, 0, 0.52], [-0.45, 0.15, 0.42], [0.42, 0.2, 0.42], [-0.2, -0.42, 0.44], [0.3, -0.35, 0.42], [0.05, 0.42, 0.42], [-0.6, -0.2, 0.32], [0.62, -0.12, 0.32]];
/** A cloud of floss round (x, y), `r` px to each side; `bites`: how often somebody has had some of it, from the left. */
function drawCloud(ctx, x, y, r, { bites = 0, time = 0 } = {}) {
    if (r < 2) return;
    const puffs = PUFFS.map(([dx, dy, s], i) => [Math.round(x + dx * r), Math.round(y + dy * r + Math.sin(time * 2 + i) * 0.6), Math.max(2, Math.round(s * r))]);
    const gone = x - r * 1.05 + (bites / BITES) * r * 2.1; // everything to the left of that
    ctx.save();
    ctx.beginPath();
    if (!bites) ctx.rect(x - r * 2, y - r * 2, r * 4, r * 4);
    else for (let dy = -Math.ceil(r * 1.3); dy <= r * 1.3; dy++) { // with marks of teeth
        const edge = Math.round(gone + Math.abs(Math.sin((dy + bites * 3) * 0.55)) * 4);
        ctx.rect(edge, y + dy, Math.max(0, Math.ceil(x + r * 1.4) - edge), 1);
    }
    ctx.clip();
    for (const [px, py, s] of puffs) ball(ctx, PINK[0], px, py, s, '#000000');
    for (const [px, py, s] of puffs) ball(ctx, PINK[0], px, py, s, PINK[0]);
    for (const [px, py, s] of puffs) for (let dy = -s; dy <= 0; dy++) for (let dx = -s; dx <= s >> 1; dx++) { // the light comes from the upper left, and goes out in dots
        const far = Math.hypot(dx, dy) / s;
        if (far < 0.86 && dx + dy < -s * 0.3 && (dx + dy < -s * 0.75 || (px + dx + py + dy) % 2 === 0)) box(ctx, PINK[1], px + dx, py + dy, 1, 1);
    }
    for (let i = 0; i < r * 1.4; i++) { // threads
        const a = grainAt(i, 3) * Math.PI * 2;
        const d = Math.sqrt(grainAt(i, 7)) * r * 0.85;
        box(ctx, i % 2 ? PINK[1] : PINK[2], Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 2 + (i % 3), 1);
    }
    ctx.restore();
}

// --- The drum ----------------------------------------------------------------------------------------------------------

const DRUM = { x: LENS.x + 53, y: LENS.y + 50, rx: 45, ry: 27 };
/** On the way round: 0 is in front, where the stick is, and it goes on to the right. */
const roundAt = (turn, k = 1) => [DRUM.x + Math.sin(turn * Math.PI * 2) * DRUM.rx * k, DRUM.y + Math.cos(turn * Math.PI * 2) * DRUM.ry * k];

function ring(ctx, colour, { rx, ry }, y = DRUM.y) {
    for (let dy = -ry; dy <= ry; dy++) {
        const half = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2));
        box(ctx, colour, DRUM.x - half, y + dy, half * 2 + 1, 1);
    }
}

function drawDrum(ctx, rules, look, time) {
    const { x, y, h } = LENS;
    for (let i = 0; i < 12; i++) box(ctx, i % 2 ? [6, 3, 5] : [7, 5, 6], x + i * 9, y, 9, h);
    ring(ctx, '#000000', { rx: DRUM.rx + 7, ry: DRUM.ry + 7 }, DRUM.y + 7);
    ring(ctx, [3, 3, 4], { rx: DRUM.rx + 6, ry: DRUM.ry + 6 }, DRUM.y + 7);
    ring(ctx, '#000000', { rx: DRUM.rx + 7, ry: DRUM.ry + 7 });
    ring(ctx, [6, 6, 7], { rx: DRUM.rx + 6, ry: DRUM.ry + 6 });
    ring(ctx, [4, 4, 5], { rx: DRUM.rx + 3, ry: DRUM.ry + 3 });
    ring(ctx, '#000000', { rx: DRUM.rx + 1, ry: DRUM.ry + 1 });
    ring(ctx, [2, 1, 2], DRUM);
    // where it can be caught, and where it counts twice
    for (let turn = -NEAR; turn <= NEAR; turn += 0.004) {
        const golden = Math.abs(turn) < GOLDEN;
        const [mx, my] = roundAt(turn, 1.07);
        box(ctx, golden ? (rules.now && flip(time, 16) ? '#FFFFFF' : [7, 6, 0]) : rules.near ? [2, 7, 2] : [1, 5, 1], Math.round(mx) - 1, Math.round(my) - 1, 3, 3);
    }
    for (let i = 0; i < 46; i++) { // threads everywhere, and they never stop
        const turn = (grainAt(i, 5) + time * (0.5 + grainAt(i, 6) * 0.5)) % 1;
        const [tx, ty] = roundAt(turn, 0.45 + grainAt(i, 8) * 0.5);
        box(ctx, i % 3 ? [4, 2, 4] : [6, 4, 5], Math.round(tx), Math.round(ty), 3 + (i % 3), 1);
    }
    ball(ctx, [5, 5, 6], DRUM.x, DRUM.y, 8); // the head that flings it out
    ball(ctx, [7, 7, 7], DRUM.x - 2, DRUM.y - 2, 2, [6, 6, 7]);
    for (let i = 0; i < 4; i++) { const a = time * 22 + i * 1.57; box(ctx, [7, 5, 6], Math.round(DRUM.x + Math.cos(a) * 11), Math.round(DRUM.y + Math.sin(a) * 7), 2, 1); }
    // the tuft, with a tail
    for (let k = 4; k >= 0; k--) {
        const [tx, ty] = roundAt(rules.at - k * 0.028, 0.84);
        ball(ctx, k ? PINK[0] : PINK[1], tx, ty, [7, 5, 4, 3, 2][k], k ? PINK[2] : '#000000');
    }
    // the stick, and what is on it already
    const shakes = rules.stunned > 0 ? flip(time, 18) * 2 - 1 : 0;
    const [sx, sy] = [DRUM.x + shakes, DRUM.y + DRUM.ry - 3];
    for (const [grow, c] of [[1, '#000000'], [0, STICK]]) box(ctx, c, sx - 1 - grow, sy - grow, 3 + grow * 2, 30);
    const grows = rules.caught && rules.caught.age < 0.14 ? 3 : 0;
    drawCloud(ctx, sx, sy - 2, rules.cloud ? 5 + rules.cloud * 3 + grows : 0, { time });
    const { base, shade } = look.skin;
    box(ctx, '#000000', sx - 7, y + h - 12, 16, 12);
    box(ctx, base, sx - 6, y + h - 11, 14, 11);
    for (const d of [0, 4, 8]) box(ctx, shade, sx - 6 + d, y + h - 6, 4, 1);
    if (rules.caught && rules.caught.age < 0.4) for (let i = 0; i < 10; i++) { // sugar
        const a = i * 0.63;
        const d = 10 + rules.caught.age * 70;
        box(ctx, rules.caught.golden ? [7, 6, 1] : PINK[1], Math.round(sx + Math.cos(a) * d), Math.round(sy - 4 - Math.abs(Math.sin(a)) * d * 0.7), rules.caught.golden ? 2 : 1, rules.caught.golden ? 2 : 1);
    }
}

// --- And away with it ----------------------------------------------------------------------------------------------------

function drawEating(ctx, rules, look, time) {
    const { x, y, w, h } = LENS;
    box(ctx, [2, 5, 7], x, y, w, h);
    for (let i = 0; i < 5; i++) box(ctx, [3, 6, 7], x + 46 + i * 13, y, 6, h);
    const open = rules.ends === null && flip(time, 9);
    drawFace(ctx, look, { flows: Boolean(rules.bites) && open, left: rules.bites ? 0.5 : 1, stunned: 0 }, time, [PINK[0], PINK[2]]);
    const cx = MOUTH.x + 27 - Math.round((rules.bites / BITES) * 22);
    const lifted = Math.max(0, Math.round((0.35 - rules.age) * 90)); // out of the drum with it
    for (const [grow, c] of [[1, '#000000'], [0, STICK]]) box(ctx, c, cx - 1 - grow, MOUTH.y + 6 + lifted, 3 + grow * 2, 60);
    if (rules.ends === null) drawCloud(ctx, cx, MOUTH.y - 2 + lifted, 25, { bites: rules.bites, time });
    else for (let i = 0; i < 4; i++) box(ctx, PINK[i % 2], cx - 3 + i * 2, MOUTH.y + 2 + i * 3, 3, 2);
    if (rules.bites) for (let i = 0; i < 7; i++) { // what does not get as far as the mouth
        const a = (time * 1.4 + i * 0.37) % 1;
        box(ctx, PINK[i % 2], Math.round(MOUTH.x + 3 + i * 3 + a * 6), Math.round(MOUTH.y + 6 + a * 40), 2, 1);
    }
    if (rules.bites > 2) for (const [dx, dy] of [[-3, -12], [-15, 9], [-19, -7]].slice(0, rules.bites >> 1)) box(ctx, PINK[0], MOUTH.x + dx, MOUTH.y + dy, 3, 2); // and what does not get off again
}

/** How big it is: as big as the head beside it is enough. */
function drawSize(ctx, rules, time) {
    const [x, y, h] = [PANEL.x + PANEL.w - 13, LENS.y, LENS.h];
    box(ctx, '#000000', x - 2, y - 3, 9, h + 6);
    box(ctx, [2, 1, 2], x - 1, y - 2, 7, h + 4);
    const each = h / FULL;
    for (let i = 0; i < FULL; i++) {
        const top = Math.round(y + h - (i + 1) * each) + 1;
        const there = i < Math.ceil(rules.left * FULL);
        box(ctx, there ? (i === Math.ceil(rules.cloud) - 1 && rules.caught?.age < 0.3 && flip(time, 16) ? '#FFFFFF' : PINK[0]) : [3, 2, 3], x, top, 5, Math.floor(each) - 2);
        if (there) box(ctx, PINK[1], x, top, 5, 2);
    }
}

/** `run` is a FairRun at this station with the stick in the hand. */
export function drawCandy(ctx, run, { time, lamps }) {
    const { rules } = run.runner.station;
    const look = getLook(run.player.look);
    const since = rules.phase === 'EATS' ? 1 : rules.age; // the shutter opens only once
    drawPanel(ctx, { picture: stall, age: since, time, lamps, clipped: () => {
        const bites = rules.eats && rules.ends === null && flip(time, 9);
        const at = drawFrontFigure(ctx, look, PANEL.x + 33, FEET - 6, {
            time, bob: bites ? 1 : 0, right: { x: 15, y: rules.eats ? -7 : 2 }, free: { x: -14, y: 22 },
            eyes: rules.stunned > 0 ? 'strain' : 'mug', mouth: rules.ends !== null ? 'grin' : rules.near || bites ? 'oh' : 'flat', flush: 1
        });
        if (at.right) {
            const [hx, hy] = [Math.round(at.right.x), Math.round(at.right.y)];
            for (const [grow, c] of [[1, '#000000'], [0, STICK]]) box(ctx, c, hx + 1 - grow, hy - 12 - grow, 2 + grow * 2, 18 + grow * 2);
            if (rules.ends === null && rules.cloud) drawCloud(ctx, hx + 2, hy - 15, rules.eats ? 11 : 3 + rules.cloud * 1.3, { bites: rules.bites, time });
            box(ctx, look.skin.base, hx - 1, hy - 2, 6, 5);
            box(ctx, look.skin.shade, hx - 1, hy, 6, 1);
        }
        const { x, y, w, h } = LENS;
        box(ctx, '#000000', x - 3, y - 3, w + 6, h + 6);
        box(ctx, [7, 4, 6], x - 2, y - 2, w + 4, h + 4);
        box(ctx, [5, 1, 3], x - 1, y - 1, w + 2, h + 2);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        (rules.eats ? drawEating : drawDrum)(ctx, rules, look, time);
        ctx.restore();
        drawSize(ctx, rules, time);
    } });
}
