import { rgb } from '../../render/palette.js';
import { painted } from '../../render/painted.js';
import { spun } from '../../render/spun.js';
import { drawCrate, levelled } from '../../shared/athlete/footing.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { drawGrip, fistAt } from '../../shared/athlete/effort.js';
import { getLook } from '../../shared/athlete/looks.js';
import { stamp } from '../../shared/tent/pixelMaps.js';
import { angleOf, hasMass, poseOf } from './figure.js';
import { FINALE } from './timing.js';
import { drawMass } from './mug.js';

// What is on stage: two maypoles with a cord at the height of the shoulder, the contestant,
// the Mass, and in the end what is left of it.

export const X = 140;       // where the contestant stands
export const GROUND = 172;
export const CORD = 128;
const REACH = 14;           // px from the cord to the red ends of the post

const put = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

const set = painted(320, 200, (ctx) => {
    for (const x of [100, 214]) {
        put(ctx, '#000000', x - 1, 74, 9, 98);
        for (let y = 75; y < GROUND; y++) {
            for (let dx = 0; dx < 7; dx++) {
                const white = Math.floor((y + dx * 2) / 9) % 2 === 0;
                const shade = dx > 4 ? 1 : 0;
                put(ctx, white ? [6 - shade, 6 - shade, 7 - shade] : [1, 3 - shade, 6 - shade], x + dx, y, 1, 1);
            }
        }
        // on top a wreath of fir with ribbons, and a golden ball
        put(ctx, '#000000', x + 1, 66, 5, 6);
        put(ctx, [7, 6, 1], x + 2, 67, 3, 4);
        put(ctx, [0, 2, 1], x - 4, 72, 15, 7);
        for (let i = 0; i < 15; i += 2) put(ctx, [1, 4, 1], x - 4 + i, 72 + (i % 4), 2, 3);
        [[-3, 9, [6, 0, 1]], [8, 7, [6, 0, 1]], [2, 6, [7, 7, 7]]].forEach(([dx, h, c]) => put(ctx, c, x + dx, 78, 2, h));
        put(ctx, [3, 1, 0], x - 2, 166, 11, 6);
        put(ctx, [5, 3, 1], x - 2, 166, 11, 1);
        put(ctx, '#000000', x - 2, CORD - 3, 11, 6); // where the cord is tied
        put(ctx, [6, 0, 1], x - 1, CORD - 2, 9, 4);
    }
});

/** The poles, and behind the contestant the cord. */
export function drawSet(ctx) {
    ctx.drawImage(set(), 0, 0);
    for (let x = 107; x < 214; x++) {
        const y = CORD + Math.round(Math.sin(((x - 107) / 107) * Math.PI));
        put(ctx, '#000000', x, y + 1, 1, 1);
        put(ctx, Math.floor(x / 4) % 2 ? [7, 7, 7] : [2, 4, 7], x, y, 1, 1);
    }
}

const SNAIL = ['.k.k.....', '.w.w.kk..', '.f.fkbbk.', '.fffkbkbk', '.ffkbkkbk', 'ffffkbbbk', '.ffffffff'];
const SNAIL_COLOURS = { k: '#000000', w: rgb([7, 7, 7]), f: rgb([6, 5, 3]), b: rgb([6, 3, 1]) };

const RACE = { from: 108, to: 200, y: 176 };

/**
 * A snail on the board below the stage. She sets out with the clock and reaches the flag on the
 * second of the world record: whoever still holds the Mass by then has beaten her.
 */
export const snailAt = (elapsed, record) => Math.round(RACE.from + (RACE.to - RACE.from) * Math.min(1, elapsed / record));

export function drawSnail(ctx, run) {
    const { to, y } = RACE;
    const record = run.record ?? 32;
    const there = run.elapsed >= record;
    // the finish
    const [fx, waves] = [to + 11, Math.floor(run.time * (there ? 8 : 2)) % 2];
    put(ctx, '#000000', fx, y - 12, 2, 12);
    put(ctx, '#000000', fx + 1, y - 13 + waves, 9, 7);
    for (let i = 0; i < 12; i++) put(ctx, (i + Math.floor(i / 4)) % 2 ? '#FFFFFF' : [1, 1, 1], fx + 2 + (i % 4) * 2, y - 12 + waves + Math.floor(i / 4) * 2, 2, 2);

    const x = snailAt(run.elapsed, record);
    const creeps = run.running && Math.floor(run.time * 2.5) % 2;
    if (creeps) put(ctx, SNAIL_COLOURS.f, x - 1, y - 1, 1, 1);
    stamp(ctx, SNAIL, x, y - SNAIL.length, SNAIL_COLOURS, true);
    if (there && Math.floor(run.time * 4) % 2) put(ctx, [7, 6, 1], x + 4, y - 11, 1, 2); // she cannot believe it
}

/** The post on the right says how far off the cord the mug is; the pointer is a little hand. */
export function drawLevelPost(ctx, run) {
    const x = 224;
    put(ctx, '#000000', x, CORD - REACH - 6, 7, REACH * 2 + 13);
    [[-19, 5, [6, 0, 0]], [-14, 9, [7, 5, 0]], [-5, 11, [1, 6, 1]], [6, 9, [7, 5, 0]], [15, 5, [6, 0, 0]]]
        .forEach(([dy, h, colour]) => put(ctx, colour, x + 1, CORD + dy, 5, h));
    put(ctx, '#FFFFFF', x + 1, CORD, 5, 1);
    if (!run.running) return;
    const y = CORD - Math.round(Math.max(-1.3, Math.min(1.3, run.arm.height)) * REACH);
    put(ctx, '#000000', x - 6, y - 3, 9, 7);
    put(ctx, '#FFFFFF', x - 5, y - 2, 4, 5);
    put(ctx, '#FFFFFF', x - 1, y - 1, 3, 3);
    put(ctx, run.arm.steady ? [1, 6, 1] : [7, 2, 0], x - 4, y - 1, 2, 3);
}

/** Screen position of the fist at an angle. */
export function fistOf(run, angle) {
    const look = getLook(run.player.look);
    const fist = fistAt(look, 124, look.girth + look.build.belly, angle);
    return { x: fist.x + X - 158, y: fist.y };
}

/**
 * The cord hangs at one height for everybody: small ones get a crate pushed under their feet, long
 * ones bend the knees. `rises` 0..1, `air`: the hop onto it.
 */
function footing(run, look) {
    const age = run.started || run.finishedFor !== null ? 1 : run.served === null ? -1 : run.time - run.served;
    const { crate } = levelled(look, 'shoulders');
    const rises = Math.max(0, Math.min(1, (age - 0.14) / 0.14));
    return {
        crate, slides: age < 0 ? null : Math.round((1 - Math.min(1, age / 0.2)) * -60),
        pose: { level: 'shoulders', rises, ...(crate && age > 0 && age < 0.36 && { air: Math.round(Math.sin((age / 0.36) * Math.PI) * 7) }) }
    };
}

export function drawFigureAndMass(ctx, run) {
    if (run.warmUp?.acting) {
        run.anchors = run.warmUp.drawFigure(ctx, X, GROUND);
        return;
    }
    const look = getLook(run.player.look);
    const stands = footing(run, look);
    if (stands.slides !== null) drawCrate(ctx, X + stands.slides, GROUND, stands.crate);
    const pose = { ...poseOf(run), ...stands.pose };
    run.anchors = drawFrontFigure(ctx, look, X, GROUND, pose);
    if (!hasMass(run)) return;
    const { x, y } = run.anchors.fist;
    const tilt = Math.max(-0.35, Math.min(0.35, run.arm.speed * 0.06 + Math.sin(run.time * 19) * run.arm.tremor * 0.012));
    run.anchors.mass = { x, y };
    drawMass(ctx, x, y, run.mass, run.started ? tilt : -0.1, run.time);
    drawGrip(ctx, look, { x, y }, pose.red);
}

// --- The end -------------------------------------------------------------------

const EMPTY = { level: 1, wave: 1.4, phase: 0, foam: 0.5, heart: 0, kissed: false, snow: 0 };

export function drawFinale(ctx, run) {
    const t = run.finishedFor;
    if (t >= FINALE.smash) puddle(ctx, t - FINALE.smash);

    const look = getLook(run.player.look);
    const { crate, pose: stands } = footing(run, look);
    drawCrate(ctx, X, GROUND, crate);
    const pose = { ...poseOf(run), ...stands };
    const falling = run.triumph ? 0 : Math.max(0, Math.min(1, (t - FINALE.um) / 0.28));
    if (falling > 0) { // "... um!"
        const bounce = t > FINALE.um + 0.28 && t < FINALE.um + 0.5 ? Math.round(Math.sin(((t - FINALE.um - 0.28) / 0.22) * Math.PI) * 4) : 0;
        spun(ctx, {
            x: X + 6 + falling * 4, y: GROUND - 2 - falling * 11 - bounce - crate * (1 - falling), angle: (falling ** 2) * (Math.PI / 2), size: [150, 130], pivot: [70, 118]
        }, (sheet) => { drawFrontFigure(sheet, look, 70, 118, { ...pose, level: null, shadow: false }); });
        if (falling === 1) stars(ctx, run);
    } else run.anchors = drawFrontFigure(ctx, look, X, GROUND, pose);

    if (t < FINALE.smash) {
        const from = fistOf(run, angleOf(run.arm.height));
        const p = t / FINALE.smash;
        spun(ctx, {
            x: from.x + 14 + p * 9, y: from.y + (GROUND - 9 - from.y) * p * p, angle: p * p * 1.9, size: [56, 56], pivot: [28, 28]
        }, (sheet) => drawMass(sheet, 14, 29, { ...EMPTY, level: run.mass.level }, 0, run.time));
    } else shards(ctx);
}

function puddle(ctx, age) {
    const grown = Math.min(1, age * 2.2);
    [[2, 34, [6, 3, 0]], [1, 38, [7, 5, 0]], [0, 32, [7, 6, 1]]].forEach(([dy, half, colour]) =>
        put(ctx, colour, 196 - half * grown, 171 + dy * 1.5, half * 2 * grown, 2));
    [[-22, 171, 11], [-4, 173, 15], [17, 171, 9]].forEach(([dx, y, w]) => put(ctx, '#FFFFFF', 196 + dx * grown, y, w * grown, 1));
}

function shards(ctx) {
    const glass = [[-14, -3, 5, 4], [-6, -6, 3, 7], [1, -9, 6, 10], [9, -4, 7, 5], [18, -6, 3, 6], [24, -2, 5, 3], [-21, -2, 4, 3]];
    glass.forEach(([dx, dy, w, h], i) => {
        put(ctx, '#000000', 196 + dx - 1, 172 + dy - 1, w + 2, h + 2);
        put(ctx, i % 2 ? [5, 6, 7] : [4, 5, 6], 196 + dx, 172 + dy, w, h);
        put(ctx, '#FFFFFF', 196 + dx, 172 + dy, 1, Math.max(1, h - 2));
    });
    put(ctx, '#000000', 184, 161, 8, 11); // the handle has made it
    put(ctx, [5, 6, 6], 185, 162, 6, 9);
    put(ctx, '#000000', 187, 164, 3, 5);
}

/** What you see when you have fallen on your head. */
function stars(ctx, run) {
    for (let i = 0; i < 4; i++) {
        const angle = run.time * 5 + i * (Math.PI / 2);
        const [x, y] = [218 + Math.cos(angle) * 15, 148 + Math.sin(angle) * 5];
        put(ctx, '#000000', x - 2, y - 1, 5, 3);
        put(ctx, '#000000', x - 1, y - 2, 3, 5);
        put(ctx, [7, 7, 1], x - 1, y, 3, 1);
        put(ctx, [7, 7, 1], x, y - 1, 1, 3);
    }
}
