// Clara, the sporty one: red ponytail, sweatband, club jacket, a whistle round her neck
// and a clipboard full of split times.

import { capsule, createLayer, ellipse, part, paste, poly, px, rect, shift, stamp, still, tint } from './pixels.js';
import { arm, between, hand, paddle, CARD } from './limbs.js';
import { eye } from './face.js';

const FACE = { n: 'lip', w: 'white', r: 'redDark', L: 'redLight', d: 'shade', p: 'deep', b: 'gingerDark' };

const MOUTHS = {
    closed: ['.nnnn.', '..dd..'],
    smile: ['n....n', '.nnnn.'],
    grin: ['nnnnnnnn', '.nwwwwn.', '..nnnn..'],
    talk: ['.nnnn.', 'nrrrrn', '.nnnn.'],
    laugh: ['nnnnnnnn', 'nwwwwwwn', '.nrrrrn.', '.nrLLrn.', '..nnnn..'],
    oh: ['.nn.', 'nrrn', 'nrrn', '.nn.'],
    frown: ['.nnnn.', 'n....n'],
    tongue: ['nnnnnn', '.nLLn.', '..nn..']
};

// left brow, mirrored for the right one
const BROWS = {
    flat: ['.bbbbb', 'bb....'],
    angry: ['bbb...', '..bbbb'],
    sad: ['...bbb', 'bbbb..']
};

const MIRRORX = (x) => 71 - x;
const stills = new Map(); // the parts of her that never change

function ponytail(buf, sway) {
    part(buf, (layer) => {
        capsule(layer, 42, 9, 52, 9, 4, 'ginger', 6);
        capsule(layer, 52, 9, 56 + sway, 22, 6, 'ginger', 5);
        capsule(layer, 56 + sway, 22, 55 + sway * 2, 34, 5, 'ginger', 3);
        capsule(layer, 55 + sway * 2, 34, 50 + sway * 2, 41, 3, 'ginger', 0.8);
        capsule(layer, 48, 7, 56 + sway, 14, 0.4, 'gingerLight');
        capsule(layer, 57 + sway, 18, 58 + sway, 28, 0.4, 'gingerLight');
        capsule(layer, 51, 12, 53 + sway, 26, 0.4, 'gingerDark');
        capsule(layer, 53 + sway, 28, 52 + sway * 2, 37, 0.4, 'gingerDark');
    });
}

function drawTorso(buf, blowing = false) {
    // neck first, the collar sits over it
    part(buf, (layer) => {
        rect(layer, 32, 33, 8, 10, 'skin');
        rect(layer, 32, 34, 8, 3, 'shade');
    }, 'deep');
    part(buf, (layer) => {
        poly(layer, [[30, 39], [41, 39], [49, 42], [55, 46], [56, 53], [52, 72], [19, 72], [15, 53], [16, 46], [22, 42]], 'green');
        tint(layer, 'green', (x) => (x > 48 || x < 22 ? 'greenDark' : null));
        // racing stripes over the shoulders
        [(x) => x, MIRRORX].forEach((m) => {
            capsule(layer, m(29), 42, m(18), 47, 0.3, 'white');
            capsule(layer, m(29), 45, m(18), 50, 0.3, 'white');
        });
    });
    part(buf, (layer) => {
        poly(layer, [[31, 39], [40, 39], [35.5, 49]], 'white');
        poly(layer, [[32, 39], [39, 39], [35.5, 43]], 'skin');
    }, null);
    part(buf, (layer) => {
        poly(layer, [[30, 37], [33, 40], [35, 49], [27, 43], [28, 39]], 'white');
        poly(layer, [[41, 37], [38, 40], [36, 49], [44, 43], [43, 39]], 'white');
        capsule(layer, 29, 41, 33, 46, 0.3, 'greenLight');
        capsule(layer, 42, 41, 38, 46, 0.3, 'greenLight');
    }, 'greenDark');
    for (let y = 50; y < 66; y++) px(buf, 35, y, y % 2 ? 'silver' : 'greenDark');
    // the whistle on its red cord; now and then it is where it belongs
    if (blowing) {
        capsule(buf, 32, 40, 34, 36, 0.2, 'red');
        capsule(buf, 40, 40, 38, 36, 0.2, 'red');
        return;
    }
    capsule(buf, 32, 40, 35, 53, 0.2, 'red');
    capsule(buf, 39, 40, 36, 53, 0.2, 'red');
    part(buf, (layer) => {
        rect(layer, 33, 54, 6, 4, 'silver');
        rect(layer, 38, 54, 3, 2, 'silver');
        rect(layer, 34, 55, 2, 2, 'slate');
        px(layer, 33, 54, 'white');
    });
}

function drawHead(buf, pose) {
    const head = createLayer();
    ellipse(head, 35.5, 22, 10, 11, 'skin');
    poly(head, [[26, 24], [45, 24], [43, 31], [39, 35], [32, 35], [28, 31]], 'skin');
    tint(head, 'skin', (x, y) => (x > 43 || (x > 40 && y > 31) ? 'shade' : null));
    part(buf, (layer) => {
        ellipse(layer, 24.5, 24, 1.5, 3, 'skin');
        ellipse(layer, 46.5, 24, 1.5, 3, 'skin');
    });
    paste(buf, head);
    px(buf, 24, 28, 'gold');
    px(buf, 47, 28, 'gold');

    // nose, freckles, a little colour in the cheeks
    px(buf, 36, 25, 'shade');
    px(buf, 36, 26, 'shade');
    px(buf, 36, 27, 'shade');
    px(buf, 35, 28, 'deep');
    px(buf, 36, 28, 'shade');
    [[28, 27], [30, 28], [32, 27], [39, 27], [41, 28], [43, 27]].forEach(([x, y]) => px(buf, x, y, 'deep'));
    rect(buf, 27, 28, 3, 1, 'blush');
    rect(buf, 42, 28, 3, 1, 'blush');

    const mouth = MOUTHS[pose.mouth] ?? MOUTHS.smile;
    stamp(buf, mouth, 36 - mouth[0].length / 2, 30, FACE);

    if (pose.blow) {
        part(buf, (layer) => {
            rect(layer, 33, 31, 5, 2, 'silver');
            ellipse(layer, 39, 33.5, 2.6, 2.2, 'silver');
            rect(layer, 39, 33, 2, 2, 'slate');
            px(layer, 37, 32, 'white');
        });
        rect(buf, 26, 29, 4, 2, 'blush'); // it takes some breath
        rect(buf, 42, 29, 4, 2, 'blush');
    }

    const gx = pose.gaze === 'l' ? -1 : (pose.gaze === 'r' ? 1 : 0);
    const gy = pose.gaze === 'u' ? -1 : 0;
    const state = pose.eyes === 'wink' ? 'closed' : (pose.eyes ?? 'open');
    eye(buf, 28, 22, { state, gx, gy, iris: 'green', lash: -1 });
    eye(buf, 39, 22, { state: pose.eyes === 'wink' ? 'open' : state, gx, gy, iris: 'green', lash: 1 });

    const brow = BROWS[pose.brows] ?? BROWS.flat;
    const lift = pose.brows === 'up' ? -1 : 0;
    stamp(buf, brow, 27, 19 + lift, FACE);
    stamp(buf, brow, 39, 19 + lift - (pose.brows === 'one' ? 1 : 0), FACE, true);

    // hair over the forehead, then the sweatband that holds it
    part(buf, (layer) => {
        ellipse(layer, 35.5, 12, 11.5, 6, 'ginger');
        poly(layer, [[24, 14], [47, 14], [47, 17], [43, 15], [38, 16], [33, 15], [29, 18], [25, 21], [24, 18]], 'ginger');
        capsule(layer, 25, 16, 24, 28, 1.4, 'ginger', 0.4);
        capsule(layer, 46, 16, 47, 23, 1.2, 'ginger', 0.4);
        capsule(layer, 30, 8, 40, 7, 0.4, 'gingerLight');
        capsule(layer, 27, 11, 33, 9, 0.4, 'gingerLight');
        capsule(layer, 42, 9, 45, 13, 0.4, 'gingerDark');
    }, 'gingerDark');
    part(buf, (layer) => {
        poly(layer, [[24, 13], [30, 11], [41, 11], [47, 13], [47, 16], [41, 14], [30, 14], [24, 16]], 'white');
        poly(layer, [[24, 14], [30, 12], [41, 12], [47, 14], [47, 15], [41, 13], [30, 13], [24, 15]], 'blue');
    });
    part(buf, (layer) => {
        ellipse(layer, 44, 8, 2.2, 2.2, 'blue');
        px(layer, 43, 7, 'sky');
    });
}

function clipboard(buf, x, y) {
    part(buf, (layer) => {
        rect(layer, x, y + 1, 15, 17, 'brownLight');
        rect(layer, x + 2, y + 3, 11, 13, 'white');
        [6, 9, 12].forEach((dy) => {
            rect(layer, x + 3, y + dy, 2, 1, 'green');
            rect(layer, x + 6, y + dy, 6, 1, 'grey');
        });
        rect(layer, x + 4, y, 7, 3, 'silver');
        px(layer, x + 7, y + 1, 'slate');
    });
}

/** The referee's card, in the hand at (x, y). */
function booking(buf, x, y, colour) {
    part(buf, (layer) => {
        rect(layer, x - 4, y - 18, 9, 13, colour);
        rect(layer, x - 4, y - 18, 9, 1, colour === 'red' ? 'redLight' : 'white');
        rect(layer, x - 4, y - 18, 1, 13, colour === 'red' ? 'redLight' : 'white');
    });
}

function pen(buf, x, y) {
    part(buf, (layer) => {
        capsule(layer, x, y, x + 7, y - 6, 0.7, 'blue');
        px(layer, x - 1, y + 1, 'ink');
        px(layer, x + 7, y - 7, 'silver');
    });
}

// L is the arm on the viewer's left (it writes and holds up the card), R has the clipboard.
const L = {
    rest: { shoulder: [19, 48], elbow: [12, 62], hand: [24, 63], shape: 'flat' },
    pen: { shoulder: [19, 47], elbow: [11, 60], hand: [33, 56], shape: 'fist', pen: true },
    penTap: { shoulder: [19, 47], elbow: [11, 60], hand: [33, 59], shape: 'fist', pen: true },
    chin: { shoulder: [19, 47], elbow: [17, 61], hand: [30, 43], shape: 'point' },
    card: { shoulder: [19, 46], elbow: [8, 53], hand: [13, 45], shape: 'fist' },
    cheer: { shoulder: [19, 45], elbow: [8, 37], hand: [12, 22], shape: 'fist' },
    thumb: { shoulder: [19, 47], elbow: [10, 57], hand: [18, 49], shape: 'thumb' },
    nose: { shoulder: [19, 47], elbow: [14, 56], hand: [31, 35], shape: 'fist' },
    face: { shoulder: [19, 47], elbow: [17, 61], hand: [30, 30], shape: 'open' },
    read: { shoulder: [19, 47], elbow: [14, 60], hand: [27, 52], shape: 'fist' },
    book: { shoulder: [19, 45], elbow: [8, 40], hand: [13, 27], shape: 'fist' }
};

const R = {
    rest: { shoulder: [52, 48], elbow: [62, 61], hand: [59, 61], board: [46, 49] },
    hold: { shoulder: [52, 48], elbow: [61, 62], hand: [52, 58], board: [37, 45] },
    read: { shoulder: [52, 48], elbow: [60, 60], hand: [46, 52], board: [29, 38] },
    cheer: { shoulder: [52, 45], elbow: [63, 37], hand: [59, 22], shape: 'fist' },
    nose: { shoulder: [52, 47], elbow: [58, 56], hand: [40, 35], shape: 'fist' }
};

/**
 * @param {object} pose {eyes, gaze, brows, mouth, left, right, leftFrom, leftT, rightFrom,
 *                       rightT, head: [dx, dy], bob, sway, card, blow, booking}
 * @returns {{back: Uint8Array, front: Uint8Array, card: {x: number, y: number}|null}}
 */
export function drawClara(pose = {}) {
    const back = createLayer();
    const front = createLayer();
    const bob = pose.bob ?? 0;
    const [hx, hy] = pose.head ?? [0, 0];

    const sway = pose.sway ?? 0;
    const tail = still(stills, `tail${sway}`, (layer) => ponytail(layer, sway));
    paste(back, shift(tail, hx, hy + bob), null);
    const torso = still(stills, `torso${Boolean(pose.blow)}`, (layer) => drawTorso(layer, pose.blow));
    paste(back, shift(torso, 0, bob), null);

    const head = createLayer();
    drawHead(head, pose);
    paste(back, shift(head, hx, hy + bob), null);

    const at = (table, name, from, t) => {
        const to = table[name] ?? table.rest;
        return from && t < 1 ? between(table[from] ?? table.rest, to, t) : to;
    };
    const left = at(L, pose.left, pose.leftFrom, pose.leftT ?? 1);
    const right = at(R, pose.right, pose.rightFrom, pose.rightT ?? 1);
    const jacket = {
        sleeve: 'green',
        pattern: (x, y) => ((x + y) % 9 === 0 ? 'greenLight' : null),
        cuff: 'white',
        upper: 4.6,
        lower: 3.3
    };

    arm(front, right, jacket);
    if (right.board) {
        const [x, y] = right.board;
        clipboard(front, Math.round(x), Math.round(y));
        hand(front, 'fist', right.hand[0], right.hand[1], { mirror: true });
    } else {
        hand(front, right.shape, right.hand[0], right.hand[1], { mirror: true });
    }

    let card = null;
    arm(front, left, jacket);
    if (pose.card) {
        card = { x: 0, y: Math.round(left.hand[1]) - CARD.h - 8 };
        paddle(front, card.x, card.y);
        hand(front, left.shape, left.hand[0], left.hand[1]);
    } else {
        if (pose.booking) booking(front, Math.round(left.hand[0]), Math.round(left.hand[1]), pose.booking);
        if (left.pen) pen(front, Math.round(left.hand[0]) - 1, Math.round(left.hand[1]) - 2);
        hand(front, left.shape, left.hand[0], left.hand[1]);
    }

    const lift = pose.lift ?? 0;
    if (!lift) return { back, front, card };
    return { back: shift(back, 0, -lift), front: shift(front, 0, -lift), card: card && { ...card, y: card.y - lift } };
}
