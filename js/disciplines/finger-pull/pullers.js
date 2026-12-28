import { leanAt, leaning } from '../../render/leaning.js';
import { box } from '../../render/woodwork.js';
import { rgb } from '../../render/palette.js';
import { drawn } from '../../render/phases.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { stanceAt } from '../../shared/promille.js';
import { FLOOR, SEAT, SEATS, STRAP, ease, part } from './stage.js';
import { trickPose } from './trickPoses.js';

// The two on their stools: what the hands, the back and the face do while they pull and breathe.

const LEAN = { from: SEAT + 1, height: 92, size: [170, 170], pivot: [85, 155] };
const SLIDES = 8;           // px that the stools give until somebody is at the edge
const BENDS = 17;           // px that a head is moved until then; the shoulders come a third of the way
const JERK = 0.3;           // s that a jerk can be seen
const out = (i) => (i ? 1 : -1);

/** What the body says about the lungs: red while pulling, big cheeks and a heaving chest while breathing. */
function effortOf(puller, act, time) {
    const spent = 1 - puller.breath;
    const flip = Math.floor(time * 12) % 2;
    if (puller.gasp > 0) return { red: 1, flush: 3, eyes: 'dizzy', mouth: 'oh', brows: 'worried', sweat: true, bob: 1, free: { x: -15, y: 23 } };
    if (!puller.holding) {
        const heaves = spent > 0.03 ? Math.floor(time * 5) % 2 : Math.floor(time * 1.5) % 2;
        return {
            red: spent * 0.6, flush: Math.round(spent * 2), bob: heaves, eyes: 'wide', brows: 'worried',
            mouth: spent > 0.03 ? (heaves ? 'oh' : 'blow') : 'flat', puff: spent > 0.03 && !heaves ? 2 : 0, free: { x: -13, y: 21 - heaves }
        };
    }
    const jerking = act?.act === 'jerk' && time - act.at < 0.45;
    return {
        red: 0.2 + spent * 0.8, flush: Math.round(spent * 3), bob: 0, eyes: 'strain', mouth: jerking ? 'wail' : 'grit', brows: 'angry',
        flex: spent > 0.4 && flip ? 0.6 : 1, sweat: spent > 0.5, free: { x: -12, y: 20 + (spent > 0.5 ? flip : 0) }
    };
}

/**
 * Where somebody sits and how: `x` of the stool, `lean` px of the head (below 0: to the left), and the
 * pose for drawFrontFigure(). `run` is a FingerPullRun.
 */
export function seated(run, i) {
    const { bout, phase, players } = run;
    const time = drawn(run.time);
    const age = drawn(run.age);
    const puller = bout.pullers[i];
    const act = run.acts[i];
    const { flush } = stanceAt(players[i].promille, time);
    const pose = { time, seat: SEAT, flush, bob: Math.floor(time * 1.6 + i * 0.4) % 2, free: { x: -13, y: 21 }, mirrored: i === 1 };
    const seat = { x: SEATS[i], lean: 0, pose, tipped: 0 };
    const giddy = Math.min(3, (players[i].promille ?? 0) * 2) * Math.sin(time * 1.9 + i);

    if (phase === 'HOOK') {
        const sits = part(age, 0, 0.25);
        if (run.round === 1 && sits < 1) pose.air = Math.round(Math.sin(sits * Math.PI) * 7); // up onto it
        seat.lean = -out(i) * 5 * ease(part(age, 0.3, 0.6));
        if (run.hooked) Object.assign(pose, { arms: 'stretch', brows: 'angry' });
        else Object.assign(pose, age % 1 < 0.5 ? { right: { x: 16, y: 6 } } : { right: { x: 16, y: 4 } }); // shakes the finger loose
        seat.lean += Math.round(giddy);
        return seat;
    }
    Object.assign(pose, { arms: 'stretch' });
    if (phase === 'READY') {
        Object.assign(pose, { brows: 'angry', eyes: 'wide', bob: 0 });
        seat.lean = -out(i) * 5 + Math.round(giddy);
        return seat;
    }
    if (phase === 'FAULT') {
        const culprit = run.faulty[i];
        Object.assign(pose, culprit ? { eyes: 'sad', mouth: 'oh', flush: 3 } : { brows: 'angry', mouth: 'flat', eyes: 'side' });
        seat.lean = culprit ? out(i) * 6 : -out(i) * 3;
        return seat;
    }
    // PULL: leans with the strap, and a jerk goes right through both of them
    Object.assign(pose, effortOf(puller, act, time));
    pose.flush = Math.max(pose.flush, flush);
    const other = run.acts[1 - i];
    const fresh = (what) => (what?.act === 'jerk' && what.home && run.time - what.at < JERK ? 1 - (run.time - what.at) / JERK : 0);
    const jolt = out(i) * fresh(act) * 9 + out(1 - i) * fresh(other) * 7;
    seat.x += -Math.round(bout.pull * SLIDES);
    seat.lean = Math.round(-bout.pull * BENDS + (puller.holding ? out(i) * 6 : -out(i) * 3) + jolt + giddy);
    const dragged = bout.pull * (i ? 1 : -1); // above 0: this one is on the way across the table
    seat.tipped = dragged > 0.55 ? Math.round((dragged - 0.55) * 9) : 0;
    if (dragged > 0.75) { pose.mouth = 'wail'; pose.eyes = 'wide'; }
    trickPose(run, i, seat);
    return seat;
}

/** Draws the figure and returns where its fist, head, mouth, free hand and belt are on the screen; `seat` from seated(). */
export function drawSeated(ctx, look, { x, lean, pose, tipped = 0 }) {
    const [px, py] = LEAN.pivot;
    const ground = FLOOR - tipped;
    const at = leaning(ctx, { x, y: ground, lean, ...LEAN }, (sheet) => drawFrontFigure(sheet, look, px, py, {
        ...pose, fist: pose.arms === 'stretch' ? py - (ground - STRAP) : null, shadow: false
    }));
    const onScreen = (p) => p && { x: p.x - px + x + leanAt(py - p.y, { lean, ...LEAN }), y: p.y - py + ground };
    return Object.fromEntries(Object.entries(at).map(([what, p]) => [what, onScreen(p)]));
}

/** The strap from finger to finger, and a finger over each end of it. `sags`: nobody pulls. */
export function drawStrap(ctx, looks, from, to, y, reds = [0, 0], sags = 0) {
    if (to - from < 8) return;
    const wide = to - from + 1;
    if (sags) {
        for (let x = from; x <= to; x++) {
            const dy = y + Math.round(Math.sin(((x - from) / wide) * Math.PI) * sags);
            box(ctx, '#000000', x, dy - 4, 1, 9);
            box(ctx, [5, 2, 0], x, dy - 3, 1, 7);
            box(ctx, [7, 4, 1], x, dy - 3, 1, 1);
        }
        drawKnot(ctx, (from + to) >> 1, y + sags);
        drawKnuckles(ctx, looks, from, to, y, reds);
        return;
    }
    box(ctx, '#000000', from - 1, y - 4, wide + 2, 9);
    box(ctx, [5, 2, 0], from, y - 3, wide, 7);
    box(ctx, [7, 4, 1], from, y - 3, wide, 1);
    box(ctx, [3, 1, 0], from, y + 3, wide, 1);
    box(ctx, '#000000', from + 5, y - 1, Math.max(0, wide - 10), 3); // it is a loop
    drawKnot(ctx, (from + to) >> 1, y);
    drawKnuckles(ctx, looks, from, to, y, reds);
}

function drawKnot(ctx, x, y) {
    box(ctx, '#000000', x - 3, y - 5, 7, 11);
    box(ctx, [7, 0, 1], x - 2, y - 4, 5, 9);
    box(ctx, [7, 4, 4], x - 2, y - 4, 5, 1);
}

function drawKnuckles(ctx, looks, from, to, y, reds) {
    [from, to].forEach((x, i) => {
        if (reds[i] === null) return; // has let go
        const skin = looks[i].skin.base.map((c, k) => (k ? Math.max(0, c - Math.round(reds[i] * 2)) : c));
        box(ctx, '#000000', x + (i ? 0 : -3), y - 5, 4, 11);
        box(ctx, rgb(skin), x + (i ? 1 : -3), y - 4, 3, 9);
        for (const dy of [-2, 1]) box(ctx, '#000000', x + (i ? 1 : -2), y + dy, 2, 1);
    });
}

/** One of them has let go: it whips about at the other one's finger. `side`: who still holds it. */
export function drawWhip(ctx, looks, fist, side, age) {
    const dir = side ? -1 : 1;
    const flip = Math.floor(age * 12) % 2;
    for (let i = 0; i < 26; i++) {
        const x = fist.x + dir * i;
        const y = STRAP + Math.round(Math.sin(i / 5 + flip * 2) * (i / 6)) + Math.round((i * i) / 90);
        box(ctx, '#000000', x, y - 4, 1, 8);
        box(ctx, [5, 2, 0], x, y - 3, 1, 6);
        box(ctx, [7, 4, 1], x, y - 3, 1, 1);
        if (i === 20) drawKnot(ctx, x, y);
    }
    drawKnuckles(ctx, looks, fist.x, fist.x, STRAP, side ? [null, 0] : [0, null]);
}

/** The strap as it lies about when nobody has a finger in it. */
export function drawLoose(ctx, y) {
    box(ctx, '#000000', 146, y - 4, 29, 5);
    box(ctx, [5, 2, 0], 147, y - 3, 27, 3);
    box(ctx, [7, 4, 1], 147, y - 3, 27, 1);
    box(ctx, '#000000', 157, y - 5, 7, 6);
    box(ctx, [7, 0, 1], 158, y - 4, 5, 4);
}
