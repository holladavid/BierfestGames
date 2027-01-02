import { drawn } from '../../render/phases.js';
import { spun } from '../../render/spun.js';
import { box } from '../../render/woodwork.js';
import { poured } from '../../render/occasion.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { mug } from '../../shared/trickArt.js';
import { drawSeated } from './pullers.js';
import { FLOOR, SEAT, SEATS, TABLE, ease, part, settle } from './stage.js';

// The end of a round. The strap gives, and both of them go the same way: the loser over the table on
// the belly, through whatever stands on it, and the winner backwards off the stool, into the arms of
// the fire brigade. If there is another round to come, somebody pulls them back by the feet.

const FLY = { snaps: 0.17, lands: 0.5, stops: 1 };
export const BACK = { from: 2.1, to: 2.6 };     // s: the same way back
const CAUGHT = { from: 0.5, up: 1.5, stands: 1.75 };
const SIZE = [170, 170];
const [PX, PY] = [85, 155];
const CENTRE = (TABLE.from + TABLE.to) / 2;

/** Where in the flight they are: up to the end of it, and back again if there is another round. */
export function momentOf(age, over) {
    if (over || age < BACK.from) return age;
    return FLY.stops * (1 - part(age, BACK.from, BACK.to));
}

const cheers = (age) => {
    const hop = Math.floor(age * 7) % 2;
    return { arms: 'up', eyes: 'wink', mouth: hop ? 'yodel' : 'grin', bob: hop };
};

/** `side`: who has won. */
export function drawWinner(ctx, run, look, side) {
    const age = drawn(run.age);
    const away = side ? 1 : -1;
    const x = SEATS[side] - Math.round(run.bout.pull * 8);
    const pose = { time: drawn(run.time), seat: SEAT, mirrored: side === 1 };
    if (run.last.why !== 'edge') { // no need to fall for that
        drawSeated(ctx, look, { x, lean: away * 3, pose: { ...pose, ...cheers(age) } });
        return;
    }
    if (age < FLY.snaps) {
        drawSeated(ctx, look, { x, lean: away * 26, pose: { ...pose, eyes: 'wide', mouth: 'oh', free: { x: -20, y: -4 }, right: { x: 20, y: -4 } } });
        return;
    }
    const falls = part(age, FLY.snaps, FLY.lands);
    const up = ease(part(age, CAUGHT.up, CAUGHT.stands));
    if (up === 1) { // back on the stool, or on the feet if that was it
        const p = run.over ? { ...cheers(age), seat: 0, air: (Math.floor(age * 5) % 2) * 3 } : cheers(age);
        if (run.over) drawFrontFigure(ctx, look, x + away * 4, FLOOR, { ...pose, ...p });
        else drawSeated(ctx, look, { x, lean: 0, pose: { ...pose, ...p } });
        return;
    }
    const wobble = age > CAUGHT.from && age < CAUGHT.up ? Math.floor(age * 8) % 2 : 0;
    const angle = away * settle(falls) * 0.95 * (1 - up) + away * wobble * 0.03;
    const kick = age > FLY.lands ? [Math.floor(age * 7) % 2 ? -3 : 0, Math.floor(age * 7) % 2 ? 0 : 3] : [0, 0];
    spun(ctx, {
        x: x + away * Math.round(settle(falls) * 9 * (1 - up)), y: FLOOR - SEAT - 4 + wobble, angle, size: SIZE, pivot: [PX, PY - SEAT - 4]
    }, (sheet) => drawFrontFigure(sheet, look, PX, PY, {
        ...pose, shadow: false, knees: kick,
        ...(age < FLY.lands + 0.15 ? { eyes: 'wide', mouth: 'oh', free: { x: -19, y: -9 }, right: { x: 19, y: -9 } } : cheers(age))
    }));
}

/** How thick somebody is who lies down, from the middle of the body. */
const halfOf = ({ build, girth }) => 10 + Math.max(build.shoulders, build.waist + Math.round((girth + build.belly) * 0.6));

/** `side`: who has lost. Returns where the head is, for the stars. */
export function drawLoser(ctx, run, look, side) {
    const time = drawn(run.time);
    const age = drawn(momentOf(run.age, run.over));
    const across = side ? -1 : 1; // the way over the table
    const x = SEATS[side] - Math.round(run.bout.pull * 8);
    const pose = { time, mirrored: side === 1 };
    if (run.last.why !== 'edge' || age < FLY.snaps) {
        const gone = run.last.why === 'edge';
        const sulks = { eyes: 'sad', mouth: 'oh', flush: 2, free: { x: -13, y: 21 } };
        drawSeated(ctx, look, {
            x, lean: across * (gone ? 24 : 12), tipped: gone ? 5 : 0,
            pose: { ...pose, seat: SEAT, ...(gone ? { arms: 'stretch', eyes: 'wide', mouth: 'wail', free: { x: -20, y: -6 } } : sulks) }
        });
        return null;
    }
    const flies = part(age, FLY.snaps, FLY.lands);
    const slides = settle(part(age, FLY.lands, FLY.stops));
    const lies = flies === 1;
    const low = TABLE.top + 1 - halfOf(look);
    const from = { x: x + across * 8, y: FLOOR - 40 };
    const at = {
        x: from.x + (CENTRE - across * 12 - from.x) * flies + across * 24 * slides,
        y: from.y + (low - from.y) * flies - Math.sin(flies * Math.PI) * 12
    };
    const kicks = lies ? [Math.floor(time * 6) % 2 * 2, Math.floor(time * 6 + 1) % 2 * 2] : [0, 0];
    const still = lies && slides === 1;
    spun(ctx, { x: at.x, y: at.y, angle: across * (0.5 + flies * (Math.PI / 2 - 0.5)), size: SIZE, pivot: [PX, PY - 38] }, (sheet) => drawFrontFigure(sheet, look, PX, PY, {
        ...pose, shadow: false, arms: 'up', feet: kicks, flush: 2, eyes: still ? 'dizzy' : 'wide', mouth: still ? 'oh' : 'wail'
    }));
    return still ? { x: at.x + across * (30 + look.build.legs + look.build.torso), y: at.y - 13 } : null;
}

export function drawStars(ctx, { x, y }, time) {
    for (let i = 0; i < 4; i++) {
        const angle = drawn(time) * 5 + i * (Math.PI / 2);
        const [sx, sy] = [Math.round(x + Math.cos(angle) * 14), Math.round(y + Math.sin(angle) * 4)];
        box(ctx, '#000000', sx - 2, sy - 1, 5, 3);
        box(ctx, '#000000', sx - 1, sy - 2, 3, 5);
        box(ctx, [7, 7, 1], sx - 1, sy, 3, 1);
        box(ctx, [7, 7, 1], sx, sy - 1, 1, 3);
    }
}

const MUGS = [134, 145];

/** What the host has put on the table. `age` null: they stand there and rattle, for a `jolt` above 0; else they go with the loser. */
export function drawMugs(ctx, age, dir, jolt = 0) {
    MUGS.forEach((x, i) => {
        const starts = FLY.snaps + (i === (dir > 0 ? 0 : 1) ? 0 : 0.12); // the nearer one first
        const t = age === null ? 0 : part(drawn(age), starts, starts + 0.5);
        if (t === 0) {
            mug(ctx, x - 6, TABLE.top - 11 - (jolt && i === Math.floor(jolt * 7) % 2 ? 1 : 0), { mirrored: i === 1 });
            return;
        }
        const goal = CENTRE + dir * (47 + i * 9);
        const px = x + (goal - x) * t;
        const py = TABLE.top - 6 - Math.sin(t * Math.PI) * 22 + t * t * (FLOOR - TABLE.top);
        if (t < 1) spun(ctx, { x: px, y: py, angle: dir * t * 5, size: [30, 30], pivot: [15, 15] }, (sheet) => mug(sheet, 9, 10));
        else { // what is left of it
            box(ctx, poured([6, 3, 0]), goal - 10, FLOOR - 1, 21, 2);
            box(ctx, poured([7, 6, 1]), goal - 8, FLOOR - 1, 17, 1);
            for (const [dx, w, h] of [[-6, 3, 4], [-1, 4, 3], [5, 3, 5]]) {
                box(ctx, '#000000', goal + dx - 1, FLOOR - h - 1, w + 2, h + 2);
                box(ctx, [5, 6, 7], goal + dx, FLOOR - h, w, h);
            }
        }
        if (t < 0.7) for (let k = 0; k < 4; k++) box(ctx, k % 2 ? poured([7, 6, 1]) : '#FFFFFF', Math.round(px - dir * (4 + k * 5)), Math.round(py - 3 + k * k), 2, 2);
    });
}
