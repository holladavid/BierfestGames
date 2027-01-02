import { rgb } from '../../render/palette.js';
import { painted } from '../../render/painted.js';
import { poured } from '../../render/occasion.js';
import { BLACK, WHITE, isPale, rect, shift } from './frontPixels.js';
import * as snd from './rituals/sounds.js';

// The hand from close up: it plays with the fingers first, each figure's in its own way, and then
// takes hold, one finger after the other. The hand comes from the left; what it takes stands
// upright in front of it: the handle of a Mass, or the hose of the funnel.

export const CLOSE_UP = { w: 88, h: 64 };
/** Seconds: the hand comes, plays, closes finger by finger, and squeezes. */
export const GRIP = { comes: 0.3, plays: 0.35, closes: 1.25, every: 0.13, squeezes: 1.9, seconds: 2.3 };

const PHASES = 12;          // a second, as everything drawn by hand here
const BAR = 57;             // left edge of what is taken hold of
const KNUCKLES = 40;        // where the fingers begin
const WEB = 43;             // and where one can see between them
const FINGERS = [           // from the index down: row, length
    { y: 21, long: 34 }, { y: 30, long: 38 }, { y: 39, long: 35 }, { y: 47, long: 28 }
];
const clamp = (v) => Math.max(0, Math.min(1, v));
const wave = (t, i, pace, lag) => Math.max(0, Math.sin((t * pace - i * lag) * Math.PI * 2));

/**
 * What the fingers do before they close. Each gets the seconds since the hand arrived and the
 * number of the finger, 0 for the index, and says { lift: up at the tip, curl: 0 straight, 1 closed }.
 * `taps`: when a fingertip is heard, [second, finger].
 */
const drum = (rounds, pace) => ({
    move: (t, i) => { const at = t * pace - i * 0.17; return { lift: at > 0 && at < rounds && at % 1 < 0.45 ? 1 : 0 }; },
    taps: Array.from({ length: rounds * 4 }, (_, n) => [(Math.floor(n / 4) + (n % 4) * 0.17 + 0.45) / pace, n % 4])
});
const PLAYS = {
    comfortable: drum(2, 2.3),
    quick: drum(4, 4.6),
    posh: { ...drum(1, 1.3), always: (i) => (i === 3 ? { lift: -1.7 } : null) },          // the little one stays out
    knuckles: { move: (t) => ({ curl: t > 0.15 && t < 0.62 ? 1 : 0 }), taps: [], cracks: [0.22, 0.45] },
    waves: { move: (t, i) => ({ lift: wave(t, i, 1.7, 0.16) * 1.4 }), taps: [] },
    horns: { move: (t, i) => (t > 0.1 && t < 0.8 ? { curl: i === 1 || i === 2 ? 1 : 0, lift: i === 0 ? 1.3 : i === 3 ? -0.6 : 0 } : {}), taps: [] },
    ring: { move: (t, i) => (t > 0.1 && t < 0.85 ? { curl: i === 0 ? 0.75 : 0, lift: i ? 0.5 - i * 0.4 : -0.3 } : {}), taps: [] }, // thumb and index: om
    crossed: { move: (t, i) => (t > 0.1 && t < 0.85 && i < 2 ? { lift: i === 0 ? -1.6 : 1.6 } : { curl: t > 0.1 && t < 0.85 && i > 1 ? 0.9 : 0 }), taps: [] },
    shaky: { move: (t, i) => ({ lift: Math.floor(t * PHASES + i) % 2 ? 0.6 : -0.2 }), taps: [[0.2, 0], [0.32, 2], [0.45, 1], [0.6, 3], [0.7, 0]] },
    spits: { move: (t, i) => ({ lift: t > 0.45 ? wave(t, i, 4, 0.5) * 0.8 : 0.4 }), taps: [], spit: true }
};

/** How the fingers of each of them play, and what can be seen on their hand. */
export const HANDS = {
    sepp: { plays: 'comfortable' },
    vroni: { plays: 'knuckles', wide: true, plaster: true },
    xaver: { plays: 'comfortable', ring: true, hairs: true },
    resi: { plays: 'quick', nails: [6, 0, 2], ring: true },
    flori: { plays: 'posh', ring: true },
    zenzi: { plays: 'waves', nails: [2, 6, 2] },
    hias: { plays: 'spits', dirty: true, hairs: true },
    gretl: { plays: 'waves', nails: [0, 6, 7], band: [0, 5, 6] },
    wastl: { plays: 'ring', band: [7, 5, 0], beads: true },
    toni: { plays: 'knuckles', wide: true, nails: [1, 1, 1] },
    korbi: { plays: 'horns', nails: [1, 1, 1], band: [1, 1, 1], studs: true },
    mitzi: { plays: 'shaky', nails: [7, 7, 7], band: [6, 7, 7] },
    girgl: { plays: 'spits', dirty: true },
    liesl: { plays: 'crossed', nails: [6, 0, 1] },
    alois: { plays: 'shaky', old: true },
    traudl: { plays: 'posh', nails: [7, 2, 5], ring: true, old: true }
};

/** The Smith's, for the one event he comes to. */
const HAND_OF_THE_SMITH = { plays: 'knuckles', wide: true, dirty: true, hairs: true };

/** When the finger `i` is round the bar: index first, the little one last, then the thumb. */
const closed = (t, i) => clamp((t - GRIP.closes - i * GRIP.every) / 0.16);

/** The state of one finger `t` seconds after the close-up has opened. */
export function fingerAt(id, t, i) {
    const style = PLAYS[HANDS[id].plays];
    const playing = t - GRIP.plays;
    const free = playing > 0 && t < GRIP.closes + i * GRIP.every ? style.move(playing, i) : {};
    const shut = closed(t, i);
    const always = style.always?.(i);
    if (always) return { lift: always.lift, curl: 0 };
    return { lift: (free.lift ?? 0) * (1 - shut), curl: Math.max(free.curl ?? 0, shut) };
}

/** What is heard: [second, sound(synth)]. */
export function cuesOf(id, kind) {
    const { taps, cracks = [], spit = false } = PLAYS[HANDS[id].plays];
    return [
        ...taps.filter(([at]) => GRIP.plays + at < GRIP.closes).map(([at, finger]) => [GRIP.plays + at, snd.tap(kind, finger)]),
        ...cracks.map((at) => [GRIP.plays + at, snd.bone]),
        ...(spit ? [[GRIP.plays + 0.05, snd.spit], [GRIP.plays + 0.5, snd.pat], [GRIP.plays + 0.7, snd.pat]] : []),
        ...FINGERS.map((_, i) => [GRIP.closes + i * GRIP.every + 0.1, snd.clasp(i)]),
        [GRIP.squeezes, snd.squeeze]
    ].sort((a, b) => a[0] - b[0]);
}

// --- What there is to take hold of ---------------------------------------------------------

const wood = (ctx) => { // the wall of the stage, out of focus
    const { w, h } = CLOSE_UP;
    rect(ctx, rgb([2, 1, 1]), 0, 0, w, h);
    for (let x = 0; x < w; x += 22) rect(ctx, rgb([1, 0, 1]), x, 0, 3, h);
    for (let y = 0; y < h; y += 2) for (let x = y % 4 ? 5 : 3; x < w; x += 22) rect(ctx, rgb([1, 0, 1]), x, y, 1, 1);
};

const things = {
    /** The handle of a Mass, and the glass it belongs to. */
    handle: painted(CLOSE_UP.w, CLOSE_UP.h, (ctx) => {
        wood(ctx);
        const [glass, edge] = [rgb([4, 5, 6]), rgb([6, 7, 7])];
        rect(ctx, BLACK, BAR - 1, 6, 24, 54);
        rect(ctx, glass, BAR, 7, 22, 52);
        rect(ctx, BLACK, BAR + 10, 15, 12, 36);
        rect(ctx, rgb([2, 1, 1]), BAR + 11, 16, 10, 34);
        rect(ctx, edge, BAR + 1, 9, 2, 48);
        rect(ctx, edge, BAR + 2, 8, 18, 1);
        rect(ctx, rgb([3, 4, 5]), BAR + 8, 15, 2, 36);
        const left = 75;
        rect(ctx, BLACK, left - 1, 0, 14, 64);
        rect(ctx, edge, left, 0, 2, 64);
        rect(ctx, rgb(poured([7, 5, 0])), left + 2, 0, 11, 60);
        rect(ctx, rgb(poured([7, 7, 3])), left + 4, 14, 2, 42);
        for (const y of [18, 32, 46]) { rect(ctx, rgb(poured([6, 3, 0])), left + 8, y, 5, 9); rect(ctx, rgb(poured([7, 6, 2])), left + 8, y, 5, 2); }
        rect(ctx, WHITE, left + 2, 0, 11, 9);
        rect(ctx, rgb([7, 6, 4]), left + 2, 9, 7, 2);
        rect(ctx, glass, left, 60, 13, 4);
    }),
    /** The hose, full of what is about to happen. */
    hose: painted(CLOSE_UP.w, CLOSE_UP.h, (ctx) => {
        wood(ctx);
        rect(ctx, BLACK, BAR - 1, 0, 16, 64);
        rect(ctx, rgb([5, 6, 6]), BAR, 0, 14, 64);
        rect(ctx, rgb([7, 5, 0]), BAR + 2, 0, 10, 64);
        rect(ctx, rgb([6, 3, 0]), BAR + 9, 0, 3, 64);
        rect(ctx, rgb([7, 7, 5]), BAR + 3, 0, 2, 64);
        for (const [x, y] of [[6, 5], [9, 13], [5, 24], [8, 37], [6, 52], [10, 58]]) rect(ctx, WHITE, BAR + x, y, 2, 2);
        rect(ctx, BLACK, BAR - 4, 0, 22, 6); // the clamp
        rect(ctx, rgb([7, 6, 1]), BAR - 3, 0, 20, 5);
        rect(ctx, rgb([5, 3, 0]), BAR - 3, 4, 20, 1);
    })
};

// --- The hand -------------------------------------------------------------------------------

/**
 * A round limb from point to point, from left to right: black rim, skin, light above and shade below. With `grows` it
 * grows out of something else that has the same skin: left of that x there is no rim and no round end, only skin.
 * `until`: the last column that is drawn, to join two that have been drawn already.
 */
export function limb(ctx, points, r, [base, light, dark], { grows = null, until = Infinity } = {}) {
    const [[first]] = points;
    const last = points.at(-1)[0];
    const middle = (x) => {
        const k = Math.max(0, points.findIndex(([px], i) => i > 0 && x <= px) - 1);
        const [[x0, y0], [x1, y1]] = [points[k], points[k + 1]];
        return Math.round(y0 + ((y1 - y0) * (Math.max(first, Math.min(last, x)) - x0)) / Math.max(1, x1 - x0));
    };
    const half = (x, radius) => { // of the column at x; both ends are round
        const beyond = Math.max(first - x, x - last, 0);
        return Math.floor(Math.sqrt(Math.max(0, (radius + 0.4) ** 2 - beyond * beyond)));
    };
    for (let x = grows ?? first - r - 1; x <= Math.min(until, last + r + 1); x++) {
        const h = half(Math.max(x, grows === null ? x : first), r + 1);
        rect(ctx, BLACK, x, middle(Math.min(x, last)) - h, 1, h * 2 + 1);
    }
    for (let x = first - r; x <= Math.min(until, last + r); x++) {
        const [y, h] = [middle(Math.min(x, last)), half(x, r)];
        if (grows !== null && x < grows) {
            rect(ctx, base, x, y - h, 1, Math.max(1, h * 2 - 1));
            continue;
        }
        rect(ctx, dark, x, y - h, 1, h * 2 + 1);
        rect(ctx, base, x, y - h, 1, Math.max(1, h * 2 - 1));
        if (h > 1 && x < last) rect(ctx, light, x, y - h + 1, 1, 1);
    }
}

function drawFinger(ctx, { y, long }, { lift = 0, curl = 0 }, look, hand, colours) {
    const r = hand.wide ? 4 : 3;
    const rise = Math.round(lift * 5);
    // straight it reaches past the bar; closed it bends round it and its tip is behind
    const reach = Math.round(long * (1 - curl) + (BAR + 13 - KNUCKLES) * curl);
    const middle = Math.round(reach * (0.5 + curl * 0.2));
    const arch = Math.round(curl > 0.05 && curl < 0.95 ? -3 : curl ? -1 : 0);
    limb(ctx, [[KNUCKLES, y], [KNUCKLES + middle, y - Math.round(rise * 0.35) + arch], [KNUCKLES + reach, y - rise + Math.round(curl)]], r, colours, { grows: WEB });
    const crease = colours[2];
    for (const at of curl > 0.6 ? [0.42, 0.86] : [0.4, 0.7]) {
        const x = KNUCKLES + Math.round(reach * at);
        const up = Math.round(rise * at * at);
        rect(ctx, crease, x, y - up - r + 1 + (curl > 0.6 ? -1 : 0), 1, r);
    }
    if (hand.hairs) rect(ctx, rgb(look.hair[1]), KNUCKLES + 6, y - 1, 3, 1);
    if (curl > 0.9) rect(ctx, crease, KNUCKLES + reach + 1, y - r + 1, r - 1, r * 2); // round the corner
    if (curl < 0.5) { // the nail
        const nail = hand.dirty ? rgb([2, 1, 0]) : rgb(hand.nails ?? shift(look.skin.base, 1));
        rect(ctx, crease, KNUCKLES + reach - 2, y - rise - 2, 5, 4);
        rect(ctx, nail, KNUCKLES + reach - 1, y - rise - 2, 4, 3);
        if (hand.dirty) rect(ctx, rgb(shift(look.skin.base, 1)), KNUCKLES + reach - 1, y - rise - 2, 3, 2);
    }
}

// --- Two of them, and a strap ----------------------------------------------------------------------

export const HOOK_UP = { w: 140, h: 64 };
/** Seconds: both hands come, the fingers go in, and the leather gets tight. */
export const HOOKS = { comes: 0.35, bends: 0.5, tight: 0.85, seconds: 1.55 };
const RING = { left: 42, right: 97, top: 17, bottom: 46, thick: 8 }; // of the strap, before anybody pulls

const strapRing = (ctx, squeeze) => { // it gets longer and lower
    const [left, right] = [RING.left - squeeze, RING.right - RING.thick + 1 + squeeze];
    const [top, bottom] = [RING.top + squeeze * 2, RING.bottom - RING.thick + 1 - squeeze * 2];
    const [hide, light, dark] = [rgb([5, 2, 0]), rgb([7, 4, 1]), rgb([3, 1, 0])];
    const across = right + RING.thick - left;
    const down = bottom + RING.thick - top;
    for (const y of [top, bottom]) {
        rect(ctx, BLACK, left - 1, y - 1, across + 2, RING.thick + 2);
        rect(ctx, hide, left, y, across, RING.thick);
        rect(ctx, light, left, y, across, 1);
        rect(ctx, dark, left, y + RING.thick - 2, across, 2);
        for (let x = left + 5; x < left + across - 4; x += 5) rect(ctx, light, x, y + 3, 2, 1); // the seam
    }
    return { left, right, top, down, hide, light, dark };
};
const ringEnds = (ctx, { left, right, top, down, hide, light, dark }) => {
    for (const x of [left, right]) {
        rect(ctx, BLACK, x - 1, top, RING.thick + 2, down);
        rect(ctx, hide, x, top + 1, RING.thick, down - 2);
        rect(ctx, light, x, top + 1, 2, down - 2);
        rect(ctx, dark, x + RING.thick - 2, top + 1, 2, down - 2);
    }
};

/** One hand from the left, a fist but for the middle finger, which goes round the end of the strap. */
function drawHook(ctx, look, t, pulls) {
    const hand = HANDS[look.id] ?? HAND_OF_THE_SMITH;
    const { base, shade } = look.skin;
    const colours = [rgb(base), rgb(shift(base, 1)), rgb(shade)];
    const come = 1 - clamp(t / HOOKS.comes);
    const bent = clamp((t - HOOKS.comes) / (HOOKS.bends - HOOKS.comes + 0.12));
    ctx.save();
    ctx.translate(RING.left - BAR - 1 - pulls - Math.round(come * come * 50), 0);
    drawPalm(ctx, look, hand, colours, hand.wide ? 5 : 4);
    drawCuff(ctx, look, hand);
    [3, 2, 0].forEach((i) => { // these three stay at home
        const { y } = FINGERS[i];
        limb(ctx, [[KNUCKLES - 1, y], [KNUCKLES + 5, y], [KNUCKLES + 9, y + 1]], hand.wide ? 5 : 4, colours, { grows: WEB });
        rect(ctx, colours[2], KNUCKLES + 6, y - 3, 1, 6);
    });
    drawFinger(ctx, FINGERS[1], { lift: 0, curl: 0.35 + bent * 0.65 }, look, hand, colours);
    limb(ctx, [[20, 21], [34, 17], [KNUCKLES + 11, 22]], hand.wide ? 5 : 4, colours, { grows: 33 }); // the thumb lies on top
    for (const [x, y] of [[32, 23], [30, 24], [28, 24]]) rect(ctx, colours[2], x, y, 2, 1); // and that is where it comes from
    if (hand.ring) rect(ctx, rgb([7, 6, 1]), KNUCKLES + 2, FINGERS[2].y - 4, 3, 8);
    ctx.restore();
}

/** Both of them `t` seconds after the picture has opened, from (0, 0): HOOK_UP.w x HOOK_UP.h. */
export function drawHookUp(ctx, looks, t) {
    const at = Math.floor(t * PHASES) / PHASES;
    const { w, h } = HOOK_UP;
    rect(ctx, rgb([5, 3, 1]), 0, 0, w, h); // the table from above
    for (let y = 3; y < h; y += 9) rect(ctx, rgb([4, 2, 0]), 0, y, w, 1);
    for (const [x, y, long] of [[12, 8, 22], [70, 5, 30], [104, 57, 24], [30, 59, 18], [64, 60, 9]]) rect(ctx, rgb([6, 4, 2]), x, y, long, 1);
    rect(ctx, WHITE, w >> 1, 0, 1, h);
    const tight = clamp((at - HOOKS.tight) / 0.2);
    const pulls = Math.round(tight * 3) + (tight === 1 ? Math.floor(at * PHASES) % 2 : 0);
    const ring = strapRing(ctx, pulls);
    ringEnds(ctx, ring);
    looks.forEach((look, i) => {
        ctx.save();
        if (i) {
            ctx.translate(w - 1, 0);
            ctx.scale(-1, 1);
        }
        drawHook(ctx, look, at, pulls);
        ctx.restore();
    });
    const knot = (w >> 1) - 5;
    for (const y of [ring.top, ring.top + ring.down - RING.thick]) {
        rect(ctx, BLACK, knot - 1, y - 3, 12, RING.thick + 6);
        rect(ctx, rgb([7, 0, 1]), knot, y - 2, 10, RING.thick + 4);
        rect(ctx, rgb([7, 4, 4]), knot, y - 2, 10, 2);
    }
    if (tight === 1 && at < HOOKS.tight + 0.6) { // how tight that is
        for (const x of [48, 58, 82, 92]) for (const y of [2, h - 8]) rect(ctx, rgb([7, 7, 3]), x, y + (x % 4 ? 1 : 0), 1, 5);
    }
}

/** What is heard: [second, sound(synth)]. */
export const HOOK_CUES = [[HOOKS.comes, snd.pat], [HOOKS.bends, snd.clasp(1)], [HOOKS.bends + 0.08, snd.clasp(2)], [HOOKS.tight, snd.squeeze], [HOOKS.tight + 0.3, snd.creak]];

/** `thick`: the radius of the fingers that will grow out of it. */
export function drawPalm(ctx, look, hand, [base, light, dark], thick = hand.wide ? 4 : 3) {
    const little = FINGERS.at(-1).y;
    rect(ctx, BLACK, KNUCKLES - 5, little, 9, thick + 2); // its root is a little lower than the edge of the hand
    rect(ctx, dark, KNUCKLES - 4, little, 8, thick + 1);
    const back = [ // left edge, right edge of each row from y = 14
        [20, 34], [17, 38], [14, 41], [11, 42], [9, 43], ...Array(26).fill([-14, 43]), [9, 43], [11, 42], [14, 41], [17, 39], [21, 36]
    ];
    back.forEach(([from, to], i) => rect(ctx, BLACK, from - 1, 13 + i, to - from + 3, 3));
    back.forEach(([from, to], i) => {
        rect(ctx, base, from, 14 + i, to - from + 1, 1);
        if (i < 5) rect(ctx, light, from + 2, 14 + i, 6, 1);
        if (i > 27) rect(ctx, dark, from, 14 + i, to - from + 1, 1);
    });
    FINGERS.forEach(({ y }, i) => { // knuckles and the sinews behind them
        if (i < 3) rect(ctx, light, KNUCKLES - 3, y - 2, 3, 2);
        for (let k = 0; k < 11; k += 2) rect(ctx, dark, KNUCKLES - 6 - k, Math.round(y + 1 - (y - 34) * k * 0.03), 1, 1);
        if (i < 3) rect(ctx, dark, KNUCKLES - 1, y + 4, 4, 1);
    });
    if (hand.old) for (const [x, y] of [[22, 24], [28, 40], [18, 35], [31, 28]]) rect(ctx, dark, x, y, 2, 2);
    if (hand.dirty) for (const [x, y, w] of [[20, 22, 5], [27, 33, 7], [17, 40, 6], [32, 45, 4]]) rect(ctx, rgb([2, 1, 1]), x, y, w, 2);
    if (hand.hairs) for (const [x, y] of [[14, 24], [17, 30], [13, 36], [19, 41], [22, 27]]) rect(ctx, rgb(look.hair[1]), x, y, 3, 1);
    if (hand.plaster) {
        rect(ctx, BLACK, 21, 27, 15, 8);
        rect(ctx, rgb([7, 6, 4]), 22, 28, 13, 6);
        rect(ctx, rgb([6, 4, 2]), 26, 29, 5, 4);
    }
}

/** From the wrist to the edge of the picture: sleeve, or bare arm with a band. */
export function drawCuff(ctx, look, hand) {
    const cloth = look.body === 'dirndl' ? null : look.shirt === 'check' ? [7, 7, 7] : look.top[0];
    if (cloth) {
        rect(ctx, BLACK, -14, 15, 25, 38);
        rect(ctx, rgb(cloth), -14, 16, 23, 36);
        if (look.shirt === 'check') {
            for (let y = 16; y < 52; y += 4) for (let x = (y / 4) % 2 ? -14 : -10; x < 6; x += 8) rect(ctx, rgb(look.top[0]), x, y, 4, 4);
        }
        rect(ctx, rgb(shift(cloth, -2)), -14, 47, 23, 5);
        rect(ctx, rgb(shift(cloth, isPale(cloth) ? -1 : 1)), 6, 16, 3, 36);
        rect(ctx, rgb([7, 6, 1]), 6, 32, 2, 3);
    }
    const x = cloth ? 13 : 4;
    if (hand.band) {
        rect(ctx, BLACK, x - 1, 17, 7, 33);
        rect(ctx, rgb(hand.band), x, 17, 5, 33);
        for (let y = 19; y < 48; y += 5) {
            if (hand.studs) { rect(ctx, rgb([6, 6, 7]), x + 1, y, 3, 3); rect(ctx, WHITE, x + 1, y, 1, 1); }
            if (hand.beads) rect(ctx, rgb([[6, 0, 1], [1, 4, 7], [0, 6, 1]][y % 3]), x, y, 5, 3);
        }
    }
}

/**
 * The hand of `look` `seconds` after the picture opened; kind 'handle' or 'hose'. A picture of
 * CLOSE_UP.w x CLOSE_UP.h, drawn twelve times a second and copied in between.
 */
export function closeUp(look, kind, seconds) {
    const phase = Math.floor(seconds * PHASES);
    const key = `${look.id} ${kind} ${phase}`;
    if (key !== shown.key) {
        shown.key = key;
        const ctx = shown.canvas().getContext('2d');
        drawCloseUp(ctx, look, kind, phase / PHASES);
    }
    return shown.canvas();
}
const shown = { key: null, canvas: painted(CLOSE_UP.w, CLOSE_UP.h, () => {}) };

/** The same on any canvas, from (0, 0); parts of the hand reach beyond the edge. */
export function drawCloseUp(ctx, look, kind, t) {
    const hand = HANDS[look.id];
    const base = look.skin.base;
    const colours = [rgb(base), rgb(shift(base, 1)), rgb(look.skin.shade)];
    ctx.drawImage(things[kind](), 0, 0);

    const come = 1 - clamp(t / GRIP.comes);
    const squeeze = t > GRIP.squeezes ? (Math.floor(t * PHASES) % 2 ? 1 : -1) * (t < GRIP.squeezes + 0.3 ? 1 : 0) : 0;
    const shakes = HANDS[look.id].plays === 'shaky' && t < GRIP.closes ? Math.floor(t * PHASES) % 2 : 0;
    ctx.save();
    ctx.translate(-Math.round(come * come * 46), squeeze + shakes);

    const thumb = clamp((t - GRIP.closes - 4 * GRIP.every) / 0.16); // closes last
    const om = hand.plays === 'ring' && t > GRIP.plays + 0.1 && t < GRIP.closes;
    const tip = om ? [66, 11] : [Math.round(50 + thumb * 17), Math.round(4 + thumb * 8)];
    const thumbs = [[22, 21], [38, 13 - Math.round((1 - thumb) * 3)], tip];
    limb(ctx, thumbs, hand.wide ? 5 : 4, colours);
    drawPalm(ctx, look, hand, colours);
    limb(ctx, thumbs, hand.wide ? 5 : 4, colours, { grows: 39, until: 38 }); // one skin, from the wrist to the nail
    for (const [x, y] of [[36, 19], [38, 18], [40, 17]]) rect(ctx, colours[2], x, y, 2, 1);
    drawCuff(ctx, look, hand);
    for (let i = 3; i >= 0; i--) drawFinger(ctx, FINGERS[i], fingerAt(look.id, t, i), look, hand, colours);
    if (hand.ring) {
        const ring = FINGERS[2];
        rect(ctx, rgb([7, 6, 1]), KNUCKLES + 7, ring.y - 4, 3, 8);
        rect(ctx, WHITE, KNUCKLES + 7, ring.y - 3, 1, 2);
    }
    if (hand.plays === 'spits') spittle(ctx, t - GRIP.plays, look.id === 'hias');
    ctx.restore();

    if (t >= GRIP.squeezes && t < GRIP.squeezes + 0.3) { // how firm that is
        for (const [x, y, w, h] of [[50, 1, 1, 5], [58, 0, 1, 5], [66, 1, 1, 5], [50, 57, 1, 5], [58, 58, 1, 5], [66, 57, 1, 5]]) rect(ctx, rgb([7, 7, 3]), x, y, w, h);
    }
}

/** Into the hands, as it has to be done. */
function spittle(ctx, age, green) {
    if (age < 0) return;
    const colour = green ? rgb([5, 7, 3]) : rgb([5, 6, 7]);
    if (age < 0.12) {
        const p = age / 0.12;
        [[0, 0], [5, 3], [-4, 5]].forEach(([dx, dy]) => rect(ctx, colour, Math.round(56 - p * 26) + dx, Math.round(2 + p * 26) + dy, 3, 2));
    } else if (age < 0.45) {
        rect(ctx, colour, 25, 29, 8, 5);
        rect(ctx, colour, 23, 31, 12, 2);
        rect(ctx, WHITE, 27, 30, 2, 1);
    }
}
