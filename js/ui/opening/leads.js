/**
 * The two leads of the opening ceremony, from the side: the master of ceremonies with his mallet,
 * and the lady on the stage, who has an opinion on everything he does. More poses than anybody else has,
 * because they act: what they do when is in script.js.
 *
 * They are built like the figures of shared/athlete/sideSheet.js: 48 px cells, feet on y = 47, looking to
 * the right, a black rim round everything. Drawn in few phases, one picture after the other.
 */
import { WOMEN, DEFAULT_LOOK } from '../../shared/athlete/looks.js';
import { createCell, fillRect, outline, px } from '../../shared/athlete/pixels.js';
import { S, dirndl, drawHead, lederhosen, mallet, mug } from '../../shared/athlete/sideSheet.js';

/** Green waistcoat, golden chain, and a tuft of chamois hair that has been in the family for a while. */
export const MASTER_LOOK = {
    ...DEFAULT_LOOK, id: 'master', name: 'MASTER', shirt: 'plain', hat: null, beard: null,
    top: [[7, 7, 7], [5, 5, 6]], legwear: [[4, 2, 0], [2, 1, 0]], socks: [6, 6, 5], strap: [2, 1, 0], hatColor: [[0, 4, 1], [0, 2, 0]],
    side: { colours: [[0, 3, 1], [0, 2, 1], [5, 3, 1], [7, 7, 5], [7, 3, 2]] } // X1, X2: waistcoat; X3, X4: the tuft
};
/** Plaits round the head, red Dirndl, blue apron. She has been dancing since four o'clock. */
export const MAID_LOOK = {
    ...WOMEN[0], id: 'maid', name: 'MAID', style: 'tucked', hat: null, mouth: 'smile', eyes: null, glasses: null,
    hair: [[7, 5, 1], [5, 3, 0]], top: [[6, 0, 1], [4, 0, 1]], apron: [[1, 4, 7], [0, 2, 5]], socks: [7, 7, 7], accent: [7, 6, 1],
    side: { colours: [[7, 7, 3], [7, 3, 4], [6, 6, 7], [3, 0, 1], [7, 3, 3]] }  // X1: shine on the hair, X2: a kiss, X3: petticoat, X4: folds
};

const ROSY = S.X4 + 1;  // the fifth colour of both: cheeks that are only beginning to

// --- What both of them have ---------------------------------------------------------------------------

/** eyes: 'open' | 'shut' | 'wide' | 'down' | 'up'; mouth: 'smile' | 'o' | 'open' | 'flat' | 'grin'; blush 0 to 2; foam on the lip. */
function drawFace(b, hx, hy, { eyes = 'open', mouth = null, blush = 0, foam = false, brow = false }) {
    if (eyes !== 'open') px(b, hx + 2, hy - 1, S.SKIN);
    if (eyes === 'shut') {
        px(b, hx + 1, hy - 1, S.OUTLINE);
        px(b, hx + 2, hy, S.OUTLINE);
        px(b, hx + 3, hy - 1, S.OUTLINE);
    } else if (eyes === 'wide') {
        fillRect(b, hx + 1, hy - 2, 2, 3, S.WHITE);
        px(b, hx + 2, hy - 1, S.OUTLINE);
        fillRect(b, hx + 1, hy - 3, 2, 1, S.HAIR_SHADE);
    } else if (eyes === 'down') {
        fillRect(b, hx + 1, hy - 1, 2, 1, S.SKIN_SHADE);
        px(b, hx + 2, hy, S.OUTLINE);
    } else if (eyes === 'up') {
        px(b, hx + 2, hy - 1, S.WHITE);
        px(b, hx + 2, hy - 2, S.OUTLINE);
    }
    if (brow) { px(b, hx + 1, hy - 3, S.HAIR_SHADE); px(b, hx + 2, hy - 2, S.HAIR_SHADE); }
    if (mouth && mouth !== 'smile') fillRect(b, hx + 1, hy + 2, 3, 1, S.SKIN);
    if (blush) fillRect(b, hx - (blush > 1 ? 1 : 0), hy + (blush > 1 ? 0 : 1), blush > 1 ? 3 : 2, blush > 1 ? 2 : 1, blush > 1 ? S.LIPS : ROSY);
    if (mouth === 'o') { fillRect(b, hx + 2, hy + 1, 2, 2, S.LIPS); px(b, hx + 3, hy + 2, S.OUTLINE); }
    else if (mouth === 'open') { fillRect(b, hx + 1, hy + 1, 3, 1, S.WHITE); fillRect(b, hx + 1, hy + 2, 3, 1, S.OUTLINE); fillRect(b, hx + 1, hy + 3, 2, 1, S.LIPS); }
    else if (mouth === 'grin') { fillRect(b, hx + 1, hy + 2, 3, 1, S.WHITE); px(b, hx, hy + 1, S.SKIN_SHADE); }
    else if (mouth === 'flat') { fillRect(b, hx + 2, hy + 2, 2, 1, S.TOP_SHADE); px(b, hx + 1, hy + 3, S.SKIN_SHADE); }
    if (foam) { fillRect(b, hx + 1, hy + 1, 4, 1, S.WHITE); px(b, hx + 4, hy + 2, S.WHITE); px(b, hx + 1, hy + 2, S.WHITE); }
}

/** A Mass on its way down: (x, y) is where the lips are, the bottom of it points up and away. */
function drinks(b, x, y, left) {
    fillRect(b, x, y - 5, 9, 7, S.GREY);
    fillRect(b, x + 1, y - 4, 7, 5, S.X4 && left > 0 ? S.BEER : S.WHITE);
    fillRect(b, x + 1, y - 4, 7, Math.max(0, 5 - left), S.WHITE);
    fillRect(b, x + 7, y - 4, 1, 5, S.AMBER);
    fillRect(b, x, y - 5, 2, 7, S.WHITE);
    fillRect(b, x + 3, y - 7, 4, 1, S.GREY); // the handle
    px(b, x + 3, y - 6, S.GREY);
    px(b, x + 6, y - 6, S.GREY);
}
/** The same, held upright and empty: only a little foam is left in it. */
function emptyMug(b, x, y) {
    fillRect(b, x - 3, y, 6, 8, S.GREY);
    fillRect(b, x - 2, y + 1, 4, 6, S.WOOD_DARK);
    fillRect(b, x - 2, y + 5, 4, 2, S.WHITE);
    [[-4, 2], [-5, 3], [-5, 4], [-4, 5]].forEach(([dx, dy]) => px(b, x + dx, y + dy, S.GREY));
}
const spark = (...dots) => (b) => dots.forEach(([x, y, colour]) => px(b, x, y, colour));

// --- The master of ceremonies ------------------------------------------------------------------------------

/** (hx, top) as in HATS of sideSheet.js. The tuft is as wide as a shaving brush, and he is proud of it. */
function finestHat(b, hx, top) {
    [[-6, 2, 2], [-6, 2, 3], [-7, 3, 4], [-7, 3, 5], [-8, 4, 6], [-8, 5, 7]].forEach(([dx, w, up]) => fillRect(b, hx + dx, top - up, w, 1, S.X3));
    [[-8, 7], [-6, 7], [-4, 7], [-8, 8], [-7, 8], [-5, 8], [-4, 8], [-9, 9], [-7, 9], [-6, 9], [-4, 9]].forEach(([dx, up]) => px(b, hx + dx, top - up, S.X4));
    fillRect(b, hx - 6, top, 13, 2, S.HAT_SHADE);
    fillRect(b, hx - 4, top - 5, 8, 5, S.HAT);
    fillRect(b, hx - 3, top - 6, 5, 1, S.HAT);
    fillRect(b, hx - 4, top - 2, 8, 2, S.BEER);
    fillRect(b, hx - 4, top - 1, 8, 1, S.AMBER);
    px(b, hx + 2, top - 5, S.X4);
}

function waistcoat(b, cx, oy) {
    const [tx, ty] = [cx - 4, 23 + oy];
    lederhosen.torso(b, MASTER_LOOK, cx, oy);
    fillRect(b, tx, ty, 9, 8, S.X1);
    fillRect(b, tx, ty, 2, 8, S.X2);
    fillRect(b, tx + 5, ty, 3, 2, S.WHITE);                                    // his shirt front
    px(b, tx + 6, ty + 2, S.WHITE);
    for (const dy of [4, 6]) px(b, tx + 6, ty + dy, S.BEER);                    // buttons
    [[2, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 3], [7, 2], [8, 1]].forEach(([dx, dy]) => px(b, tx + dx, ty + dy, S.BEER)); // the chain...
    fillRect(b, tx + 4, ty + 5, 2, 2, S.AMBER);                                // ...and what hangs from it
    px(b, tx + 4, ty + 5, S.BEER);
    fillRect(b, tx + 9, ty + 4, 1, 4, S.X1);                                   // he has eaten well
    fillRect(b, tx + 3, ty + 10, 3, 2, S.LEAF);                                // embroidery
    px(b, tx + 4, ty + 10, S.LIPS);
}

/**
 * pose: { legs, at: [cx, oy, lean, nod], face, hat: [dx, dy] or null for the usual place, behind, over }. `nod` moves the head down.
 */
function drawMaster(look, pose) {
    const b = createCell();
    const [cx, oy, lean = 0, nod = 0] = pose.at;
    const [hx, hy] = [cx + lean, 18 + oy + nod];
    pose.behind?.forEach((draw) => draw(b, look, lederhosen));
    pose.legs.forEach((points) => lederhosen.leg(b, look, points));
    waistcoat(b, cx, oy);
    drawHead(b, hx, hy, { ...look, style: 'bald' }, 0, 0);
    drawFace(b, hx, hy, { blush: look.blush, ...pose.face });
    if (!pose.face?.foam) { // a moustache with a curl
        fillRect(b, hx + 1, hy + 1, 5, 1, S.HAIR);
        px(b, hx + 6, hy, S.HAIR);
        px(b, hx, hy + 2, S.HAIR);
    }
    const [dx, dy] = pose.hat ?? [0, 0];
    if (!look.hatless) finestHat(b, hx + dx, hy - 4 + dy);
    pose.over.forEach((draw) => draw(b, look, lederhosen));
    return outline(b, S.OUTLINE);
}

const sleeve = (...points) => (b, look, body) => body.arm(b, look, points);
const hammer = (...args) => (b) => mallet(b, ...args);
const stein = (...args) => (b) => mug(b, ...args);

/** Where the mallet has just been. */
const swish = (b) => { for (let a = -2.9; a < -0.6; a += 0.05) for (const r of [17, 19, 21]) px(b, 25 + Math.cos(a) * r, 27 + Math.sin(a) * r, r === 19 ? S.BEER : S.WHITE); };
/** The near shoulder, if the arm is behind the back. */
const shoulder = (x, y) => (b) => { fillRect(b, x - 1, y - 1, 3, 3, S.TOP); px(b, x + 1, y + 1, S.TOP_SHADE); };

const STANDS = [[21, 36, 21, 41, 20, 47], [25, 36, 26, 41, 27, 47]];
const WIDE = [[21, 36, 17, 41, 16, 47], [25, 36, 30, 41, 31, 47]];
/** Knees up, toes out: the step of somebody whom a whole tent is looking at. */
const MARCH = [
    { legs: [[22, 36, 18, 41, 14, 46], [25, 36, 29, 41, 31, 47]], oy: 0 },
    { legs: [[23, 35, 23, 41, 22, 47], [25, 34, 31, 36, 29, 42]], oy: -1 },
    { legs: [[24, 36, 29, 41, 31, 47], [22, 36, 18, 41, 14, 46]], oy: 0 },
    { legs: [[25, 34, 31, 36, 29, 42], [23, 35, 23, 41, 22, 47]], oy: -1 }
];
const STAIRS = [
    { legs: [[21, 35, 19, 41, 18, 47], [25, 34, 31, 36, 30, 42]], oy: 0 },
    { legs: [[22, 35, 22, 41, 21, 47], [25, 34, 28, 39, 28, 45]], oy: -1 },
    { legs: [[25, 34, 31, 36, 30, 42], [21, 35, 19, 41, 18, 47]], oy: 0 },
    { legs: [[25, 34, 28, 39, 28, 45], [22, 35, 22, 41, 21, 47]], oy: -1 }
];
/** The mallet over the shoulder, held at the chest. */
const shouldered = (oy) => ({ behind: [hammer(26, 28 + oy, -2.62, 14)], hand: sleeve(27, 24 + oy, 30, 28 + oy, 27, 28 + oy) });

/** One, two, three, and the same with the other foot; in Bavaria it goes round, but at this time of day it only sways. */
const WALTZ = [
    { legs: [[22, 36, 19, 41, 17, 47], [25, 36, 28, 41, 30, 47]], oy: 1 },
    { legs: [[22, 35, 21, 41, 20, 47], [25, 35, 27, 41, 28, 47]], oy: 0 },
    { legs: [[23, 35, 22, 41, 22, 47], [25, 35, 26, 41, 26, 47]], oy: -1 },
    { legs: [[22, 36, 20, 41, 19, 47], [25, 36, 29, 41, 32, 47]], oy: 1 },
    { legs: [[22, 35, 22, 41, 21, 47], [25, 35, 28, 41, 29, 47]], oy: 0 },
    { legs: [[23, 35, 23, 41, 23, 47], [25, 35, 26, 41, 27, 47]], oy: -1 }
];

const MASTER_POSES = [
    ...MARCH.map(({ legs, oy }, i) => ({
        name: `march_${i}`, ms: 180, legs, at: [24, oy, 1], face: { mouth: 'grin' }, behind: shouldered(oy).behind,
        over: [sleeve(21, 24 + oy, [17, 19, 23, 20][i], 29 + oy, [14, 18, 27, 21][i], 31 + oy), shouldered(oy).hand]
    })),
    // the hat goes up to the people, and what is below it is not what it was
    ...MARCH.map(({ legs, oy }, i) => ({
        name: `greet_${i}`, ms: 180, legs, at: [24, oy, 1], face: { eyes: 'shut', mouth: 'grin' }, hat: [6, -2], behind: shouldered(oy).behind,
        over: [shouldered(oy).hand, sleeve(28, 24 + oy, 36, 22 + oy, 36, 15 + oy)]
    })),
    // there was something on this head when he lay down
    ...[0, 1].map((n, i) => ({
        name: `misses_${i}`, ms: 190, legs: STANDS, at: [24, 0, 0], face: { eyes: 'up', mouth: 'flat' }, behind: shouldered(0).behind,
        over: [shouldered(0).hand, sleeve(21, 24, 17, 20, 21 + n * 2, 13)]
    })),
    // the same without going anywhere: to the people, and to a cow
    ...[0, -1].map((oy, i) => ({
        name: `salute_${i}`, ms: 420, legs: STANDS, at: [24, oy, 1 + i, i], face: { eyes: 'shut', mouth: 'grin' }, hat: [6, -2 - i], behind: shouldered(oy).behind,
        over: [shouldered(oy).hand, sleeve(28, 24 + oy, 36, 22 + oy, 36, 15 + oy)]
    })),
    ...STAIRS.map(({ legs, oy }, i) => ({
        name: `climb_${i}`, ms: 180, legs, at: [24, oy, 2], face: { mouth: i % 2 ? 'o' : 'grin' }, behind: shouldered(oy).behind,
        over: [sleeve(21, 24 + oy, [18, 20, 23, 20][i], 29 + oy, [17, 20, 27, 21][i], 32 + oy), shouldered(oy).hand]
    })),
    // both hands on the handle, and a deep breath
    ...[0, -1].map((oy, i) => ({
        name: `stand_${i}`, ms: 420, legs: STANDS, at: [24, oy, 0], face: { mouth: i ? 'o' : 'grin' },
        over: [sleeve(20, 24 + oy, 21, 29 + oy, 28, 29), hammer(31, 28, 1.571, 15), sleeve(27, 24 + oy, 32, 27 + oy, 31, 29)]
    })),
    // he spits into his hands
    ...[0, 1].map((n, i) => ({
        name: `spit_${i}`, ms: 150, legs: WIDE, at: [23, 1, 1, 1], face: { eyes: 'down', mouth: 'o' }, behind: [hammer(16, 34, 1.75, 9)],
        over: [sleeve(20, 25, 24, 29, 30 + n, 27 - n), sleeve(26, 25, 29, 30, 31 - n, 25 + n), spark([31, 22 + n * 2, S.WHITE], [30, 21 + n, S.X4])]
    })),
    // back it goes, further, and there it trembles
    { name: 'lift', ms: 160, legs: WIDE, at: [24, 0, 0], face: { mouth: 'flat', brow: true },
        over: [hammer(25, 29, -0.9, 13), sleeve(20, 24, 20, 29, 25, 30), sleeve(27, 24, 30, 28, 27, 29)] },
    { name: 'wind', ms: 160, legs: WIDE, at: [23, 1, -1], face: { mouth: 'flat', brow: true }, behind: [hammer(16, 15, -2.3, 11), sleeve(20, 25, 14, 22, 16, 15), sleeve(23, 25, 18, 20, 17, 16)],
        over: [shoulder(24, 25)] },
    { name: 'tremble_0', ms: 90, legs: [[21, 36, 16, 41, 15, 47], [25, 35, 31, 39, 31, 45]], at: [22, 1, -2], face: { eyes: 'wide', mouth: 'grin', brow: true }, behind: [hammer(15, 18, -2.85, 9), sleeve(19, 25, 12, 25, 14, 18), sleeve(22, 25, 16, 22, 15, 19)],
        over: [shoulder(23, 25)] },
    { name: 'tremble_1', ms: 90, legs: [[21, 36, 16, 41, 15, 47], [25, 35, 31, 39, 31, 45]], at: [22, 1, -2], face: { eyes: 'wide', mouth: 'grin', brow: true }, hat: [0, -1], behind: [hammer(15, 17, -2.92, 9), sleeve(19, 25, 12, 24, 14, 17), sleeve(22, 25, 16, 21, 15, 18)],
        over: [shoulder(23, 25)] },
    // everything he has
    { name: 'strike_0', ms: 60, legs: [[21, 37, 15, 42, 12, 47], [27, 37, 31, 41, 32, 47]], at: [25, 1, 3], face: { eyes: 'shut', mouth: 'open' }, hat: [-1, -2], behind: [swish],
        over: [sleeve(22, 25, 27, 24, 31, 25), hammer(31, 25, -0.35, 11), sleeve(28, 25, 32, 24, 32, 25)] },
    { name: 'strike_1', ms: 240, legs: [[21, 38, 14, 42, 11, 47], [28, 38, 33, 41, 33, 47]], at: [26, 3, 3, 1], face: { eyes: 'shut', mouth: 'flat', brow: true }, hat: [-2, -3],
        over: [sleeve(23, 27, 27, 30, 31, 29), hammer(30, 29, 0.16, 11), sleeve(29, 27, 33, 29, 32, 29), spark([43, 20, S.WHITE], [45, 23, S.BEER], [41, 18, S.BEER], [45, 34, S.WHITE], [43, 37, S.BEER])] },
    // it has bounced, and it has found his toes
    { name: 'miss_0', ms: 130, legs: STANDS, at: [23, 0, -2], face: { eyes: 'wide', mouth: 'o' }, hat: [-1, -3],
        over: [sleeve(20, 24, 24, 20, 29, 17), hammer(29, 17, -1.05, 12), sleeve(26, 24, 30, 20, 30, 17)] },
    ...[0, -3].map((oy, i) => ({
        name: `miss_${i + 1}`, ms: 130, legs: [[22, 36 + oy, 22, 41 + oy, 21, 47 + oy], [25, 35 + oy, 31, 34 + oy, 32, 40 + oy]], at: [23, oy, 1, 1], face: { eyes: 'shut', mouth: 'open' }, hat: [i ? 1 : -1, i ? -1 : -2],
        over: [sleeve(20, 24 + oy, 25, 30 + oy, 31, 37 + oy), sleeve(26, 24 + oy, 34, 28 + oy, 34, 36 + oy), hammer(36, 45, 0.02, 5), spark([38, 38 + oy, S.LIPS], [39, 35 + oy, S.BEER], [37, 33 + oy, S.LIPS], [40, 38 + oy, S.BEER])]
    })),
    // it hits him in the face, and he likes it
    ...[0, 1].map((n, i) => ({
        name: `soak_${i}`, ms: 110, legs: WIDE, at: [23, n, -2], face: { eyes: 'shut', mouth: 'open' }, hat: [-2, -1 - n],
        over: [sleeve(20, 24 + n, 16, 28, 17, 33 - n), sleeve(26, 24 + n, 32, 23, 33, 17 + n), spark([31, 12 + n, S.WHITE], [33, 14 - n, S.BEER], [29, 9 + n, S.X4], [35, 11, S.WHITE], [31, 20 + n, S.BEER], [28, 7 + n, S.WHITE])]
    })),
    ...[0, -1].map((oy, i) => ({
        name: `cheer_${i}`, ms: 220, legs: STANDS.map(([hx, hy, ...rest]) => [hx, hy + oy, ...rest]), at: [24, oy, 0], face: { mouth: 'open', eyes: i ? 'shut' : 'open' }, hat: [0, -i],
        over: [sleeve(20, 24 + oy, 16, 28 + oy, 19, 32 + oy), stein(37, 12 + oy, i), sleeve(28, 24 + oy, 33, 25 + oy, 34, 18 + oy)]
    })),
    // my gold
    ...[0, 1].map((n, i) => ({
        name: `admire_${i}`, ms: 480, legs: STANDS, at: [24, 0, 1], face: { eyes: 'wide', mouth: 'grin' },
        over: [sleeve(20, 24, 23, 29, 33, 27 - n), stein(36, 17 - n, i), sleeve(27, 24, 31, 28, 34, 25 - n)]
    })),
    ...[3, 2].map((left, i) => ({
        name: `sip_${i}`, ms: 300, legs: STANDS, at: [24, 0, -1], face: { eyes: 'shut' }, hat: [-2, 0],
        over: [sleeve(20, 24, 18, 29, 20, 32), (b) => drinks(b, 28, 19, left), sleeve(27, 24, 34, 25, 34, 20)]
    })),
    // my heart: the hand on it, and the Mass forgotten
    ...[0, 1].map((n, i) => ({
        name: `gaze_${i}`, ms: 520, legs: STANDS, at: [24, 0, 1 + n], face: { mouth: 'grin', eyes: 'open' },
        over: [sleeve(20, 24, 18, 29, 17, 33), stein(16, 30, n), sleeve(27, 24, 31, 28, 26, 27), ...(n ? [spark([11, 33, S.BEER], [10, 37, S.BEER], [12, 41, S.X4])] : [])] // it drips
    })),
    ...[0, 1].map((n, i) => ({
        name: `bow_${i}`, ms: 460, legs: STANDS, at: [24, n, 2, n], face: { mouth: 'grin', eyes: 'shut' }, hat: [7, 1 + n * 3],
        over: [sleeve(20, 24 + n, 18, 29, 17, 33), stein(16, 30, 0), sleeve(27, 24 + n, 34, 27 + n, 33, 20 + n * 3)]
    })),
    ...[0, 1].map((n, i) => ({
        name: `puzzled_${i}`, ms: 170, legs: STANDS, at: [24, 0, 0], face: { eyes: 'up', mouth: 'flat' }, hat: [-3, 0],
        over: [sleeve(20, 24, 18, 29, 17, 33), stein(16, 30, 0), sleeve(27, 24, 34, 22, 28 + n, 15 - n)]
    })),
    // where is it?
    ...[0, 1].map((n, i) => ({
        name: `empty_${i}`, ms: 420, legs: STANDS, at: [24, 0, 1, 1], face: { eyes: i ? 'wide' : 'down', mouth: 'o' }, hat: [0, -n],
        over: [sleeve(20, 24, 24, 29, 31, 29 - n), sleeve(27, 24, 31, 28, 34, 27 - n)]
    })),
    // the last dance (ui/prizegiving/): he lets go of it, for the first time since four o'clock, and does not know what to do with his hands
    { name: 'puts_0', ms: 450, legs: STANDS, at: [24, 0, 2], face: { eyes: 'open', mouth: 'flat' }, over: [sleeve(20, 24, 26, 25, 34, 19), stein(38, 13, 0), sleeve(27, 24, 32, 24, 36, 18)] },
    { name: 'puts_1', ms: 600, legs: STANDS, at: [24, 0, 1], face: { eyes: 'wide', mouth: 'o' }, over: [sleeve(20, 24, 26, 26, 33, 22), sleeve(27, 24, 32, 26, 36, 21)] },
    ...[0, 1].map((n, i) => ({
        name: `asks_${i}`, ms: 420, legs: STANDS, at: [24, n, 2, n], face: { mouth: 'grin', eyes: 'shut' }, hat: [7, 1 + n * 3],
        over: [sleeve(20, 24 + n, 18, 29, 21, 33), sleeve(27, 24 + n, 34, 27 + n, 33, 20 + n * 3)]
    })),
    ...WALTZ.map(({ legs, oy }, i) => ({
        name: `dance_${i}`, ms: 217, legs, at: [24, oy, 1], face: { mouth: 'grin', eyes: 'shut' }, behind: [sleeve(22, 24 + oy, 29, 22 + oy, 35, 18 + oy)],
        over: [sleeve(27, 24 + oy, 33, 29 + oy, 41, 28 + oy)]
    }))
];

// --- The lady ----------------------------------------------------------------------------------------------------

/** A long plait down her back that is never quite where she is, and a wreath from the meadow behind the car park. */
function maidsHair(b, hx, hy, blows = 0) {
    fillRect(b, hx - 4, hy - 5, 7, 2, S.HAIR);
    fillRect(b, hx - 4, hy - 3, 2, 6, S.HAIR);
    fillRect(b, hx - 1, hy - 3, 4, 1, S.HAIR);
    px(b, hx + 3, hy - 4, S.HAIR);
    px(b, hx - 1, hy - 5, S.X1);
    px(b, hx - 2, hy - 2, S.HAIR_SHADE);
    for (let i = 0; i < 12; i++) {
        const x = hx - 6 - Math.round((i / 11) ** 1.5 * (2 + blows * 5));
        fillRect(b, x + (i % 3 === 1 ? 1 : 0), hy + 1 + i - (blows > 0 ? Math.round(i * 0.35 * blows) : 0), i % 3 === 2 ? 2 : 3, 1, i % 3 === 2 ? S.HAIR_SHADE : i % 3 ? S.HAIR : S.X1);
    }
    const [ex, ey] = [hx - 8 - Math.round(blows * 5), hy + 13 - (blows > 0 ? Math.round(4 * blows) : 0)];
    fillRect(b, ex, ey, 3, 1, S.APRON); // a ribbon
    fillRect(b, ex, ey + 1, 2, 2, S.HAIR);
    wreath(b, hx, hy);
}
function wreath(b, hx, hy, w = 8) {
    fillRect(b, hx - 4, hy - 5, w, 1, S.LEAF);
    fillRect(b, hx - 3, hy - 6, w - 2, 1, S.LEAF);
    [[-4, -6, S.WHITE], [-1, -7, S.LIPS], [2, -6, S.BEER], ...(w > 8 ? [[4, -5, S.WHITE]] : [])].forEach(([dx, dy, colour], i) => {
        fillRect(b, hx + dx, hy + dy, 2, 2, colour);
        if (i !== 2) px(b, hx + dx + 1, hy + dy + 1, i ? S.TOP_SHADE : S.BEER);
    });
}

/** `flare`: how far the skirt stands out, `swing`: to which side its hem goes. */
function dress(b, cx, oy, { flare = 0, swing = 0, seen = 'side' }) {
    const ty = 23 + oy;
    fillRect(b, cx - 3, ty, 7, 3, S.WHITE);
    if (seen === 'side') {
        fillRect(b, cx, ty, 3, 2, S.SKIN);
        px(b, cx + 2, ty, S.X4); // a velvet ribbon
    } else if (seen === 'front') fillRect(b, cx - 1, ty, 3, 2, S.SKIN);
    fillRect(b, cx - 3, ty + 2, 7, 6, S.TOP);
    if (seen === 'side') {
        fillRect(b, cx - 3, ty + 2, 2, 6, S.TOP_SHADE);
        fillRect(b, cx + 4, ty + 3, 1, 3, S.TOP);
    }
    if (seen !== 'back') [[1, 3], [2, 4], [1, 5], [2, 6]].forEach(([dx, dy]) => px(b, cx + dx - (seen === 'front' ? 1 : 0), ty + dy, S.BEER));
    const rows = 10;
    for (let dy = 0; dy < rows; dy++) {
        const y = ty + 8 + Math.round(dy * (flare > 1 ? 0.8 : 1));
        const p = dy / (rows - 1);
        const half = 3.5 + p * (4.5 + flare * 4);
        const middle = cx + swing * p * 2;
        const [from, to] = [Math.round(middle - half), Math.round(middle + half)];
        const hem = dy === rows - 1;
        fillRect(b, from, y, to - from + 1, 1, hem ? S.TOP_SHADE : S.TOP);
        fillRect(b, from, y, 2, 1, S.TOP_SHADE);
        if (!hem && dy > 2) px(b, Math.round(middle - half * 0.45), y, S.X4);
        if (seen === 'back') {
            if (dy < 6) { px(b, cx - 1 - (dy >> 1), y, S.APRON); px(b, cx + 1 + (dy >> 1), y, S.APRON); } // the bow
            if (dy === 0) fillRect(b, cx - 3, y, 7, 2, S.APRON);
        } else if (dy < rows - 2) {
            const [left, right] = seen === 'front' ? [middle - half * 0.55, middle + half * 0.55] : [middle - 1, middle + half - 1];
            fillRect(b, left, y, Math.round(right) - Math.round(left) + 1, 1, S.APRON);
            px(b, left, y, S.APRON_SHADE);
            if (dy > 1 && dy % 3 === 0) px(b, (left + right) / 2 + 1, y, S.X3);
        }
    }
    if (seen === 'side') { // tied at the back
        fillRect(b, cx - 5, ty + 8, 2, 2, S.APRON);
        px(b, cx - 6 - Math.max(0, swing), ty + 10, S.APRON);
        px(b, cx - 5 - Math.max(0, swing), ty + 11, S.APRON_SHADE);
    }
    // lace below the hem
    const bottom = 3.5 + 4.5 + flare * 4 - 1;
    for (let x = Math.round(cx + swing * 2 - bottom); x <= Math.round(cx + swing * 2 + bottom); x++) fillRect(b, x, ty + (flare > 1 ? 16 : 18), 1, flare > 1 ? 2 : 1, x % 2 ? S.WHITE : S.X3);
}

/** pose: like the master's, and skirt: { flare, swing, seen }. */
function drawMaid(look, pose) {
    const b = createCell();
    const [cx, oy, lean = 0, nod = 0] = pose.at;
    const [hx, hy] = [cx + lean, 18 + oy + nod];
    const { seen = 'side' } = pose.skirt ?? {};
    pose.behind?.forEach((draw) => draw(b, look, dirndl));
    pose.legs.forEach((points) => dirndl.leg(b, look, points));
    dress(b, cx, oy, pose.skirt ?? {});
    if (seen === 'side') {
        drawHead(b, hx, hy, look, 0, 0);
        maidsHair(b, hx, hy, pose.blows);
        drawFace(b, hx, hy, pose.face ?? {});
        px(b, hx - 1, hy + 2, S.BEER); // an earring
    } else {
        fillRect(b, hx - 1, hy + 3, 3, 2, S.SKIN_SHADE);
        fillRect(b, hx - 3, hy - 3, 7, 7, seen === 'front' ? S.SKIN : S.HAIR);
        fillRect(b, hx - 4, hy - 5, 9, 2, S.HAIR);
        for (const dx of [-4, 4]) fillRect(b, hx + dx, hy - 3, 1, 6, S.HAIR);
        if (seen === 'front') {
            for (const dx of [-2, 2]) { px(b, hx + dx, hy, S.OUTLINE); px(b, hx + dx + Math.sign(dx), hy + 1, S.LIPS); }
            fillRect(b, hx - 1, hy + 2, 3, 1, S.WHITE);
            px(b, hx, hy - 3, S.HAIR);
        } else fillRect(b, hx, hy - 3, 1, 6, S.HAIR_SHADE);
        const side = seen === 'front' ? -1 : 1; // the plait flies out
        for (let i = 0; i < 9; i++) fillRect(b, hx + side * (4 + i), hy + 3 - Math.round(i * 0.25), 1, 3, i % 3 === 2 ? S.HAIR_SHADE : S.HAIR);
        fillRect(b, hx + side * 13, hy + 1, 1, 3, S.APRON);
        wreath(b, hx, hy, 9);
    }
    pose.over.forEach((draw) => draw(b, look, dirndl));
    return outline(b, S.OUTLINE);
}

const HEELS = [[23, 38, 23, 42, 22, 47], [25, 38, 26, 42, 27, 47]];
const TOES = [[23, 38, 23, 42, 23, 46], [25, 38, 26, 42, 26, 46]];
const WALK = [
    { legs: [[23, 38, 20, 42, 18, 46], [25, 38, 28, 42, 30, 47]], oy: 0, swing: -0.5 },
    { legs: [[23, 37, 23, 42, 21, 46], [25, 37, 25, 42, 25, 47]], oy: -1, swing: 0 },
    { legs: [[25, 38, 28, 42, 30, 47], [23, 38, 20, 42, 18, 46]], oy: 0, swing: 0.5 },
    { legs: [[25, 37, 25, 42, 25, 47], [23, 37, 23, 42, 21, 46]], oy: -1, swing: 0 }
];
/** Lace, held at one corner; it has its own mind. */
const kerchief = (x, y, n) => (b) => {
    fillRect(b, x, y - 4, 4, 4, S.WHITE);
    fillRect(b, x + (n ? 2 : -2), y - 6, 4, 3, S.WHITE);
    px(b, x + (n ? 6 : -3), y - 5, S.X3);
    px(b, x + 2, y - 3, S.X3);
};

/** Velvet, with a tassel, and on it gold, silver and bronze. (x, y) is its upper left corner. */
const cushion = (x, y) => (b) => {
    fillRect(b, x, y, 13, 3, S.TOP);
    fillRect(b, x + 1, y - 1, 11, 1, S.TOP);
    fillRect(b, x, y + 3, 13, 1, S.X4);
    px(b, x - 1, y + 3, S.BEER);
    px(b, x + 13, y + 3, S.BEER);
    [[1, S.AMBER], [5, S.BEER], [9, S.WHITE]].forEach(([dx, metal]) => {
        fillRect(b, x + dx, y - 3, 3, 3, metal);
        px(b, x + dx + 1, y - 2, metal === S.BEER ? S.WHITE : S.BEER);
    });
};

const MAID_POSES = [
    ...[0, 1].map((n, i) => ({
        name: `stand_${i}`, ms: 520, legs: HEELS, at: [24, 0, 0], skirt: { swing: n * 0.5 }, face: {},
        over: [sleeve(21, 24, 21, 29, 26, 31 - n), sleeve(27, 24, 30, 28, 27, 31 - n)]
    })),
    // is everything where it should be?
    ...[0, 1].map((n, i) => ({
        name: `tidy_${i}`, ms: 260, legs: HEELS, at: [24, 0, 1, 1], skirt: { swing: n - 0.5 }, face: { eyes: 'down' },
        over: [sleeve(21, 24, 20, 29, 22 + n, 34), sleeve(27, 24, 30, 29, 29 - n, 35)]
    })),
    // here! here I am!
    ...[0, 1, 0, 1].map((n, i) => ({
        name: `wave_${i}`, ms: 170, legs: i > 1 ? TOES : HEELS, at: [24, i > 1 ? -1 : 0, 1], skirt: { swing: n ? 1 : -1 }, blows: n, face: { mouth: 'grin' },
        over: [sleeve(21, 24, 17, 28, 20, 31), kerchief(32 + n * 3, 16, n), sleeve(27, 24, 34, 26, 33 + n * 2, 18)]
    })),
    // as her grandmother has taught her
    ...[0, 1].map((n, i) => ({
        name: `curtsy_${i}`, ms: 240, legs: [[22, 39 + n, 18, 43, 17, 46], [25, 39 + n, 29, 43, 27, 47]], at: [24, 1 + n * 2, 1, n * 2], skirt: { flare: 0.7 + n * 0.3 }, face: { eyes: 'shut' },
        over: [sleeve(21, 25 + n * 2, 16, 29 + n * 2, 14, 35 + n), sleeve(27, 25 + n * 2, 32, 29 + n * 2, 34, 35 + n)]
    })),
    ...[0, 1].map((n, i) => ({
        name: `tense_${i}`, ms: 130, legs: [[23, 38, 24, 42, 22, 47], [25, 38, 25, 42, 27, 47]], at: [24, n, 1], skirt: { flare: -0.15 }, face: { eyes: 'wide', mouth: 'o' },
        over: [sleeve(21, 23 + n, 22, 28 + n, 28, 23 + n), sleeve(27, 23 + n, 31, 27 + n, 29, 22 + n)]
    })),
    // she cannot look; one eye can
    ...[0, 1].map((n, i) => ({
        name: `peek_${i}`, ms: 260, legs: HEELS, at: [24, 1, 0, 1], skirt: {}, face: { eyes: 'open', mouth: 'o' },
        over: [sleeve(21, 25, 22, 29, 25, 19), sleeve(27, 25, 32, 26, 28, 18 + n * 3)]
    })),
    // in the air, both feet
    ...[0, 1].map((n, i) => ({
        name: `jump_${i}`, ms: 150, legs: n ? [[23, 34, 20, 38, 17, 42], [25, 34, 28, 38, 26, 43]] : [[23, 38, 21, 43, 21, 47], [25, 38, 28, 43, 26, 47]], at: [24, n ? -4 : 1, 0], skirt: { flare: n ? 0.8 : 0.2 }, blows: n, face: { eyes: 'shut', mouth: 'open' },
        over: n ? [sleeve(21, 20, 15, 18, 16, 11), sleeve(27, 20, 33, 18, 32, 11)] : [sleeve(21, 25, 23, 29, 29, 26), sleeve(27, 25, 32, 29, 30, 25)]
    })),
    ...[0, 1].map((n, i) => ({
        name: `clap_${i}`, ms: 180, legs: n ? TOES : HEELS, at: [24, -n, 1], skirt: { swing: n ? 0.6 : -0.6 }, face: { mouth: 'grin' },
        over: n ? [sleeve(21, 23, 24, 27, 30, 22), sleeve(27, 23, 32, 26, 31, 21), spark([33, 17, S.WHITE], [35, 20, S.BEER], [30, 16, S.BEER])] : [sleeve(21, 24, 22, 29, 27, 26), sleeve(27, 24, 34, 27, 35, 21)]
    })),
    // round she goes: side, front, side, back
    { name: 'twirl_0', ms: 110, legs: TOES, at: [24, -1, 0], skirt: { flare: 1.2, swing: -1 }, blows: 1, face: { eyes: 'shut', mouth: 'grin' }, over: [sleeve(21, 23, 16, 19, 20, 11), sleeve(27, 23, 33, 25, 37, 22)] },
    { name: 'twirl_1', ms: 110, legs: TOES, at: [24, -1, 0], skirt: { flare: 1.7, seen: 'front' }, over: [sleeve(21, 23, 15, 21, 12, 16), sleeve(27, 23, 33, 21, 36, 16)] },
    { name: 'twirl_2', ms: 110, legs: TOES, at: [24, -1, 0], skirt: { flare: 1.7, seen: 'back' }, over: [sleeve(21, 23, 15, 22, 12, 18), sleeve(27, 23, 33, 20, 35, 14)] },
    // well?
    ...[0, 1].map((n, i) => ({
        name: `flirt_${i}`, ms: 420, legs: [[23, 38, 23, 42, 22, 47], [25, 38, 28, 42, 28, 46]], at: [24, 0, n], skirt: { swing: n ? 1 : -0.6 }, face: { eyes: n ? 'shut' : 'open', blush: 1 },
        over: [sleeve(21, 24, 16, 28, 20, 31), sleeve(27, 24, 32, 26, 29 + n, 21)]
    })),
    ...[0, 1].map((n, i) => ({
        name: `kiss_${i}`, ms: 300, legs: HEELS, at: [24, 0, 1 + n], skirt: { swing: 0.4 }, face: { eyes: 'shut', mouth: n ? 'o' : null, blush: 1 },
        over: [sleeve(21, 24, 16, 28, 20, 31), n ? sleeve(27, 24, 33, 25, 38, 21) : sleeve(27, 24, 32, 26, 29, 21), ...(n ? [spark([41, 18, S.X2], [43, 18, S.X2], [41, 19, S.X2], [42, 19, S.X2], [43, 19, S.X2], [42, 20, S.X2])] : [])]
    })),
    // that again. The foot says what she thinks
    ...[0, 1].map((n, i) => ({
        name: `huff_${i}`, ms: 200, legs: [[23, 38, 23, 42, 22, 47], [25, 38, 28, 42, 30, 47 - n * 2]], at: [24, 0, 0], skirt: {}, face: { mouth: 'flat', brow: true },
        over: [sleeve(21, 24, 16, 27, 20, 31), sleeve(27, 24, 32, 27, 28, 31)]
    })),
    ...WALK.map(({ legs, oy, swing }, i) => ({
        name: `walk_${i}`, ms: 130, legs, at: [24, oy, 1], skirt: { swing, flare: 0.1 }, face: { mouth: 'flat', brow: true },
        over: [sleeve(21, 24 + oy, 18, 28 + oy, [15, 19, 25, 19][i], 32 + oy), sleeve(27, 24 + oy, 30, 28 + oy, [33, 29, 24, 29][i], 31 + oy)]
    })),
    ...WALK.map(({ legs, oy, swing }, i) => ({ // and back again, with nothing on her conscience
        name: `strut_${i}`, ms: 150, legs, at: [24, oy, 0], skirt: { swing: swing * 2, flare: 0.2 }, blows: i % 2 * 0.6, face: { mouth: 'grin', eyes: i % 2 ? 'shut' : 'open' },
        over: [sleeve(21, 24 + oy, 16, 28 + oy, 20, 31 + oy), (b) => emptyMug(b, [35, 34, 33, 34][i], 26 + oy), sleeve(27, 24 + oy, 30, 29 + oy, [33, 32, 31, 32][i], 31 + oy)]
    })),
    // the prize-giving (ui/prizegiving/): three medals on a velvet cushion, and nobody else may carry them
    ...WALK.map(({ legs, oy, swing }, i) => ({
        name: `carry_${i}`, ms: 170, legs, at: [24, oy, 0], skirt: { swing, flare: 0.1 }, face: { mouth: 'grin', eyes: i === 3 ? 'shut' : 'open' },
        over: [cushion(30, 27 + oy), sleeve(21, 24 + oy, 24, 29 + oy, 31, 31 + oy), sleeve(27, 24 + oy, 29, 29 + oy, 35, 31 + oy)]
    })),
    ...[0, 1].map((n, i) => ({
        name: `present_${i}`, ms: 520, legs: HEELS, at: [24, 0, n], skirt: { swing: n * 0.4 }, face: { mouth: 'grin', eyes: n ? 'down' : 'open' },
        over: [cushion(30, 26 - n), sleeve(21, 24, 24, 29, 31, 30 - n), sleeve(27, 24, 29, 29, 35, 30 - n)]
    })),
    ...WALTZ.map(({ oy }, i) => ({ // an arm on his shoulder, and her head as well
        name: `dance_${i}`, ms: 217, legs: oy < 0 ? TOES : HEELS, at: [24, oy, 2, 1], skirt: { swing: [-0.8, -0.3, 0.3, 0.8, 0.3, -0.3][i], flare: 0.15 }, face: { eyes: 'shut', blush: 1 },
        over: [sleeve(21, 24 + oy, 28, 22 + oy, 33, 18 + oy), sleeve(27, 24 + oy, 34, 23 + oy, 40, 23 + oy)]
    })),
    { name: 'grab_0', ms: 300, legs: WALK[0].legs, at: [24, 0, 2], skirt: { swing: -0.5 }, face: { mouth: 'grin', brow: true },
        over: [sleeve(21, 24, 25, 29, 33, 27), sleeve(27, 24, 32, 29, 38, 24)] },
    // so this is how it is done
    ...[4, 2, 0].map((left, i) => ({
        name: `drink_${i}`, ms: 420, legs: i === 2 ? TOES : HEELS, at: [24, i === 2 ? -1 : 0, -1 - (i > 1 ? 1 : 0)], skirt: { swing: 0.3 * i }, face: { eyes: 'shut' },
        over: [sleeve(21, 24, 25, 28, 33, 24), (b) => drinks(b, 27, 19 - (i > 1 ? 1 : 0), left), sleeve(27, 24, 34, 26, 34, 20)]
    })),
    ...[0, 1].map((n, i) => ({
        name: `ahh_${i}`, ms: 420, legs: HEELS, at: [24, 0, 0], skirt: { swing: n ? 0.6 : -0.3 }, face: { eyes: n ? 'shut' : 'open', mouth: 'grin', foam: true },
        over: [sleeve(21, 24, 16, 28, 20, 31), (b) => emptyMug(b, 36, 21 - n), sleeve(27, 24, 31, 28, 34, 26 - n)]
    }))
];

// --- Sheets ---------------------------------------------------------------------------------------------------------

/** 'march_0' to 'march_3' are the animation 'march'. */
const tagsOf = (poses) => {
    const tags = [];
    poses.forEach(({ name }, i) => {
        const word = name.replace(/_\d+$/, '');
        if (tags.at(-1)?.[0] === word) tags.at(-1)[2] = i;
        else tags.push([word, i, i]);
    });
    return tags;
};
const cast = (look, poses, draw) => ({ look, poses, draw, tags: tagsOf(poses) });
export const MASTER = cast(MASTER_LOOK, MASTER_POSES, drawMaster);
/** Somebody has taken his hat while he was asleep. */
export const HATLESS = cast({ ...MASTER_LOOK, id: 'master-hatless', hatless: true }, MASTER_POSES, drawMaster);
export const MAID = cast(MAID_LOOK, MAID_POSES, drawMaid);
