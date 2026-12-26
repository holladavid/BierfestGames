import { box } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { getLook } from '../../shared/athlete/looks.js';
import { stanceAt } from '../../shared/promille.js';

// The table of the finger pullers from the side: two stools, two people, one strap. This is the
// plain version of it; what the tent makes of it is still to come.

const SEATS = [102, 218];
const FLOOR = 172;
const TABLE = { from: 124, to: 196, y: 137 };
const TRAVEL = 15;          // px that everything moves until somebody is at the edge
const SLIDE = 24;           // px that the loser is dragged on after that
const PHASES = 12;          // a second, as everything drawn by hand here

const ease = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 2;

function stool(ctx, x) {
    box(ctx, '#000000', x - 13, 157, 27, 5);
    box(ctx, [5, 3, 1], x - 12, 158, 25, 3);
    for (const dx of [-10, 7]) {
        box(ctx, '#000000', x + dx - 1, 162, 5, 11);
        box(ctx, [4, 2, 0], x + dx, 162, 3, 10);
    }
}

function table(ctx) {
    const { from, to, y } = TABLE;
    for (const x of [from + 7, to - 12]) {
        box(ctx, '#000000', x - 1, y + 5, 7, 31);
        box(ctx, [4, 2, 0], x, y + 5, 5, 30);
    }
    box(ctx, '#000000', from - 1, y - 1, to - from + 2, 7);
    box(ctx, [6, 4, 1], from, y, to - from, 5);
    box(ctx, [7, 5, 2], from, y, to - from, 1);
    for (const x of [from + 8, to - 10]) box(ctx, [6, 0, 1], x, y, 2, 5); // the two lines that count
    box(ctx, '#FFFFFF', 160, y, 1, 5);
}

/** The strap from finger to finger, as tight as they make it. */
function strap(ctx, from, to, y) {
    if (to <= from) return;
    box(ctx, '#000000', from - 1, y - 4, to - from + 3, 9);
    box(ctx, [5, 2, 0], from, y - 3, to - from + 1, 7);
    box(ctx, [7, 4, 1], from, y - 3, to - from + 1, 1);
    box(ctx, [2, 1, 0], from + 2, y - 1, Math.max(0, to - from - 3), 3);
    const knot = (from + to) >> 1;
    box(ctx, '#000000', knot - 3, y - 5, 7, 11);
    box(ctx, [7, 0, 1], knot - 2, y - 4, 5, 9);
}

/** What the body says about the lungs: red while pulling, big cheeks while blowing. */
function effortOf(puller, act, time) {
    const spent = 1 - puller.breath;
    if (puller.gasp > 0) return { red: 1, flush: 3, eyes: 'dizzy', mouth: 'oh', brows: 'worried', sweat: true, free: { x: -16, y: 6 } };
    if (!puller.holding) {
        return { red: spent * 0.6, flush: Math.round(spent * 2), eyes: 'wide', mouth: spent > 0.1 ? 'blow' : null, puff: Math.floor(time * 5) % 2 * 2, brows: 'worried', free: { x: -17, y: 4 } };
    }
    const jerking = act?.act === 'jerk' && time - act.at < 0.4;
    return {
        red: 0.2 + spent * 0.8, flush: Math.round(spent * 3), eyes: 'strain', mouth: jerking ? 'wail' : 'grit', brows: 'angry',
        flex: 1, sweat: spent > 0.5, free: { x: -18, y: -4 + (Math.floor(time * 12) % 2) }
    };
}

/** @param {object} run a FingerPullRun: players, bout, phase, age, acts, last, time */
export function drawTable(ctx, run) {
    const { players, bout, phase, last, started } = run;
    const time = Math.floor(run.time * PHASES) / PHASES;
    const age = Math.floor(run.age * PHASES) / PHASES;
    const won = phase === 'WON';
    const slides = won && last.why === 'edge';
    const hooked = started && (phase !== 'HOOK' || age > 0.45) && !(won && age > 0.5);
    const shift = -Math.round(bout.pull * TRAVEL);

    const poses = players.map((player, i) => {
        const inwards = i ? -1 : 1;           // on the screen
        const puller = bout.pullers[i];
        const act = run.acts[i];
        const pose = { ...stanceAt(player.promille, run.time + i * 0.7), level: 'shoulders', crouch: 9, knees: [-3, 3], mirrored: i === 1, sway: 0 };
        let x = SEATS[i] + (hooked || slides ? shift : 0);
        if (hooked) Object.assign(pose, { arms: 'stretch', angle: 0 });
        if (phase === 'PULL') {
            Object.assign(pose, effortOf(puller, act, time));
            pose.sway = puller.holding ? -3 : 2; // leans back into it, or is drawn forward
            if (act?.act === 'jerk' && act.home && run.time - act.at < 0.3) pose.sway = -6;
        } else if (phase === 'READY') Object.assign(pose, { brows: 'angry', eyes: 'wide' });
        else if (phase === 'FAULT' && run.faulty[i]) Object.assign(pose, { eyes: 'sad', mouth: 'oh', flush: 3 });
        else if (won && i === last.winner) {
            const hop = Math.floor(age * 6) % 2;
            if (age > 0.5) Object.assign(pose, { arms: 'up', free: { x: -17, y: -20 - hop * 3 }, right: { x: 17, y: -20 - hop * 3 }, eyes: 'wink', mouth: 'grin', crouch: 9 - hop * 2 });
            else pose.sway = -6;
        } else if (won) {
            const far = slides ? ease(age / 0.5) : 0;
            x += Math.round(inwards * far * SLIDE);
            Object.assign(pose, { eyes: slides ? 'dizzy' : 'sad', mouth: 'oh', crouch: 9 + Math.round(far * 9), flush: 2, sway: Math.round(far * 5), free: { x: -16, y: 5 } });
        }
        return { x, pose, look: getLook(player.look) };
    });

    SEATS.forEach((x, i) => stool(ctx, x + (phase === 'PULL' ? shift : won && i === last.winner ? shift : 0)));
    const draw = (i) => drawFrontFigure(ctx, poses[i].look, poses[i].x, FLOOR, poses[i].pose);
    if (won) { // the loser ends up on top of the table
        draw(last.winner);
        table(ctx);
        draw(1 - last.winner);
        return;
    }
    const [left, right] = [draw(0), draw(1)];
    table(ctx);
    if (hooked) strap(ctx, left.fist.x, right.fist.x, Math.round((left.fist.y + right.fist.y) / 2));
    else if (started) strap(ctx, 145, 175, TABLE.y - 4);
}
