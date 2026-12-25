// Svetlana, the diva: platinum waves with a rose in them, violet eyelids, red lips and a
// beauty spot, a velvet dirndl and a fan she knows how to use.

import { capsule, createLayer, ellipse, keel, W, part, paste, poly, px, rect, shift, stamp, still, tint } from './pixels.js';
import { arm, between, hand, paddle, CARD } from './limbs.js';
import { eye } from './face.js';

const FACE = { n: 'lip', w: 'white', r: 'redDark', L: 'redLight', d: 'shade', b: 'brown' };

const MOUTHS = {
    closed: ['.nn..nn.', 'nnnnnnnn', '.LLLLLL.', '..dddd..'],
    smile: ['n......n', 'nnwwwwnn', '.nLLLLn.', '..nnnn..'],
    grin: ['nnnnnnnn', 'nwwwwwwn', '.LLLLLL.', '..nnnn..'],
    talk: ['.nnnnnn.', 'nrrrrrrn', '.LLLLLL.'],
    laugh: ['nnnnnnnn', 'nwwwwwwn', 'nrrrrrrn', '.nLLLLn.', '..nnnn..'],
    oh: ['..nn..', '.nrrn.', '.nrrn.', '..LL..'],
    kiss: ['..nn..', '.nnnn.', '..nn..', '.LLLL.'],
    frown: ['..nnnn..', '.nLLLLn.', 'n......n']
};

// left brow, arched; mirrored for the right one
const BROWS = {
    flat: ['..bbb.', '.b...b', 'b.....'],
    angry: ['bb....', '..bb..', '....bb'],
    sad: ['....bb', '..bb..', 'bb....']
};

const MIRRORX = (x) => 71 - x;
const DESK_ROW = 64; // the edge of the desk, seen from inside her picture
const stills = new Map(); // the parts of her that never change

/** The mass of hair behind head and shoulders. */
function backHair(buf, sway) {
    part(buf, (layer) => {
        ellipse(layer, 35.5, 19, 15, 14, 'blonde');
        [[(x) => x, sway], [MIRRORX, -sway]].forEach(([m, s]) => {
            capsule(layer, m(25), 18, m(21 + s), 31, 7, 'blonde', 6);
            capsule(layer, m(21 + s), 31, m(23), 40, 6, 'blonde');
            capsule(layer, m(23), 40, m(18 + s), 48, 6, 'blonde', 4.5);
            capsule(layer, m(18 + s), 48, m(21 + s), 54, 4.5, 'blonde', 2.5);
            capsule(layer, m(21 + s), 54, m(25 + s), 55, 2.5, 'blonde', 1);
        });
    }, 'goldDark');
    [[(x) => x, sway], [MIRRORX, -sway]].forEach(([m, s]) => {
        [[24, 13, 19, 24, 'blondeLight'], [19, 29, 22, 36, 'blondeLight'], [22, 43, 17, 49, 'blondeLight'],
            [22, 22, 19, 32, 'blondeDark'], [23, 34, 25, 42, 'blondeDark'], [22, 46, 23, 53, 'blondeDark'],
            [17, 38, 16, 44, 'blondeDark']]
            .forEach(([x0, y0, x1, y1, color]) => capsule(buf, m(x0 + s), y0, m(x1 + s), y1, 0.4, color));
    });
}

function drawTorso(buf) {
    part(buf, (layer) => {
        rect(layer, 32, 31, 8, 10, 'skin');
        rect(layer, 32, 32, 8, 3, 'shade');
    }, 'deep');
    // bare shoulders
    part(buf, (layer) => {
        poly(layer, [[31, 39], [40, 39], [49, 42], [54, 47], [52, 54], [19, 54], [17, 47], [22, 42]], 'skin');
        tint(layer, 'skin', (x, y) => (x > 46 && y > 45 ? 'shade' : null));
    }, 'deep');
    capsule(buf, 26, 44, 31, 45, 0.2, 'shade');
    capsule(buf, 45, 44, 40, 45, 0.2, 'shade');
    // velvet bodice with its golden lacing
    part(buf, (layer) => {
        poly(layer, [[20, 52], [28, 50], [35.5, 55], [43, 50], [51, 52], [47, 61], [46, 72], [25, 72], [24, 61]], 'velvet');
        tint(layer, 'velvet', (x) => (x < 24 || x > 47 ? 'velvetDark' : null));
        ellipse(layer, 28, 55, 4, 2, 'velvetLight');
        ellipse(layer, 43, 55, 4, 2, 'velvetLight');
    }, 'ink');
    // the blouse shows at the neckline
    part(buf, (layer) => {
        capsule(layer, 21, 51, 28, 49, 1.2, 'white');
        capsule(layer, 28, 49, 35, 54, 1.2, 'white');
        capsule(layer, 36, 54, 43, 49, 1.2, 'white');
        capsule(layer, 43, 49, 50, 51, 1.2, 'white');
    }, null);
    capsule(buf, 35, 47, 35, 52, 0.2, 'deep');
    capsule(buf, 36, 47, 36, 52, 0.2, 'shade');
    for (let y = 58; y < 70; y += 4) {
        capsule(buf, 33, y, 38, y + 3, 0.2, 'gold');
        capsule(buf, 38, y, 33, y + 3, 0.2, 'goldDark');
        px(buf, 32, y, 'gold');
        px(buf, 39, y, 'gold');
    }
    // velvet choker with a ruby drop
    rect(buf, 32, 37, 8, 2, 'ink');
    stamp(buf, ['GG', 'RR', '.R'], 35, 39, { G: 'gold', R: 'red' });
}

/** A ruby drop on a gold stud. */
function earring(buf, x, y, swing) {
    part(buf, (layer) => {
        stamp(layer, ['GG', 'GG'], x, y, { G: 'gold' });
        stamp(layer, ['.R.', 'RrR', 'RRR', '.R.'], x - 1 + swing, y + 2, { R: 'red', r: 'white' });
    }, 'redDark');
}

function drawHead(buf, pose) {
    const head = createLayer();
    ellipse(head, 35.5, 22, 9.5, 11, 'skin');
    poly(head, [[27, 24], [44, 24], [42, 30], [38, 34], [33, 34], [29, 30]], 'skin');
    tint(head, 'skin', (x, y) => (x > 43 || (x > 40 && y > 30) ? 'shade' : null));
    paste(buf, head, 'deep');

    px(buf, 36, 25, 'shade');
    px(buf, 36, 26, 'shade');
    px(buf, 36, 27, 'shade');
    px(buf, 35, 28, 'deep');
    rect(buf, 28, 27, 3, 1, 'blush');
    rect(buf, 41, 27, 3, 1, 'blush');

    const mouth = MOUTHS[pose.mouth] ?? MOUTHS.closed;
    stamp(buf, mouth, 36 - mouth[0].length / 2, 29, FACE);
    // the beauty spot
    px(buf, 41, 30, 'brownDark');

    const gx = pose.gaze === 'l' ? -1 : (pose.gaze === 'r' ? 1 : 0);
    const gy = pose.gaze === 'u' ? -1 : 0;
    const state = pose.eyes === 'wink' ? 'open' : (pose.eyes ?? 'open');
    [[28, -1, state], [39, 1, pose.eyes === 'wink' ? 'closed' : state]].forEach(([x, lash, lidState]) => {
        eye(buf, x, 21, { state: lidState, gx, gy, iris: 'blue', lash });
        // violet shadow over the lid
        const lid = { half: 21, wide: 19, happy: 20, closed: 21 }[lidState] ?? 20;
        rect(buf, x + 1, lid, 3, 1, 'violet');
    });

    const brow = BROWS[pose.brows] ?? BROWS.flat;
    const lift = pose.brows === 'up' ? -1 : 0;
    stamp(buf, brow, 27, 16 + lift, FACE);
    stamp(buf, brow, 39, 16 + lift - (pose.brows === 'one' ? 2 : 0), FACE, true);

    paste(buf, still(stills, 'front', drawForelock), null);

    const swing = pose.swing ?? 0;
    paste(buf, still(stills, `drops${swing}`, (layer) => {
        earring(layer, 24, 27, swing);
        earring(layer, 46, 27, swing);
    }), null);
}

/** The Hollywood wave across her forehead and the rose behind it. */
function drawForelock(buf) {
    part(buf, (layer) => {
        ellipse(layer, 35.5, 10, 12, 5, 'blonde');
        poly(layer, [[24, 11], [46, 9], [49, 15], [49, 24], [46, 27], [45, 19], [42, 15], [37, 13], [32, 14], [28, 16], [25, 22], [23, 19]], 'blonde');
        capsule(layer, 27, 10, 33, 7, 0.5, 'blondeLight');
        capsule(layer, 34, 7, 43, 9, 0.5, 'blondeLight');
        capsule(layer, 33, 11, 44, 13, 0.4, 'blondeLight');
        capsule(layer, 44, 14, 47, 22, 0.4, 'blondeDark');
        capsule(layer, 31, 12, 26, 17, 0.4, 'blondeDark');
    }, 'goldDark');

    part(buf, (layer) => {
        capsule(layer, 46, 10, 50, 6, 1.2, 'green', 0.4);
        capsule(layer, 46, 12, 51, 13, 1.2, 'greenDark', 0.4);
    }, 'ink');
    part(buf, (layer) => {
        ellipse(layer, 45, 11, 3.6, 3.4, 'red');
        stamp(layer, ['.ddd.', 'd...d', 'd.d.d', '.d.d.'], 43, 9, { d: 'redDark' });
        px(layer, 43, 10, 'redLight');
        px(layer, 44, 9, 'redLight');
    }, 'ink');
}

function puffSleeve(buf, x, y) {
    part(buf, (layer) => {
        ellipse(layer, x, y, 5.5, 4.5, 'white');
        tint(layer, 'white', (cx, cy) => (cy > y + 2 ? 'silver' : null));
        capsule(layer, x - 2, y - 2, x - 3, y + 2, 0.2, 'silver');
        capsule(layer, x + 2, y - 2, x + 2, y + 2, 0.2, 'silver');
    }, 'ink');
    part(buf, (layer) => {
        capsule(layer, x - 3, y + 4, x + 3, y + 4, 0.8, 'velvet');
    }, 'ink');
}

/** An open fan: pivot at (x, y), pointing along `angle` (degrees, -90 = up). */
function fan(buf, x, y, angle, spread = 130, radius = 15) {
    part(buf, (layer) => {
        const blades = 9;
        const rad = (deg) => (deg * Math.PI) / 180;
        for (let i = 0; i < blades; i++) {
            const a0 = rad(angle - spread / 2 + (spread * i) / blades);
            const a1 = rad(angle - spread / 2 + (spread * (i + 1)) / blades);
            const at = (a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
            poly(layer, [at(a0, 4), at(a0, radius), at(a1, radius), at(a1, 4)], i % 2 ? 'velvetDark' : 'ink');
            capsule(layer, ...at(a0, radius - 2), ...at(a1, radius - 2), 0.2, 'gold');
            capsule(layer, x, y, ...at((a0 + a1) / 2, 5), 0.2, 'goldDark');
        }
    }, 'ink');
}

/** All that is left of her: two red heels over the edge of the desk, and a fan calling for air. */
function drawFainted(buf, kick, waft) {
    const behind = createLayer();
    [[27, -5, kick ? 4 : 0], [39, 4, kick ? 0 : 4]].forEach(([x, lean, up]) => {
        part(behind, (layer) => {
            capsule(layer, x, 70, x + lean, 45 - up, 4, 'skin', 2.4);
            capsule(layer, x + 1.8, 66, x + lean + 1, 48 - up, 0.3, 'shade');
        });
        part(behind, (layer) => { // the shoe, its heel in the air
            capsule(layer, x + lean - 1, 42 - up, x + lean + 6, 38 - up, 3, 'velvet', 1.5);
            capsule(layer, x + lean - 2, 40 - up, x + lean - 3, 31 - up, 0.8, 'velvetDark', 0.4);
            capsule(layer, x + lean, 40 - up, x + lean + 4, 38 - up, 0.4, 'velvetLight');
        });
    });
    part(behind, (layer) => { // a froth of petticoat
        for (let i = 0; i < 6; i++) ellipse(layer, 18 + i * 6, 61 + (i % 2), 4, 4, i % 2 ? 'silver' : 'white');
    });
    arm(behind, { shoulder: [63, 84], elbow: [62, 72], hand: [60, 54] }, { sleeve: null, upper: 3.6, lower: 3 });
    fan(behind, 59, 51, waft ? -125 : -75);
    hand(behind, 'fist', 60, 54, { mirror: true, nailColor: 'lip' });
    // she lies behind the desk: nothing of her is in front of it
    for (let y = 0; y < DESK_ROW; y++) for (let x = 0; x < W; x++) buf[y * W + x] = behind[y * W + x];
}

// L is the arm on the viewer's left (nails on show), R holds the fan and the score.
const L = {
    rest: { shoulder: [19, 50], elbow: [12, 64], hand: [24, 62], shape: 'flat' },
    nails: { shoulder: [19, 50], elbow: [11, 58], hand: [22, 44], shape: 'open' },
    lips: { shoulder: [19, 50], elbow: [13, 58], hand: [28, 42], shape: 'open' },
    throwKiss: { shoulder: [19, 49], elbow: [9, 52], hand: [9, 34], shape: 'open' },
    cheek: { shoulder: [19, 50], elbow: [15, 62], hand: [27, 40], shape: 'point' },
    shrug: { shoulder: [19, 50], elbow: [9, 60], hand: [9, 47], shape: 'open' },
    brow: { shoulder: [19, 49], elbow: [8, 40], hand: [26, 19], shape: 'open' },
    ear: { shoulder: [19, 49], elbow: [8, 46], hand: [22, 32], shape: 'open' }
};

const R = {
    rest: { shoulder: [52, 50], elbow: [63, 62], hand: [60, 61], fan: -55, spread: 94, radius: 13 },
    fanA: { shoulder: [52, 50], elbow: [63, 60], hand: [54, 46], fan: -125 },
    fanB: { shoulder: [52, 50], elbow: [63, 60], hand: [54, 47], fan: -95 },
    hide: { shoulder: [52, 50], elbow: [58, 60], hand: [46, 44], fan: -155, spread: 150 },
    card: { shoulder: [52, 50], elbow: [64, 56], hand: [58, 45], shape: 'fist' },
    shrug: { shoulder: [52, 50], elbow: [62, 60], hand: [62, 47], shape: 'open' },
    ear: { shoulder: [52, 49], elbow: [63, 46], hand: [49, 32], shape: 'open' }
};

/**
 * @param {object} pose {eyes, gaze, brows, mouth, left, right, leftFrom, leftT, rightFrom,
 *                       rightT, head: [dx, dy], bob, sway, swing, card, fall, fainted, kick, waft}
 * @returns {{back: Uint8Array, front: Uint8Array, card: {x: number, y: number}|null}}
 */
export function drawSvetlana(pose = {}) {
    const back = createLayer();
    const front = createLayer();
    if (pose.fainted) {
        drawFainted(front, pose.kick, pose.waft);
        return { back, front, card: null };
    }
    const bob = pose.bob ?? 0;
    const [hx, hy] = pose.head ?? [0, 0];

    const sway = pose.sway ?? 0;
    const hair = still(stills, `hair${sway}`, (layer) => backHair(layer, sway));
    paste(back, shift(hair, hx, hy + bob), null);
    paste(back, shift(still(stills, 'torso', drawTorso), 0, bob), null);

    const head = createLayer();
    drawHead(head, pose);
    paste(back, shift(head, hx, hy + bob), null);

    const at = (table, name, from, t) => {
        const to = table[name] ?? table.rest;
        return from && t < 1 ? between(table[from] ?? table.rest, to, t) : to;
    };
    const left = at(L, pose.left, pose.leftFrom, pose.leftT ?? 1);
    const right = at(R, pose.right, pose.rightFrom, pose.rightT ?? 1);
    const bare = { sleeve: null, upper: 3.6, lower: 3 };

    // upper arms, then the puffed sleeves over the shoulders, then forearms and hands
    arm(front, right, { ...bare, only: 'upper' });
    arm(front, left, { ...bare, only: 'upper' });
    puffSleeve(front, 19, 49 + bob);
    puffSleeve(front, 52, 49 + bob);

    let card = null;
    arm(front, right, { ...bare, only: 'fore' });
    if (pose.card) {
        card = { x: 72 - CARD.w - 1, y: Math.round(right.hand[1]) - CARD.h - 8 };
        paddle(front, card.x, card.y);
        hand(front, 'fist', right.hand[0], right.hand[1], { mirror: true, nailColor: 'lip' });
    } else {
        if (right.fan !== undefined) {
            fan(front, right.hand[0] - 1, right.hand[1] - 2, right.fan, right.spread, right.radius);
        }
        hand(front, right.shape ?? 'fist', right.hand[0], right.hand[1], { mirror: true, nailColor: 'lip' });
    }
    arm(front, left, { ...bare, only: 'fore' });
    hand(front, left.shape, left.hand[0], left.hand[1], { nailColor: 'lip' });

    if (!pose.fall) return { back, front, card };
    return { back: keel(back, pose.fall), front: keel(front, pose.fall), card };
}
