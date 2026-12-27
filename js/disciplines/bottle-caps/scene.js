import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { drawFromBehind } from '../../shared/tent/Festzelt.js';
import { bubble } from '../../shared/trickArt.js';
import { MASS, drawMass, drawWood } from './board.js';
import { drawCast, drawFist } from './cast.js';
import { project } from './perspective.js';
import { START } from './Table.js';
import { drawBehind, drawInFront, drawOver, drawUnder, hiccup, hopOf, leapOf } from './trickViews.js';
import { coloursOf, drawCap, drawFalling, drawGrandpa, drawLying, drawThing } from './things.js';

const FRONT = [ // the two in the first row who sit in the way
    { x: 124, hair: [4, 2, 0], shirt: [6, 0, 1], hat: [0, 3, 1] }, { x: 201, hair: [7, 5, 1], shirt: [1, 3, 5], braids: true }
];
const HANDS_FREE = [4, 316];    // the slates and those two are there instead of the usual first row
const DOTS = 0.085;             // m between two dots of the chalk line

/** Which way it will go, and how far if nothing comes in between: a line of chalk dots. */
function drawLine(ctx, { finger, time }) {
    const { angle, locked, strain } = finger;
    const far = locked === null ? 0.34 : Math.max(0.12, finger.metres);
    const colour = strain > 0 ? (Math.floor(time * 12) % 2 ? [7, 0, 0] : [7, 5, 0]) : locked === null ? [6, 6, 6] : '#FFFFFF';
    let end = null;
    for (let d = 0.1; d <= far; d += DOTS) {
        const z = START + Math.cos(angle) * d;
        if (z > 1.5) break;
        const { x, y, size } = project(Math.sin(angle) * d, z);
        const w = size > 0.75 ? 3 : 2;
        box(ctx, '#000000', Math.round(x) - 1, Math.round(y) + 1, w, 1);
        box(ctx, colour, Math.round(x) - 1, Math.round(y), w, 1);
        end = { x: Math.round(x), y: Math.round(y) };
    }
    if (!end || locked === null) return;
    box(ctx, '#000000', end.x - 4, end.y + 1, 9, 2);
    box(ctx, colour, end.x - 3, end.y, 7, 2);
    box(ctx, colour, end.x - 1, end.y + 2, 3, 1);
}

/** Breath that can be seen, from the mouth to the cap. */
function drawBreath(ctx, run, mouth) {
    const age = run.time - run.puffed;
    if (!run.puffed || age > 0.22 || !run.cap || run.cap.gone || !mouth) return;
    const to = project(run.cap.x, run.cap.z);
    const p = age / 0.22;
    for (let i = 0; i < 6; i++) {
        const t = Math.min(1, p * 1.3 - i * 0.09);
        if (t <= 0) continue;
        const spread = ((i % 3) - 1) * 5 * t;
        box(ctx, i % 2 ? '#FFFFFF' : [5, 6, 7], Math.round(mouth.x + (to.x - mouth.x) * t + spread) - 1, Math.round(mouth.y + (to.y - 5 - mouth.y) * t), 2 + Math.round(t * 3), t > 0.5 ? 2 : 1);
    }
}

/** Whom has it hit? It does not matter: it is always one of these two. */
function drawFirstRow(ctx, run) {
    const { tent, time } = run;
    const hit = run.falling.find(({ gone }) => gone === 'floor');
    const age = hit ? time - hit.leaves.seen - 0.32 : -1;
    const victim = hit && hit.leaves.x > 0 ? 1 : 0;
    const poses = { party: 'up', toast: 'mug', groan: 'head', polite: 'clap' };
    FRONT.forEach((guest, i) => {
        const hurts = age > 0 && i === victim;
        const y = 188 - (tent.pulseAge < 0.14 ? 1 : 0) + (hurts ? 3 : 0);
        drawFromBehind(ctx, guest, y, hurts ? 'head' : poses[tent.doing] ?? null, { side: i ? 1 : -1, together: Math.floor(time * 5 + i) % 2 === 0 });
    });
    return age > 0 ? FRONT[victim].x : null;
}

/** The whole picture, from the back wall to the first row. */
export function drawScene(ctx, run) {
    const { tent, table, players, phase, time, cap } = run;
    const colours = players.map(coloursOf);
    tent.drawBack(ctx);
    drawBehind(ctx, run);
    const at = drawCast(ctx, run);
    const sleeps = table.things.find(({ id }) => id === 'arm');
    if (sleeps) drawGrandpa(ctx, sleeps);
    drawWood(ctx);
    drawUnder(ctx, run, at);

    // flat things first, then whatever is further away
    table.things.filter(({ id }) => id === 'puddle').forEach((thing) => drawThing(ctx, thing, table.time));
    if (phase === 'AIM') {
        drawLine(ctx, run);
        const { x, y, size } = project(0, START);
        drawCap(ctx, x, y, size, colours[run.current]);
    }
    drawFist(ctx, run, at);
    const standing = [
        ...table.things.filter(({ id }) => id !== 'puddle').map((thing, i) => ({ z: thing.z, draw: () => drawThing(ctx, thing, table.time, hopOf(run, i + 3)) })),
        ...table.lying.filter(({ hidden }) => !hidden).map((each, i) => ({ z: each.z, draw: () => drawLying(ctx, each, colours[each.owner], time, leapOf(run, each)?.up ?? hopOf(run, i)) }))
    ];
    standing.sort((a, b) => a.z - b.z).forEach(({ draw }) => draw());
    if (phase === 'SLIDE') drawBreath(ctx, run, at?.mouth);
    if (phase === 'AIM' && at && run.finger.jolt > 0.1) hiccup(ctx, at, (1 - run.finger.jolt) * 0.4);
    drawOver(ctx, run, at);

    tent.drawFront(ctx, HANDS_FREE);
    const mugs = table.caps.filter(({ gone }) => gone === 'mug');
    run.falling.filter(({ gone }) => gone === 'mug').forEach((each) => drawFalling(ctx, each, colours[each.owner], time - each.leaves.seen));
    drawMass(ctx, mugs.filter((each) => !run.falling.includes(each)).map(({ owner }) => colours[owner]), run.splash !== null && time >= run.splash ? time - run.splash : null);
    const hurt = drawFirstRow(ctx, run);
    run.falling.filter(({ gone }) => gone === 'floor').forEach((each) => drawFalling(ctx, each, colours[each.owner], time - each.leaves.seen));
    if (hurt !== null) bubble(ctx, 'AUA!', hurt - 15, 152, 30, rgb([7, 2, 0]));
    drawInFront(ctx, run, at);
    drawWorth(ctx, run, cap);
}

/** What it was worth goes up from where it lies. */
function drawWorth(ctx, { phase, last, age }) {
    if (phase !== 'COUNT' || !last?.points || age > 1.1) return;
    const { x, y } = last.what === 'mug' ? { x: MASS.x, y: MASS.top } : project(last.x, last.z);
    const text = `+${last.points}`;
    const up = Math.round(Math.min(1, age / 0.35) * 14);
    const width = text.length * 7 + 6;
    const good = last.points >= 8;
    bubble(ctx, text, Math.round(x) - (width >> 1), Math.round(y) - 18 - up, width, rgb(good ? [0, 5, 1] : last.points >= 3 ? [6, 4, 0] : [3, 3, 3]));
}
