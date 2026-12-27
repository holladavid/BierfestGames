import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { BURGL_LOOK, YOUTH_LOOK } from '../../shared/athlete/looks.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { drawFromBehind } from '../../shared/tent/Festzelt.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { drawWaldi } from '../../shared/Waldi.js';
import { drawCan } from './can.js';
import { WHEEL, drawBale } from './yard.js';

// The country youth, aged 18 to 64. They are on nobody's side as long as there are cans, and nobody can
// look as innocent as they do.

const HOUSE = { sponsor: null };                // a can without any writing on it
const flip = (time, pace) => Math.floor(time * pace) % 2;

/** Whose place is behind the wheel: hers, unless she is drinking. */
export function drawDriver(ctx, { time, hoots, hides, hop, burglDrinks, asleep = false }) {
    const look = burglDrinks ? YOUTH_LOOK : BURGL_LOOK;
    const honks = hoots !== null && hoots < 0.5;
    const pose = honks ? { free: { x: -6, y: 12 }, right: { x: 5, y: 12 }, mouth: 'wail', eyes: 'shut' }
        : hides ? { free: { x: -9, y: 13 }, right: { x: 9, y: 13 }, eyes: 'up', mouth: 'kiss' }
            : { free: { x: -9, y: 13 - flip(time, 2) }, right: { x: 9, y: 12 + flip(time, 2) }, bob: flip(time, 1.6), ...(asleep ? { eyes: 'shut', mouth: 'snore' } : {}) };
    const at = drawFrontFigure(ctx, look, WHEEL.x, WHEEL.y + 33 - hop, { time, shadow: false, ...pose });
    for (let i = 0; i <= 24; i++) { // the steering wheel, flat
        const a = (i / 24) * Math.PI * 2;
        box(ctx, '#000000', Math.round(WHEEL.x + Math.cos(a) * 10) - 1, Math.round(WHEEL.y - 5 - hop + Math.sin(a) * 3) - 1, 3, 3);
    }
    for (const hand of [at.hand, at.right]) if (hand) { box(ctx, '#000000', hand.x - 3, hand.y - 3, 7, 6); box(ctx, look.skin.base, hand.x - 2, hand.y - 2, 5, 4); }
    return at;
}

// Seen from behind, in front of the trailer; more of them where the screen is wider
const BACKS = [
    { x: 9, hair: [7, 5, 1], shirt: [1, 2, 5] },
    { x: 34, hair: [3, 1, 0], shirt: [5, 0, 1], braids: true },
    { x: 57, hair: [6, 3, 0], shirt: [2, 4, 1] },
    { x: 264, hair: [2, 1, 0], shirt: [5, 4, 1] },
    { x: 287, hair: [7, 5, 1], shirt: [4, 1, 4], braids: true },
    { x: 311, hair: [4, 1, 0], shirt: [1, 2, 5] }
];
const MORE = [
    { hair: [5, 5, 5], shirt: [0, 3, 1] }, { hair: [7, 5, 1], shirt: [6, 3, 1], braids: true }, { hair: [2, 1, 0], shirt: [1, 3, 5] }, { hair: [6, 3, 0], shirt: [5, 1, 1] }
];

/** `mood`: 'hides' (down, all of them), 'cheers', 'party' or null. */
export function drawBacks(ctx, { time, beat, mood }) {
    const others = [];
    for (let n = 0; n < Math.floor(view.wing / 26); n++) others.push({ x: -17 - n * 26, ...MORE[n % 4] }, { x: 337 + n * 26, ...MORE[(n + 2) % 4] });
    [...BACKS, ...others].forEach((back, i) => {
        const side = i % 2 ? 1 : -1;
        const sway = mood === 'hides' ? 0 : Math.round(Math.sin((beat / 4) * Math.PI * 2 + i * 0.2) * 1.5);
        const up = mood === 'party' ? Math.round(Math.abs(Math.sin(time * 7 + i)) * 5) : 0;
        const y = (mood === 'hides' ? 196 : 188) - up;
        const arms = mood === 'party' ? (i % 3 ? 'up' : 'clap') : mood === 'cheers' && (i + Math.floor(beat)) % 3 === 0 ? 'clap' : null;
        drawFromBehind(ctx, { ...back, x: back.x + sway }, y, arms, { side, together: beat % 1 < 0.5 });
        if (back.braids || mood === 'hides') return;
        const [bx, by] = [back.x + sway, y - 12]; // the cap of the club, the wrong way round
        box(ctx, '#000000', bx - 6, by - 3, 12, 6);
        box(ctx, [1, 4, 1], bx - 5, by - 2, 10, 4);
        box(ctx, [7, 6, 1], bx - 2, by, 4, 2);
    });
}

/** Somebody has been in the straw since Thursday. When the innkeeper looks, not even the boots are there. */
export function drawBoots(ctx, x, y, { time, beat, hides }) {
    const taps = flip(beat, 1);
    if (!hides) {
        [0, 1].forEach((i) => {
            const dx = i ? 5 : -5;
            const up = (i === taps ? 1 : 0) + (time % 7 < 0.5 && flip(time, 9) === i ? 2 : 0);
            box(ctx, '#000000', x + dx - 4, y - 27 - up, 9, 16);
            box(ctx, [1, 4, 1], x + dx - 3, y - 24 - up, 6, 13);
            box(ctx, [2, 6, 2], x + dx - 3, y - 24 - up, 1, 13);
            box(ctx, '#000000', x + dx - (i ? 3 : 6), y - 29 - up, 10, 6); // the soles: they have been somewhere
            box(ctx, [6, 5, 3], x + dx - (i ? 2 : 5), y - 28 - up, 8, 4);
            for (const k of [0, 3, 6]) box(ctx, [3, 1, 0], x + dx - (i ? 2 : 5) + k, y - 28 - up, 1, 4);
        });
    }
    drawBale(ctx, x, y);
    if (hides) for (const [dx, dy] of [[-6, 0], [2, -2], [8, 1]]) box(ctx, [7, 6, 2], x + dx, y - 17 + dy + flip(time, 6), 3, 1); // still falling
}

/** She has found the only warm place out here, and she has laid something there. */
export function drawNest(ctx, x, y, { time, alarmed }) {
    drawBale(ctx, x, y);
    if (alarmed) drawTheHen(ctx, x, y - 14, { kind: 'flutters', left: true, step: flip(time, 12), up: 1 + flip(time, 12) });
    else {
        const pecks = time % 6 > 5;
        drawTheHen(ctx, x, y - 13, { kind: pecks ? 'pecks' : 'stands', left: time % 12 < 6 });
        for (const dx of [-7, 5]) { box(ctx, '#000000', x + dx - 1, y - 18, 5, 5); box(ctx, [7, 7, 6], x + dx, y - 17, 3, 3); }
    }
}

/**
 * What is left of the pallet. As soon as he looks it is a table with a cloth on it.
 * `left`: how many of the six are still there; `covered` 0..1.
 */
export function drawPallet(ctx, x, y, { left, players, covered }) {
    for (let i = 0; i < left; i++) drawCan(ctx, players[i % 2] ?? HOUSE, x - 9 + (i % 3) * 9, y - 7 - Math.floor(i / 3) * 1, { how: 'upright' });
    box(ctx, '#000000', x - 15, y - 5, 31, 6);
    box(ctx, [5, 3, 1], x - 14, y - 4, 29, 4);
    box(ctx, [3, 1, 0], x - 14, y - 2, 29, 1);
    if (covered <= 0) return;
    const high = Math.round(16 * covered);
    for (let dy = 0; dy < high; dy++) {
        const half = 14 + (dy >> 2);
        box(ctx, '#000000', x - half - 1, y - 15 + dy, half * 2 + 3, 1);
        for (let dx = -half; dx <= half; dx += 1) box(ctx, (Math.floor((dx + 40) / 3) + Math.floor(dy / 3)) % 2 ? [7, 7, 7] : [6, 1, 1], x + dx, y - 15 + dy, 1, 1);
    }
    box(ctx, '#000000', x - 15, y - 16, 31, 1);
    box(ctx, '#000000', x - 3, y - 22, 7, 7); // with flowers. They had that ready
    box(ctx, [3, 4, 7], x - 2, y - 21, 5, 5);
    for (const [dx, dy, colour] of [[-3, -27, [7, 1, 1]], [1, -29, [7, 6, 1]], [4, -26, [7, 7, 7]]]) { box(ctx, '#000000', x + dx - 1, y + dy - 1, 5, 5); box(ctx, colour, x + dx, y + dy, 3, 3); }
}

/** In the wings, at the fire: two who say that they are only here because of the warmth. */
export function drawAtTheFire(ctx, x, y, { time, hides }) {
    const rubs = flip(time, 3);
    drawFrontFigure(ctx, YOUTH_LOOK, x - 32, y, { time, bob: flip(time, 1.4), free: { x: -4, y: 11 + rubs }, right: { x: 14, y: 9 - rubs }, eyes: hides ? 'up' : null, mouth: hides ? 'kiss' : null });
    drawWaldi(ctx, x + 26, y + 3, { eager: time % 5 < 1.5 ? time : 0 });
}
