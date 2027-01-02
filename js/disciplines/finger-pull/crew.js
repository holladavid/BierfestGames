import { rgb } from '../../render/palette.js';
import { drawn } from '../../render/phases.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { poured } from '../../render/occasion.js';
import { drawCrate } from '../../shared/athlete/footing.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { FIREMEN, HOST_LOOK } from '../../shared/athlete/looks.js';
import { drawWaldi } from '../../shared/Waldi.js';
import { LIMIT } from './Bout.js';
import { drawCowbell } from './effects.js';
import { FLOOR, SEATS, drawPretzel, ease, part } from './stage.js';
import { firemanReacts, hostReacts } from './trickPoses.js';

// Everybody at the table who does not pull: the innkeeper as referee, whose Mass is the clock, the
// fire brigade, ready to catch whoever falls backwards, and Waldi, who is there for the pretzel.

const GULPS = 5;                // until the Mass is empty, and the round over with it
const GULP = LIMIT / GULPS;
const HOST = { x: 160, y: FLOOR - 3, up: 15 }; // he stands on a crate: a referee has to look down on things
const APART = 33;               // px from a stool to the fireman behind it; he steps closer to catch somebody
const ROOMY = 30;               // px beside the stage from which on the brigade does not stand behind the barrels A and B

/** How full his Mass is, 1 to 0: it goes down in gulps. */
export const levelAt = (seconds) => Math.max(0, 1 - Math.floor((seconds + 0.25) / GULP) / GULPS);

/** A Mass that can be drunk from; (x, y) is the middle of its bottom, the handle is on the left. */
function drawMass(ctx, x, y, level, tilted = false) {
    const [w, h] = [11, 14];
    const [left, top] = [x - 5, y - h];
    box(ctx, '#000000', left - 5, top + 2, 6, 9);
    box(ctx, [5, 6, 6], left - 4, top + 3, 3, 7);
    box(ctx, '#000000', left - 3, top + 5, 2, 3);
    box(ctx, '#000000', left - 1, top - 1, w + 2, h + 2);
    box(ctx, [4, 5, 6], left, top, w, h);
    const beer = Math.round(level * (h - 3));
    if (beer > 0) {
        box(ctx, poured([7, 5, 0]), left + 1, y - 1 - beer, w - 2, beer);
        box(ctx, poured([6, 3, 0]), left + w - 3, y - 1 - beer, 2, beer);
        box(ctx, poured([7, 7, 4]), left + 2, y - beer, 1, Math.max(0, beer - 2));
        box(ctx, '#FFFFFF', left + (tilted ? 0 : 1), y - 3 - beer, w - 2, 3);
    }
    box(ctx, [6, 7, 7], left, top, 1, h);
}

/** What the innkeeper does, as a pose; and `mug`: where his Mass is, from the hand that holds it. */
function hostOf(run) {
    const { phase, bout, last } = run;
    const [time, age] = [drawn(run.time), drawn(run.age)];
    const base = { time, bob: Math.floor(time * 1.4) % 2, right: { x: 17, y: 10 } };
    if (phase === 'HOOK') return { ...base, free: { x: -9, y: 15 }, eyes: age % 1.4 < 0.7 ? 'side' : 'open' };
    if (phase === 'READY') { // both hands on the strap: nobody moves
        return { ...base, bob: 0, free: { x: -6, y: 17 }, right: { x: 6, y: 17 }, brows: 'angry', mouth: age < 0.45 ? 'oh' : 'flat', puts: true };
    }
    if (phase === 'FAULT') { // I have seen that
        return { ...base, free: { x: -15 + (Math.floor(age * 8) % 2) * 3, y: -7 }, brows: 'angry', mouth: age < 1 ? 'oh' : 'flat', sway: Math.floor(age * 8) % 2 };
    }
    if (phase === 'PULL') {
        if (bout.time < 0.45) return { ...base, bob: 0, free: { x: -16, y: -12 }, right: { x: 16, y: -12 }, mouth: 'oh', eyes: 'wide', puts: true }; // "Ziagt's!"
        const reacts = hostReacts(run);
        const gulp = (bout.time + 0.45) % GULP; // sets it to his lips shortly before it is counted
        if (gulp < 0.7 && bout.time > 1 && !reacts?.busy) return { ...base, right: { x: 8, y: -7 }, eyes: 'shut', drinks: true };
        if (reacts) return { ...base, free: { x: -12, y: 15 }, ...reacts };
        const tense = Math.abs(bout.pull) > 0.6;
        return { ...base, free: { x: -12, y: 15 }, sway: -Math.round(bout.pull * 5), eyes: tense ? 'wide' : 'open', mouth: tense ? 'oh' : 'flat', brows: tense ? 'worried' : null };
    }
    if (last.why === 'edge' && age > 0.12 && age < 1.5) { // somebody comes across: save the beer
        return { ...base, bob: 0, free: { x: -17, y: -13 }, right: { x: 15, y: -14 }, eyes: 'wide', mouth: 'oh', sway: last.winner ? 5 : -5 };
    }
    const proud = Math.floor(age * 6) % 2;
    return { ...base, free: { x: -13, y: 6 - proud * 2 }, mouth: 'grin', eyes: last.why === 'fault' ? 'shut' : 'wink' };
}

export function drawHost(ctx, run) {
    const { puts, drinks, rings, ...pose } = hostOf(run);
    drawCrate(ctx, HOST.x, HOST.y, HOST.up);
    const at = drawFrontFigure(ctx, HOST_LOOK, HOST.x, HOST.y - HOST.up, { ...pose, shadow: false });
    const pulling = run.phase === 'PULL' || run.phase === 'WON';
    const level = pulling ? levelAt(run.bout.time) : 1;
    if (puts) drawMass(ctx, 176, 136, level);
    else drawMass(ctx, at.right.x + (drinks ? -1 : pose.mirrored ? -4 : 4), at.right.y + (drinks ? 5 : 7), level, drinks);
    if (rings) drawCowbell(ctx, at.hand.x, at.hand.y + 3, Math.floor(drawn(run.time) * 12) % 2);
}

/** `catching` 0..1: somebody is in his arms. `side` 0 or 1: whose fireman. */
export function drawFireman(ctx, run, side, { catching = 0, behind = false } = {}) {
    const time = drawn(run.time);
    const age = drawn(run.age);
    const out = side ? 1 : -1;
    // on a narrow screen there is only room for him while nobody has to press anything: he comes running
    let comes = 0;
    if (view.wing < ROOMY) {
        if (run.phase !== 'WON' || run.last.winner !== side) return;
        comes = 1 - ease(part(age, 0, 0.25)) + (run.over ? 0 : ease(part(age, 1.8, 2.15)));
        if (comes >= 1) return;
    }
    const reacts = firemanReacts(run, side);
    const asleep = run.sleeper === side && !catching && !reacts && !(run.phase === 'WON' && age > 0.15);
    const lost = run.phase === 'WON' && run.last.winner !== side && run.last.why === 'edge';
    const pose = { time, bob: Math.floor(time * 1.3 + side * 0.5) % 2, mirrored: side === 1, shadow: true };
    if (asleep) Object.assign(pose, { eyes: 'shut', mouth: 'flat', tilt: 1, sway: Math.round(Math.sin(time * 1.7) * 2), free: { x: -13, y: 12 }, right: { x: 13, y: 12 } });
    else if (catching) {
        Object.assign(pose, {
            bob: 0, crouch: Math.round(catching * 5), knees: [-2, 2], free: { x: -9, y: 7 }, right: { x: 16, y: 5 },
            eyes: age < 1 ? 'wide' : 'wink', mouth: age < 1 ? 'oh' : 'grin', lift: age < 0.7 ? -3 : 0
        });
    } else if (lost) Object.assign(pose, { eyes: 'wide', mouth: 'oh', brows: 'worried', free: { x: -11, y: -13 }, right: { x: 11, y: -13 } });
    else if (reacts) Object.assign(pose, reacts);
    else Object.assign(pose, { free: { x: -14, y: 5 }, right: { x: 17, y: 4 + (Math.floor(time * 2) % 2) }, eyes: run.phase === 'PULL' ? 'wide' : 'open' });
    const x = SEATS[side] + out * Math.round(APART + (behind ? 14 : 0) - catching * 10 + comes * (SEATS[0] - APART + 24 + view.wing));
    if (comes > 0) pose.knees = Math.floor(age * 12) % 2 ? [-3, 1] : [1, 3];
    drawFrontFigure(ctx, FIREMEN[side], x, FLOOR - 2, pose);
    if (!asleep) return;
    const z = (time * 0.8) % 1;
    const [zx, zy] = [x + out * (6 + Math.round(z * 6)), 84 - Math.round(z * 12)];
    const size = z < 0.5 ? 3 : 5;
    ctx.fillStyle = rgb([7, 7, 7]);
    ctx.fillRect(zx, zy, size, 1);
    ctx.fillRect(zx, zy + size - 1, size, 1);
    for (let k = 1; k < size - 1; k++) ctx.fillRect(zx + size - 1 - k, zy + k, 1, 1);
}

// --- The pretzel ---------------------------------------------------------------------------------

const STAND = { x: 187, y: 116 };
const FALLS = 0.45;     // s from the stand to the floor
const COMES = 0.55;     // ...until he is there; then a sniff, and away

/** Every table has one; `fallen` 0..1 once somebody has come across. */
export function drawStand(ctx, fallen = 0) {
    if (fallen >= 1) return;
    const [x, y] = [STAND.x + 7, 136 + Math.round(fallen * 30)];
    box(ctx, '#000000', x - 5, y - 3, 11, 4);
    box(ctx, [5, 3, 1], x - 4, y - 2, 9, 2);
    box(ctx, '#000000', x - 1, y - 32, 4, 30);
    box(ctx, [6, 4, 1], x, y - 31, 2, 29);
    box(ctx, '#000000', x - 9, y - 30, 9, 4);
    box(ctx, [6, 4, 1], x - 8, y - 29, 8, 2);
}

/**
 * It hangs on its stand until somebody comes across. `since` s ago, or null; `dir` 1: to the right.
 * Returns whether Waldi is on the stage.
 */
export function drawPretzelAndDog(ctx, since, dir) {
    if (since === null || since < 0) {
        drawPretzel(ctx, STAND.x, STAND.y);
        return false;
    }
    const t = drawn(since);
    const goal = 160 + dir * 52;
    if (t < FALLS) {
        const p = t / FALLS;
        drawPretzel(ctx, STAND.x + (goal - STAND.x) * p, STAND.y - Math.sin(p * Math.PI) * 18 + p * p * (FLOOR - 4 - STAND.y));
        return false;
    }
    const far = dir > 0 ? view.right + 30 : view.left - 30; // from the side it fell to
    const arrives = FALLS + COMES;
    const gone = part(t, arrives + 0.35, arrives + 1.15);
    if (gone >= 1) return false;
    const stands = goal + dir * 14;
    const x = t < arrives ? far + (stands - far) * ease(part(t, FALLS - 0.2, arrives)) : stands + (far - stands) * gone * gone;
    const step = Math.floor(t * 14) % 2;
    const has = t > arrives + 0.3;
    if (!has) drawPretzel(ctx, goal, FLOOR - 4);
    const runs = t < arrives || gone > 0;
    // he looks at the pretzel first, and where he is going afterwards
    const right = gone > 0 ? dir > 0 : dir < 0;
    drawWaldi(ctx, x, FLOOR - (runs ? step * 2 : 0), { flip: right, step: runs ? step : 0, eager: t, down: !runs ? 7 : 0, ears: gone > 0 ? 2 : 0 });
    if (has && gone > 0) drawPretzel(ctx, x + (right ? 15 : -15), FLOOR - 9 - step * 2);
    return true;
}
