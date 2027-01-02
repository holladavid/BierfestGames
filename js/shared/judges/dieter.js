// Dieter, the rustic one: a Gamsbart on his hat, a beard like a hedge, forearms like hams
// and never far from his Mass.

import { capsule, createLayer, ellipse, part, paste, poly, px, rect, shift, stamp, still, tint } from './pixels.js';
import { arm, between, hand, paddle } from './limbs.js';

const INK = {
    k: 'ink', w: 'white', d: 'shade', p: 'deep', s: 'skin', r: 'redDark', R: 'red', L: 'redLight',
    b: 'brown', n: 'brownDark', t: 'brownLight', y: 'blush'
};

// Small eyes under heavy brows, four pixels wide. c = ahead, l / r = aside, u = up.
const EYES = {
    open: {
        c: ['kkkk', 'wkkw', 'dddd'],
        l: ['kkkk', 'kkww', 'dddd'],
        r: ['kkkk', 'wwkk', 'dddd'],
        u: ['kkkk', 'wkkw', 'wwww']
    },
    half: { c: ['pppp', 'kkkk', 'wkkw'] },
    closed: { c: ['....', 'kkkk', 'dddd'] },
    happy: { c: ['.kk.', 'k..k', '....'] },
    wide: { c: ['kkkk', 'wkkw', 'wkkw', 'wwww'] },
    squint: { c: ['....', 'kkkk', 'kwwk'] },
    dizzy: { c: ['k..k', '.kk.', 'k..k'] }
};

// The viewer's left brow; the right one is its mirror image.
const BROWS = {
    flat: ['.tbbbb..', 'bbbbbbbn', '.n.n.nn.'],
    angry: ['tbbb....', 'bbbbbbb.', '..nnbbbn'],
    sad: ['....tbbb', '.bbbbbbb', 'bbbnn...']
};

const MOUTHS = {
    closed: ['.nnnnnn.', '..yyyy..'],
    smile: ['k......k', '.kkkkkk.', '..yyyy..'],
    grin: ['kkkkkkkk', 'kwwwwwwk', '.kkkkkk.'],
    talk: ['.kkkkkk.', 'krrrrrrk', '.kyyyyk.'],
    laugh: ['kkkkkkkkkk', 'kwwwwwwwwk', 'krrrrrrrrk', 'krrLLLLrrk', '.kLLLLLLk.', '..kkkkkk..'],
    oh: ['.kkkk.', 'krrrrk', 'krLLrk', '.kkkk.'],
    frown: ['..kkkk..', '.kyyyyk.', 'k......k']
};

const MIRRORX = (x) => 71 - x;
const stills = new Map(); // the parts of him that never change

// the red and white checks of his shirt
function gingham(x, y) {
    const a = Math.floor(x / 3) % 2;
    const b = Math.floor((y + 1) / 3) % 2;
    if (a && b) return 'redDark';
    return a || b ? 'redLight' : 'white';
}

function drawTorso(buf) {
    part(buf, (layer) => {
        poly(layer, [[25, 40], [46, 40], [56, 43], [63, 47], [66, 55], [66, 72], [5, 72], [5, 55], [8, 47], [15, 43]], 'white');
        tint(layer, 'white', gingham);
    });
    // leather braces with the embroidered chest panel of his Lederhosen
    part(buf, (layer) => {
        [16, 51].forEach((x) => {
            rect(layer, x, 43, 5, 29, 'brown');
            rect(layer, x + 2, 44, 1, 28, 'brownLight');
        });
        rect(layer, 21, 55, 30, 7, 'brown');
        rect(layer, 22, 56, 28, 1, 'brownLight');
        stamp(layer, ['..ww..', 'wwGGww', 'wwGGww', '..ww..'], 33, 57, { w: 'white', G: 'gold' });
        [26, 27, 44, 45].forEach((x) => px(layer, x, 59, 'gold'));
    }, 'brownDark');
}

function drawBeard(buf) {
    part(buf, (layer) => {
        poly(layer, [
            [23, 27], [26, 30], [30, 31], [41, 31], [45, 30], [48, 27], [50, 32], [49, 37], [52, 40],
            [49, 43], [50, 46], [46, 47], [45, 51], [41, 50], [39, 54], [36, 51], [32, 54], [30, 50],
            [26, 51], [25, 47], [21, 46], [22, 43], [19, 40], [22, 37], [21, 32]
        ], 'brown');
        // strands: dark in the depth, light and grey where the lamp catches them
        [[26, 41, 28, 47], [31, 44, 32, 50], [40, 44, 39, 50], [45, 41, 43, 47], [24, 36, 24, 42], [47, 36, 47, 42], [35, 46, 36, 49]]
            .forEach(([x0, y0, x1, y1]) => capsule(layer, x0, y0, x1, y1, 0.2, 'brownDark'));
        [[28, 40, 29, 44], [34, 41, 34, 47], [38, 41, 38, 45], [43, 39, 44, 43], [23, 33, 23, 36]]
            .forEach(([x0, y0, x1, y1]) => capsule(layer, x0, y0, x1, y1, 0.2, 'brownLight'));
        [[30, 39], [30, 40], [42, 45], [42, 46], [26, 44], [37, 50]].forEach(([x, y]) => px(layer, x, y, 'grey'));
    }, 'ink');
}

function drawMoustache(buf) {
    part(buf, (layer) => {
        [(x) => x, MIRRORX].forEach((m) => {
            capsule(layer, m(34), 31, m(29), 31.5, 2.4, 'brown');
            capsule(layer, m(29), 31.5, m(23), 35, 2.1, 'brown', 0.7);
            capsule(layer, m(23), 35, m(21), 33, 0.6, 'brown');
            capsule(layer, m(34), 30, m(29), 30, 0.3, 'brownLight');
            capsule(layer, m(28), 31, m(25), 33, 0.2, 'brownLight');
        });
    }, 'brownDark');
}

function drawFace(buf, face) {
    const head = createLayer();
    ellipse(head, 23.5, 25, 1.8, 3, 'skin');
    ellipse(head, 47.5, 25, 1.8, 3, 'skin');
    ellipse(head, 35.5, 25, 11.5, 13, 'skin');
    tint(head, 'skin', (x) => (x > 44 ? 'shade' : null));
    paste(buf, head);
    px(buf, 23, 25, 'deep');
    px(buf, 48, 25, 'deep');
    // hair at the temples
    part(buf, (layer) => {
        [(x) => x, MIRRORX].forEach((m) => {
            capsule(layer, m(24), 17, m(23), 22, 1.2, 'brown', 0.8);
        });
    }, null);
    ellipse(buf, 28, 27, 2.6, 1.6, 'ruddy');
    ellipse(buf, 43, 27, 2.6, 1.6, 'ruddy');

    paste(buf, still(stills, 'beard', drawBeard), null);

    const mouth = MOUTHS[face.mouth] ?? MOUTHS.closed;
    stamp(buf, mouth, 36 - mouth[0].length / 2, 35, INK);
    paste(buf, still(stills, 'moustache', drawMoustache), null);

    // the drinker's nose
    part(buf, (layer) => {
        ellipse(layer, 35.5, 26.5, 3.2, 3.2, 'nose');
        tint(layer, 'nose', (x, y) => (y > 28 ? 'redDark' : null));
        rect(layer, 33, 25, 2, 2, 'noseLight');
    }, 'deep');

    const eyes = EYES[face.eyes] ?? EYES.open;
    const rows = eyes[face.gaze ?? 'c'] ?? eyes.c;
    stamp(buf, face.eyes === 'wink' ? EYES.closed.c : rows, 28, 22, INK);
    stamp(buf, rows, 40, 22, INK);

    const brow = BROWS[face.brows] ?? BROWS.flat;
    const lift = face.brows === 'up' ? -2 : 0;
    stamp(buf, brow, 26, 18 + lift, INK);
    // one brow up for the doubtful look
    stamp(buf, brow, 38, 18 + lift - (face.brows === 'one' ? 2 : 0), INK, true);
}

function drawHat(buf) {
    // Gamsbart: the brush of hair every proper Bavarian hat carries
    part(buf, (layer) => {
        [[18, 3], [20, 1], [23, 0], [17, 6], [26, 0]].forEach(([x, y]) => {
            capsule(layer, 27, 11, x, y, 0.5, 'brownDark');
            px(layer, x, y, 'white');
        });
    }, null);
    part(buf, (layer) => {
        poly(layer, [[23, 13], [25, 6], [28, 2], [33, 3], [36, 5], [39, 3], [43, 2], [46, 6], [48, 13]], 'green');
        tint(layer, 'green', (x, y) => {
            if (x < 31 && y < 8) return 'greenLight';
            return x > 42 || (x >= 34 && x <= 37 && y < 8) ? 'greenDark' : null;
        });
        rect(layer, 24, 10, 24, 3, 'brownDark');
        for (let x = 25; x < 47; x += 3) px(layer, x, 11, 'gold');
    });
    part(buf, (layer) => {
        ellipse(layer, 35.5, 14, 18, 1.8, 'greenDark');
        rect(layer, 20, 13, 32, 1, 'green');
    });
    stamp(buf, ['.w.', 'wGw', '.w.'], 27, 9, { w: 'white', G: 'gold' });
}

/** The Mass: dimpled glass, amber beer, a head of foam. (x, y) is the top left of the glass. */
function mug(buf, x, y, tilted = false) {
    part(buf, (layer) => {
        if (tilted) return;
        rect(layer, x + 13, y + 4, 5, 2, 'silver');
        rect(layer, x + 16, y + 6, 2, 9, 'silver');
        rect(layer, x + 13, y + 14, 5, 2, 'silver');
    });
    if (tilted) {
        part(buf, (layer) => {
            poly(layer, [[x, y + 7], [x + 14, y], [x + 21, y + 13], [x + 7, y + 20]], 'beer');
            capsule(layer, x + 4, y + 9, x + 9, y + 18, 0.6, 'beerLight');
            capsule(layer, x + 9, y + 6, x + 15, y + 16, 0.3, 'beerGlint');
            capsule(layer, x + 14, y, x + 21, y + 13, 1, 'silver');
        });
        part(buf, (layer) => {
            [[x + 1, y + 6, 2.6], [x + 5, y + 3.5, 3], [x + 10, y + 1.5, 2.6], [x + 1, y + 10, 1.8]]
                .forEach(([cx, cy, r]) => ellipse(layer, cx, cy, r, r, 'white'));
        });
        return;
    }
    part(buf, (layer) => {
        rect(layer, x, y + 1, 14, 17, 'beer');
        rect(layer, x, y + 17, 14, 2, 'silver');
        rect(layer, x + 2, y + 3, 2, 13, 'beerLight');
        rect(layer, x + 5, y + 3, 1, 13, 'beerGlint');
        [[9, 5], [11, 9], [9, 12], [7, 8], [7, 15]].forEach(([dx, dy]) => {
            rect(layer, x + dx, y + dy, 2, 2, 'beerDark');
            px(layer, x + dx, y + dy, 'beerLight');
        });
        rect(layer, x + 12, y + 2, 2, 15, 'beerDark');
    });
    part(buf, (layer) => {
        rect(layer, x - 1, y, 16, 3, 'white');
        [[2, -1, 2.6], [6.5, -2, 3], [11, -1, 2.8]].forEach(([dx, dy, r]) => ellipse(layer, x + dx, y + dy, r, r - 0.4, 'white'));
        rect(layer, x + 1, y + 3, 2, 3, 'white');
        rect(layer, x + 9, y + 3, 1, 2, 'white');
        px(layer, x + 6, y - 2, 'silver');
        px(layer, x + 10, y, 'silver');
    });
}

// Shoulder - elbow - hand. L is the arm on the viewer's left, R holds the Mass.
const L = {
    rest: { shoulder: [13, 47], elbow: [6, 60], hand: [15, 63], shape: 'flat' },
    stroke: { shoulder: [13, 47], elbow: [9, 61], hand: [27, 53], shape: 'fist' },
    strokeLow: { shoulder: [13, 47], elbow: [9, 62], hand: [28, 58], shape: 'fist' },
    card: { shoulder: [13, 47], elbow: [5, 54], hand: [13, 46], shape: 'fist' },
    fist: { shoulder: [13, 46], elbow: [5, 38], hand: [10, 24], shape: 'fist' },
    thumb: { shoulder: [13, 47], elbow: [5, 58], hand: [13, 51], shape: 'thumb' },
    wipe: { shoulder: [13, 47], elbow: [7, 52], hand: [30, 40], shape: 'fist' }
};

const R = {
    rest: { shoulder: [58, 47], elbow: [66, 60], hand: [65, 59], mug: [46, 46] },
    drink: { shoulder: [58, 47], elbow: [67, 51], hand: [53, 45], mug: [34, 29], tilted: true },
    lift: { shoulder: [58, 47], elbow: [67, 57], hand: [62, 49], mug: [44, 37] },
    toast: { shoulder: [58, 46], elbow: [68, 47], hand: [65, 36], mug: [47, 25] },
    cheer: { shoulder: [58, 45], elbow: [68, 34], hand: [62, 23], mug: [44, 10] }
};

/**
 * @param {object} pose {eyes, gaze, brows, mouth, left, right, leftFrom, leftT, rightFrom,
 *                       rightT, head: [dx, dy], bob, sink, foam, card}
 * @returns {{back: Uint8Array, front: Uint8Array, card: {x: number, y: number}|null}}
 */
export function drawDieter(pose = {}) {
    const back = createLayer();
    const front = createLayer();
    const bob = pose.bob ?? 0;
    const [hx, hy] = pose.head ?? [0, 0];

    paste(back, shift(still(stills, 'torso', drawTorso), 0, bob), null);

    const head = createLayer();
    drawFace(head, pose);
    paste(head, still(stills, 'hat', drawHat), null);
    if (pose.foam) {
        [[25, 32], [27, 30], [30, 30], [33, 31], [38, 30], [42, 31], [45, 33], [29, 34]]
            .forEach(([x, y], i) => rect(head, x, y, 2 + (i % 2), 2, 'white'));
    }
    paste(back, shift(head, hx, hy + bob), null);

    const at = (table, name, from, t) => {
        const to = table[name] ?? table.rest;
        return from && t < 1 ? between(table[from] ?? table.rest, to, t) : to;
    };
    // sinking: the man goes down, his hands and his Mass stay on the desk
    const sink = pose.sink ?? 0;
    const sunk = (spec) => (sink ? { ...spec, shoulder: [spec.shoulder[0], spec.shoulder[1] + sink] } : spec);
    const left = sunk(at(L, pose.left, pose.leftFrom, pose.leftT ?? 1));
    const right = sunk(at(R, pose.right, pose.rightFrom, pose.rightT ?? 1));
    const sleeve = { sleeve: 'white', pattern: gingham, cuff: 'redDark', upper: 6, lower: 4.4 };

    let card = null;
    if (pose.card) {
        card = { x: 0, y: Math.round(left.hand[1]) - 24 };
        arm(front, left, sleeve);
        paddle(front, card.x, card.y);
        hand(front, left.shape, left.hand[0], left.hand[1] + 1);
    } else {
        arm(front, left, sleeve);
        hand(front, left.shape, left.hand[0], left.hand[1]);
    }

    const [mx, my] = right.mug;
    const [fx, fy] = right.hand;
    arm(front, right, sleeve);
    mug(front, Math.round(mx), Math.round(my), right.tilted);
    hand(front, 'fist', fx, fy + 3, { mirror: true });

    return { back: sink ? shift(back, 0, sink) : back, front, card };
}
