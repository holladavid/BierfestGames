// Arms and hands, shared by the three judges. An arm runs shoulder - elbow - hand; the
// hand is a small hand drawn piece that sits on the end of it.

import { SLOT, H, W, capsule, get, part, stamp, tint } from './pixels.js';

const FLESH = new Set([SLOT.skin, SLOT.shade]);
const WRIST = 5;        // px round it in which arm and hand are one
const SKIN = { s: 'skin', d: 'shade', p: 'deep', l: 'light', n: 'lip' };

/** Hands as seen from the front. `at` is the pixel of the piece that meets the wrist. */
const HANDS = {
    // lying on the desk, fingers towards us
    flat: {
        at: [5, 1],
        rows: ['..ssssss..', '.sssssssss', 'ssssssssss', 'ssdssdssds', '.sdssdssd.'],
        nails: [[2, 4], [5, 4], [8, 4]]
    },
    // closed around something
    fist: {
        at: [4, 6],
        rows: ['.ssssss.', 'ssssssss', 'sddddsss', 'ssssssss', 'sddddsss', 'ssssssss', '.ssssss.'],
        nails: [[0, 2], [0, 4]]
    },
    // palm to the front, fingers up
    open: {
        at: [5, 10],
        rows: [
            '...ss.....',
            '.s.ss.ss..',
            '.ss.s.ss.s',
            '.ss.s.ss.s',
            '.sssssssss',
            's.sssssssd',
            'sssssssssd',
            'sssssssssd',
            '.ssssssssd',
            '..sssssss.',
            '...sssss..'
        ],
        nails: [[3, 0], [1, 1], [6, 1], [9, 2]]
    },
    thumb: {
        at: [4, 9],
        rows: [
            '.ss.....',
            '.ss.....',
            '.sss....',
            '.ssssss.',
            'sdddddss',
            'ssssssss',
            'sdddddss',
            'ssssssss',
            '.sdddds.',
            '..ssss..'
        ],
        nails: [[1, 0], [2, 0]]
    },
    // one finger on the chin or on the cheek
    point: {
        at: [4, 9],
        rows: [
            '..ss....',
            '..ss....',
            '..ss....',
            '..sss...',
            '.ssssss.',
            'sssddddd',
            'ssssssss',
            'sssddddd',
            '.sssssss',
            '..sssss.'
        ],
        nails: [[2, 0], [3, 0]]
    }
};

/**
 * Draws one hand with its wrist at [x, y]. Where the arm ends there already it grows together with it: a hand has a
 * rim, but none that cuts it off.
 * @param {Uint8Array} buf
 * @param {keyof typeof HANDS} shape
 */
export function hand(buf, shape, x, y, { mirror = false, nailColor = null } = {}) {
    const piece = HANDS[shape];
    const width = piece.rows[0].length;
    const left = Math.round(x - (mirror ? width - 1 - piece.at[0] : piece.at[0]));
    const top = Math.round(y - piece.at[1]);
    const wrist = [];
    for (let j = Math.max(0, Math.round(y) - WRIST); j <= Math.min(H - 1, Math.round(y) + WRIST); j++) {
        for (let i = Math.max(0, Math.round(x) - WRIST); i <= Math.min(W - 1, Math.round(x) + WRIST); i++) if (FLESH.has(get(buf, i, j))) wrist.push([j * W + i, buf[j * W + i]]);
    }
    part(buf, (layer) => {
        stamp(layer, piece.rows, left, top, SKIN, mirror);
        if (!nailColor) return;
        piece.nails.forEach(([nx, ny]) => {
            stamp(layer, ['n'], left + (mirror ? width - 1 - nx : nx), top + ny, { n: nailColor });
        });
    }, 'ink');
    for (const [i, slot] of wrist) if (buf[i] === SLOT.ink) buf[i] = slot;
}

/**
 * Upper arm and forearm. `sleeve` is the colour down to the elbow (or null for a bare
 * arm), `pattern(x, y)` may recolour it, `cuff` is the edge at the end of it. With
 * `only` ('upper' or 'fore') half of it is drawn, to put something in between.
 */
export function arm(buf, spec, options = {}) {
    const { sleeve = 'white', pattern = null, cuff = null, upper = 5, lower = 3.6, only = null } = options;
    const [sx, sy] = spec.shoulder;
    const [ex, ey] = spec.elbow;
    const [hx, hy] = spec.hand;
    part(buf, (layer) => {
        if (only !== 'upper') {
            capsule(layer, ex, ey, hx, hy, lower, 'skin', lower - 0.9);
            // a line of shade keeps the arm round
            capsule(layer, ex + 1.5, ey + 1.5, hx + 1.5, hy + 1.5, 0.3, 'shade');
        }
        if (only !== 'fore') capsule(layer, sx, sy, ex, ey, upper, sleeve ?? 'skin', upper - 0.9);
        if (sleeve && pattern) tint(layer, sleeve, pattern);
        if (cuff) {
            // the rolled up sleeve: a band across the arm, just past the elbow
            const length = Math.hypot(hx - ex, hy - ey) || 1;
            const [ux, uy] = [(hx - ex) / length, (hy - ey) / length];
            const [bx, by] = [ex + ux * 3, ey + uy * 3];
            const r = lower - 0.4;
            capsule(layer, bx - uy * r, by + ux * r, bx + uy * r, by - ux * r, 1.1, cuff);
        }
    }, 'ink');
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** An arm part of the way from one position to another, with what it carries. */
export function between(from, to, t) {
    const blend = { ...(t < 0.5 ? from : to) };
    ['shoulder', 'elbow', 'hand', 'mug', 'board'].forEach((key) => {
        if (from[key] && to[key]) blend[key] = mix(from[key], to[key], t);
    });
    return blend;
}

/** The paddle with the score on it: white, framed, on a short stick. */
export function paddle(buf, x, y) {
    part(buf, (layer) => {
        capsule(layer, x + CARD.w / 2 - 0.5, y + CARD.h, x + CARD.w / 2 - 0.5, y + CARD.h + 6, 1.2, 'brownLight');
    });
    part(buf, (layer) => {
        for (let dy = 0; dy < CARD.h; dy++) {
            for (let dx = 0; dx < CARD.w; dx++) {
                const corner = (dx === 0 || dx === CARD.w - 1) && (dy === 0 || dy === CARD.h - 1);
                if (corner) continue;
                const frame = dx === 0 || dy === 0 || dx === CARD.w - 1 || dy === CARD.h - 1;
                stamp(layer, ['c'], x + dx, y + dy, { c: frame ? 'gold' : 'white' });
            }
        }
    });
}

export const CARD = { w: 27, h: 15 };
