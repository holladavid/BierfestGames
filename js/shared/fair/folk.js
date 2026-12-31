import { GRANDPA_LOOK, WAITRESS_LOOK, getLook, man, woman } from '../athlete/looks.js';
import { CELL } from '../athlete/pixels.js';
import { athleteSheet } from '../athlete/sheet.js';
import { arm, describe, drawPose, stein } from '../athlete/sideSheet.js';

// Everybody at the fair from the side: whoever runs, and whoever stands in the way or beside it. The same bodies
// as in the opening, with poses for an evening like this. Feet at the bottom of the cell, all look to the right.

const FOOT = { x: 24, y: 47 };

// --- Poses ------------------------------------------------------------------------------------------------
// legs: [hip, knee, foot]; at: [middle, down, head forward, hat]; under / over: before and after the body

const RUN = [
    { legs: [[22, 36, 16, 40, 10, 43], [26, 36, 31, 39, 34, 46]], at: [24, 1, 2], sway: -1, under: [arm(22, 25, 17, 28, 13, 25)], over: [arm(26, 25, 29, 29, 34, 26)] },
    { legs: [[23, 34, 19, 40, 14, 42], [25, 34, 28, 40, 27, 47]], at: [24, -1, 2], sway: 0, under: [arm(22, 23, 19, 28, 17, 30)], over: [arm(26, 23, 27, 28, 31, 27)] },
    { legs: [[25, 36, 19, 40, 13, 43], [23, 36, 30, 39, 33, 46]], at: [24, 1, 2], sway: -1, under: [arm(26, 25, 31, 28, 34, 25)], over: [arm(23, 25, 18, 29, 14, 26)] },
    { legs: [[25, 34, 27, 39, 25, 44], [23, 34, 24, 41, 22, 47]], at: [24, -1, 2], sway: 1, under: [arm(26, 23, 28, 28, 31, 27)], over: [arm(23, 23, 20, 28, 21, 31)] }
];
const JOG = [
    { legs: [[23, 36, 20, 41, 16, 45], [25, 36, 28, 41, 29, 47]], at: [24, 0, 0], sway: 0, under: [arm(22, 24, 19, 28, 20, 30)], over: [arm(26, 24, 26, 29, 30, 29)] },
    { legs: [[23, 35, 22, 41, 20, 46], [25, 35, 26, 41, 25, 47]], at: [24, -1, 0], sway: 1, under: [arm(22, 23, 20, 28, 22, 30)], over: [arm(26, 23, 25, 28, 29, 29)] },
    { legs: [[25, 36, 21, 41, 17, 45], [23, 36, 27, 41, 29, 47]], at: [24, 0, 0], sway: 0, under: [arm(26, 24, 27, 28, 30, 28)], over: [arm(23, 24, 20, 28, 21, 31)] },
    { legs: [[25, 35, 25, 41, 24, 46], [23, 35, 23, 41, 21, 47]], at: [24, -1, 0], sway: -1, under: [arm(26, 23, 26, 28, 29, 28)], over: [arm(23, 23, 21, 28, 23, 30)] }
];
/** What a wheat beer does to somebody: only from the knees down there is still anything that runs. */
const PINCH = [
    { legs: [[23, 36, 23, 41, 16, 44], [25, 36, 26, 41, 31, 47]], at: [24, 1, 1], sway: -1, under: [arm(22, 25, 20, 30, 24, 33)], over: [arm(26, 25, 29, 30, 25, 33)] },
    { legs: [[23, 35, 24, 41, 20, 46], [25, 35, 26, 41, 26, 47]], at: [24, 0, 1], sway: 0, under: [arm(22, 24, 20, 29, 24, 32)], over: [arm(26, 24, 29, 29, 25, 32)] },
    { legs: [[25, 36, 25, 41, 18, 44], [23, 36, 24, 41, 30, 47]], at: [24, 1, 1], sway: 1, under: [arm(22, 25, 20, 30, 24, 33)], over: [arm(26, 25, 29, 30, 25, 33)] },
    { legs: [[25, 35, 26, 41, 23, 46], [23, 35, 24, 41, 24, 47]], at: [24, 0, 1], sway: 0, under: [arm(22, 24, 20, 29, 24, 32)], over: [arm(26, 24, 29, 29, 25, 32)] }
];

/** Knees bent and head down: under a tray, or because of the stitch in the side. */
const low = (pose, more) => ({ ...pose, legs: pose.legs.map(([hx, hy, kx, ky, fx, fy]) => [hx, hy + 4, kx + 2, ky + 1, fx, fy]), at: [pose.at[0], pose.at[1] + 5, 5, 0], ...more });

const RUNNER = {
    ...Object.fromEntries(RUN.map((pose, i) => [`run_${i}`, pose])),
    ...Object.fromEntries(JOG.map((pose, i) => [`jog_${i}`, pose])),
    ...Object.fromEntries(PINCH.map((pose, i) => [`pinch_${i}`, pose])),
    squirm_0: { legs: [[22, 37, 26, 41, 28, 47], [26, 37, 23, 41, 20, 47]], at: [24, 1, 0], sway: 1, under: [arm(22, 25, 20, 30, 24, 33)], over: [arm(26, 25, 29, 30, 25, 33)] },
    squirm_1: { legs: [[22, 35, 26, 40, 28, 45], [26, 35, 23, 40, 20, 45]], at: [24, -1, 1], sway: -1, under: [arm(22, 23, 20, 28, 24, 31)], over: [arm(26, 23, 29, 28, 25, 31)] },
    ...Object.fromEntries(JOG.map((pose, i) => [`duck_${i}`, low(pose, {})])),
    ...Object.fromEntries([0, 1].map((i) => [`stitch_${i}`, low(JOG[i * 2], { at: [24, 2 + i, 3, 0], over: [arm(26, 26 + i, 21, 31 + i, 24, 34 + i)] })])),
    set_0: { legs: [[21, 39, 15, 41, 11, 46], [25, 39, 32, 40, 30, 47]], at: [24, 4, 5], sway: 0, under: [arm(23, 28, 18, 31, 15, 28)], over: [arm(26, 28, 31, 32, 34, 29)] },
    up_0: { legs: [[21, 34, 14, 36, 8, 39], [26, 34, 33, 35, 38, 38]], at: [24, -2, 2], sway: -1, under: [arm(22, 22, 17, 19, 12, 20)], over: [arm(26, 22, 32, 20, 36, 15)] },
    up_1: { legs: [[21, 34, 17, 39, 11, 41], [26, 34, 32, 37, 34, 43]], at: [24, -1, 2], sway: 1, under: [arm(22, 23, 17, 22, 13, 24)], over: [arm(26, 23, 32, 23, 36, 20)] },
    land_0: { legs: [[21, 39, 16, 42, 17, 47], [26, 39, 32, 41, 31, 47]], at: [24, 5, 3], sway: 0, under: [arm(22, 29, 16, 30, 13, 34)], over: [arm(26, 29, 32, 31, 36, 34)] },
    trip_0: { legs: [[21, 37, 14, 39, 8, 42], [26, 37, 26, 42, 21, 47]], at: [26, 2, 5, -1], sway: 1, under: [arm(24, 26, 28, 20, 34, 18)], over: [arm(28, 26, 34, 27, 39, 23)] },
    trip_1: { legs: [[21, 39, 14, 38, 8, 35], [24, 39, 18, 43, 12, 46]], at: [27, 6, 7, -3], sway: -1, under: [arm(25, 30, 32, 26, 38, 27)], over: [arm(29, 30, 35, 33, 41, 32)] },
    flat_0: { turned: 'down', legs: [[22, 36, 20, 41, 19, 47], [26, 36, 27, 41, 28, 46]], at: [24, 0, 1], sway: 0, under: [arm(22, 24, 21, 18, 22, 11)], over: [arm(27, 24, 30, 18, 30, 11)] },
    back_0: { turned: 'up', legs: [[22, 36, 21, 41, 20, 47], [26, 36, 28, 40, 27, 46]], at: [24, 0, 0], sway: 0, under: [], over: [arm(25, 24, 29, 28, 26, 31)] },
    back_1: { turned: 'up', legs: [[22, 36, 21, 41, 20, 47], [26, 36, 28, 40, 27, 46]], at: [24, 0, 0], sway: 0, under: [], over: [arm(25, 24, 30, 28, 27, 31)] },
    dizzy_0: { legs: [[22, 37, 18, 42, 17, 47], [26, 37, 30, 42, 31, 47]], at: [24, 1, -2, -1], sway: 1, under: [arm(22, 25, 17, 25, 13, 21)], over: [arm(27, 25, 31, 27, 35, 24)] },
    dizzy_1: { legs: [[22, 37, 18, 42, 17, 47], [26, 37, 30, 42, 31, 47]], at: [24, 1, 2, 0], sway: -1, under: [arm(22, 25, 17, 27, 13, 26)], over: [arm(27, 25, 31, 24, 35, 28)] },
    // what comes with the tricks: on a cow, on a tailwind, asleep, with a message for the whole valley, and head first
    ride_0: { legs: [[23, 36, 29, 38, 27, 45], [25, 36, 31, 39, 29, 46]], at: [24, 0, 1], sway: -1, under: [arm(23, 24, 28, 28, 34, 27)], over: [arm(26, 24, 30, 29, 35, 28)] },
    ride_1: { legs: [[23, 35, 29, 37, 26, 44], [25, 35, 31, 38, 28, 45]], at: [24, -2, 0], sway: 1, under: [arm(23, 22, 28, 26, 34, 26)], over: [arm(26, 22, 30, 27, 35, 27)] },
    fly_0: { turned: 'down', legs: [[22, 36, 20, 41, 17, 46], [26, 36, 27, 41, 29, 47]], at: [24, 0, 1], sway: 1, under: [arm(22, 24, 18, 29, 17, 35)], over: [arm(26, 24, 29, 30, 30, 36)] },
    fly_1: { turned: 'down', legs: [[22, 36, 21, 41, 20, 47], [26, 36, 28, 41, 31, 46]], at: [24, 0, 1], sway: -1, under: [arm(22, 24, 18, 30, 16, 35)], over: [arm(26, 24, 30, 29, 32, 34)] },
    ...Object.fromEntries(JOG.map((pose, i) => [`dream_${i}`, { ...pose, at: [24, pose.at[1] + 1, 3, 0], under: [arm(22, 25, 21, 31, 22, 35)], over: [arm(26, 25, 29, 30, 34, 27)] }])),
    ...Object.fromEntries(RUN.map((pose, i) => [`yodel_${i}`, { ...pose, at: [24, pose.at[1], 0, 0], under: [arm(23, 24, 29, 26, 31, 21)], over: [arm(26, 24, 32, 26, 32, 21)] }])),
    bang_0: { legs: [[21, 36, 18, 41, 16, 47], [25, 36, 29, 41, 30, 47]], at: [22, 1, -4, -1], sway: 1, under: [arm(20, 25, 15, 28, 17, 33)], over: [arm(24, 25, 20, 30, 23, 34)] },
    bang_1: { legs: [[19, 40, 15, 43, 12, 47], [23, 40, 29, 42, 25, 47]], at: [28, 13, 11, 1], sway: -1, under: [arm(25, 37, 19, 33, 22, 28)], over: [arm(28, 37, 21, 35, 23, 30)] },
    strong_0: { legs: [[21, 36, 17, 41, 16, 47], [26, 36, 30, 41, 31, 47]], at: [24, 0, 0], sway: 0, under: [arm(22, 24, 15, 23, 16, 16)], over: [arm(27, 24, 34, 23, 32, 16)] },
    strong_1: { legs: [[21, 36, 17, 41, 16, 47], [26, 36, 30, 41, 31, 47]], at: [24, -1, 0], sway: 1, under: [arm(22, 23, 14, 21, 17, 14)], over: [arm(27, 23, 35, 21, 32, 14)] },
    win_0: { legs: [[21, 36, 20, 41, 19, 47], [26, 36, 27, 41, 29, 47]], at: [24, 0, 0], sway: 0, under: [arm(22, 24, 17, 19, 18, 12)], over: [arm(27, 24, 32, 19, 31, 12)] },
    win_1: { legs: [[21, 34, 17, 38, 18, 43], [26, 34, 31, 38, 30, 43]], at: [24, -2, 0], sway: 1, under: [arm(22, 22, 16, 18, 15, 11)], over: [arm(27, 22, 33, 18, 34, 11)] }
};

const STAND = [[21, 36, 21, 41, 20, 47], [26, 36, 26, 41, 27, 47]];
const FOLK = {
    stand_0: { legs: STAND, at: [24, 0, 0], sway: 0, under: [arm(22, 24, 18, 29, 19, 33)], over: [arm(26, 24, 29, 29, 27, 32)] },
    stand_1: { legs: STAND, at: [24, 1, 0], sway: 0, under: [arm(22, 25, 18, 30, 19, 34)], over: [arm(26, 25, 29, 30, 27, 33)] },
    hold_0: { legs: STAND, at: [24, 0, 0], sway: 0, under: [arm(22, 24, 18, 29, 19, 33)], over: [stein(34, 23, 0), arm(26, 24, 28, 29, 32, 28)] },
    hold_1: { legs: STAND, at: [24, 1, 0], sway: 0, under: [arm(22, 25, 18, 30, 19, 34)], over: [stein(34, 23, 0), arm(26, 25, 28, 30, 32, 28)] },
    drink_0: { legs: STAND, at: [24, 0, -2, -1], sway: 0, under: [arm(22, 24, 18, 29, 19, 33)], over: [stein(31, 14, 0), arm(26, 24, 31, 25, 32, 19)] },
    cheer_0: { legs: STAND, at: [24, 0, 0], sway: 0, under: [arm(22, 24, 16, 20, 17, 13)], over: [stein(35, 8, 0), arm(27, 24, 32, 20, 33, 14)] },
    cheer_1: { legs: [[21, 35, 20, 40, 19, 47], [26, 35, 28, 40, 28, 47]], at: [24, -1, 0], sway: 1, under: [arm(22, 23, 16, 18, 16, 11)], over: [stein(35, 6, 1), arm(27, 23, 32, 18, 33, 12)] },
    pour_0: { legs: STAND, at: [24, 0, 1], sway: 0, under: [arm(23, 24, 29, 20, 34, 13)], over: [arm(26, 24, 32, 22, 36, 14)] },
    pour_1: { legs: STAND, at: [24, 0, 1], sway: 0, under: [arm(23, 24, 29, 19, 34, 12)], over: [arm(26, 24, 32, 21, 36, 13)] },
    clap_0: { legs: STAND, at: [24, 0, 1], sway: 0, under: [arm(23, 24, 27, 28, 32, 26)], over: [arm(26, 24, 28, 28, 32, 23)] },
    clap_1: { legs: STAND, at: [24, 0, 1], sway: 0, under: [arm(23, 24, 27, 29, 33, 29)], over: [arm(26, 24, 29, 25, 33, 20)] },
    sway_0: { legs: STAND, at: [23, 0, -2, -1], sway: 1, under: [arm(21, 24, 16, 25, 12, 26)], over: [stein(34, 20, 0), arm(26, 24, 29, 28, 32, 25)] },
    sway_1: { legs: STAND, at: [24, 0, 0], sway: 0, under: [arm(22, 24, 17, 25, 13, 24)], over: [stein(35, 18, 0), arm(26, 24, 30, 27, 33, 23)] },
    sway_2: { legs: STAND, at: [25, 0, 2], sway: -1, under: [arm(23, 24, 18, 24, 14, 22)], over: [stein(36, 17, 1), arm(27, 24, 32, 26, 34, 22)] },
    ...Object.fromEntries(JOG.map((pose, i) => [`walk_${i}`, { ...pose, legs: pose.legs.map((leg) => [...leg.slice(0, 5), Math.min(47, leg[5] + 1)]) }])),
    pull_0: { legs: [[21, 38, 15, 42, 10, 47], [25, 38, 30, 41, 29, 47]], at: [23, 3, -3], sway: 1, under: [arm(22, 27, 28, 30, 34, 31)], over: [arm(26, 27, 31, 31, 37, 31)] },
    pull_1: { legs: [[21, 38, 14, 42, 9, 47], [25, 38, 29, 41, 28, 47]], at: [22, 4, -4], sway: 0, under: [arm(21, 28, 27, 31, 33, 31)], over: [arm(25, 28, 30, 32, 36, 31)] },
    hang_0: { legs: [[22, 36, 17, 40, 13, 43], [26, 36, 31, 40, 29, 46]], at: [24, 0, 0], sway: 1, under: [arm(22, 24, 23, 16, 24, 8)], over: [arm(26, 24, 27, 16, 25, 9)] }, // on to a rope, and not letting go
    hang_1: { legs: [[22, 36, 19, 41, 20, 47], [26, 36, 32, 38, 34, 43]], at: [24, 0, 1], sway: -1, under: [arm(22, 24, 22, 16, 24, 8)], over: [arm(26, 24, 28, 16, 25, 9)] },
    sleep_0: { turned: 'up', legs: [[22, 36, 21, 41, 20, 47], [26, 36, 28, 40, 27, 46]], at: [24, 0, 0], sway: 0, under: [], over: [arm(25, 24, 29, 28, 26, 31)] },
    sleep_1: { turned: 'up', legs: [[22, 36, 21, 41, 20, 47], [26, 36, 28, 40, 27, 46]], at: [24, 0, 0], sway: 0, under: [], over: [arm(25, 24, 30, 28, 27, 31)] }
};

/** Lying down is standing, turned by a quarter: on the belly ('down') or on the back ('up'), the head to the right. */
function draw(look, pose) {
    const cell = drawPose(look, pose);
    if (!pose.turned) return cell;
    const lies = new Uint8Array(CELL * CELL);
    let lowest = 0;
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) if (cell[y * CELL + x]) lowest = Math.max(lowest, pose.turned === 'down' ? x : CELL - 1 - x);
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
        const down = (pose.turned === 'down' ? x : CELL - 1 - x) + CELL - 1 - lowest;
        if (cell[y * CELL + x] && down >= 0) lies[down * CELL + CELL - 1 - y] = cell[y * CELL + x];
    }
    return lies;
}

const job = (key, poses) => {
    const list = Object.entries(poses).map(([name, pose]) => ({ name, ms: 100, ...pose }));
    return { key, poses: list, draw, data: describe(list, []) };
};
const JOBS = { runner: job('runner', RUNNER), folk: job('folk', FOLK) };
export const POSES = { runner: Object.keys(RUNNER), folk: Object.keys(FOLK) };

function drawSprite(ctx, look, kind, pose, x, y, { flip = false, shown = CELL } = {}) {
    const { image, data } = athleteSheet(look, JOBS[kind] ?? null);
    const { x: sx, y: sy } = data.frames[pose].frame;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y) - FOOT.y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(image, sx, sy, CELL, shown, -FOOT.x, 0, CELL, shown);
    ctx.restore();
}

/** px that somebody lies higher than others: he lies on his chair. */
export const LIES_HIGHER = { sepp: 10 };

/** Where the middle of the face is in a pose of the runner, from the middle of the feet. */
export const faceOf = (pose) => { if (!RUNNER[pose]) return { x: 1, y: -29 }; const [cx, oy, lean = 0] = RUNNER[pose].at; return RUNNER[pose].turned ? { x: 47 - 18 - FOOT.x, y: -8 } : { x: cx + lean - FOOT.x, y: 18 + oy - FOOT.y }; };

/** A contestant, in the poses of a runner or of any guest; (x, y) is the middle of the feet. Whoever has a mallet in their hands comes from the sheet of the opening. */
export const drawRunner = (ctx, lookId, pose, x, y, o) => drawSprite(ctx, getLook(lookId), RUNNER[pose] ? 'runner' : FOLK[pose] ? 'folk' : 'mallet', pose, x, y, o);
/** Somebody from the village; `shown`: so many rows from the hat downwards, for whoever stands behind a counter. */
export const drawFolk = (ctx, look, pose, x, y, o) => drawSprite(ctx, look, RUNNER[pose] ? 'runner' : 'folk', pose, x, y, o);

// --- Who has come tonight -------------------------------------------------------------------------------------

export const GUESTS = [
    man('g_farmer', '', { shirt: 'check', top: 'royalBlue', hair: 'grey', hat: 'alpine', hatColor: [[4, 3, 1], [2, 1, 0]], beard: 'full', build: 'barrel', girth: 1 }),
    woman('g_scarf', '', { top: 'loden', apron: 'white', hair: 'grey', style: 'tucked', hat: 'scarf', hatColor: [[6, 1, 1], [4, 0, 0]], build: 'barrel' }),
    man('g_baker', '', { top: 'white', hair: 'blond', beard: 'moustache', legwear: 'tan', build: 'barrel', girth: 1 }),
    woman('g_blonde', '', { top: 'royalBlue', apron: 'yellow', hair: 'blond', style: 'braids' }),
    man('g_hiker', '', { shirt: 'check', top: 'red', hair: 'chestnut', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]], build: 'beanpole' }),
    woman('g_dark', '', { skin: 'dark', top: 'yellow', apron: 'red', hair: 'black', style: 'bun' }),
    man('g_uncle', '', { shirt: 'jacket', top: 'loden', hair: 'white', style: 'bald', beard: 'moustache', glasses: 'thick' }),
    woman('g_aunt', '', { top: 'purple', apron: 'white', hair: 'lilac', style: 'curlers', glasses: 'thick', build: 'halfPint' }),
    man('g_band', '', { shirt: 'jacket', top: 'royalBlue', hair: 'black', hat: 'alpine', hatColor: [[1, 1, 5], [0, 0, 3]], beard: 'moustache', legwear: 'black' }),
    man('g_tan', '', { skin: 'tan', shirt: 'check', top: 'green', hair: 'black', style: 'curls', legwear: 'black' }),
    woman('g_red', '', { top: 'green', apron: 'black', hair: 'ginger', style: 'loose' }),
    man('g_long', '', { top: 'orange', hair: 'brown', style: 'long', build: 'beanpole', legwear: 'black' }),
    woman('g_bob', '', { top: 'pink', apron: 'white', hair: 'chestnut', style: 'bob' }),
    man('g_bald', '', { top: 'skyBlue', hair: 'brown', style: 'bald', beard: 'full', build: 'barrel', girth: 1 })
];
export const BAND = GUESTS.find(({ id }) => id === 'g_band');
export const COOK = man('g_cook', '', { top: 'white', hair: 'brown', style: 'bald', beard: 'moustache', legwear: 'black', build: 'barrel', girth: 1 });
export const LOWER = ['black', 'black', 'black', 'black'].map((top, i) => man(`g_lower${i}`, '', { top, hair: ['ginger', 'black', 'brown', 'grey'][i], beard: i % 2 ? 'full' : 'moustache', hat: i === 2 ? 'alpine' : null, hatColor: [[5, 0, 0], [3, 0, 0]], legwear: 'black' })); // the Lower Village
export const BRIGADE = man('g_brigade', '', { top: 'royalBlue', hair: 'ginger', beard: 'moustache', legwear: 'black', build: 'barrel' });
export { GRANDPA_LOOK, WAITRESS_LOOK };

const step = (time, pace) => Math.floor(time * pace);
/** What somebody does who only stands about: a mug, a word, another mug. `mood`: 'waits', 'cheers', 'claps', 'sways'. */
export function idlePose(n, time, mood = 'waits') {
    const beat = step(time, 4) + n * 3;
    if (mood === 'cheers') return `${n % 3 === 1 ? 'clap' : 'cheer'}_${(step(time, 5) + n) % 2}`;
    if (mood === 'claps') return `clap_${(step(time, 5) + n) % 2}`;
    if (mood === 'sways') return `sway_${[0, 1, 2, 1][step(time, 4) % 4]}`;
    if (n % 4 === 3) return `stand_${(beat >> 2) % 2}`;
    return beat % 23 < 5 ? 'drink_0' : `hold_${(beat >> 2) % 2}`;
}
