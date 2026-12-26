/**
 * How the tug of war looks (TugOfWar.js has the rules, pullers.js the people): on the boards in
 * front of the jury's desk, with a ribbon on the rope and chalk marks for what it is worth.
 */
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { board } from '../Hud.js';
import { bubble, stamp } from '../tent/pixelMaps.js';
import { MUG } from '../tent/schunkelSprites.js';
import { signed } from './TugOfWar.js';
import { ARMS, GOAT, HEADS, OURS, POSES, THEIRS, WALDI } from './pullers.js';

const GROUND = 184;
const MIDDLE = 160;
const TRAVEL = 24;              // px from the middle to the last mark
const NEAREST = 24;             // from the ribbon to the first pair of hands
const APART = 22;
const FIST = { x: 12, y: 4 };   // in a pose with an arm on the rope, from its top left corner
const ROPE = GROUND - 17 + FIST.y; // its upper edge: all the hands are at the same height
const PHASES = 12;              // a second, as everything drawn by hand here
export const HEAVE = 0.42;      // s from "HAU" to "RUCK"

const shades = (colours) => Object.fromEntries(Object.entries({
    k: [0, 0, 0], e: [0, 0, 0], m: [5, 0, 1], w: [6, 6, 6], d: [2, 1, 0], s: colours.b ?? [0, 0, 0], y: [7, 6, 1], Y: [7, 4, 0], ...colours
}).map(([key, colour]) => [key, rgb(colour)]));
const cast = [OURS, THEIRS].map((team) => team.map((who) => ({ ...who, colours: shades(who.colours) })));
const animals = [WALDI, GOAT].map((animal) => ({ ...animal, colours: shades(animal.colours) }));

/** From one end to the other; it sags around the ribbon when nobody pulls. */
function rope(ctx, from, to, at, sag) {
    for (let x = from; x <= to; x++) {
        const middle = 1 - Math.min(1, Math.abs(x - at) / NEAREST);
        const y = ROPE + Math.round(sag * middle);
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, y - 1, 1, 4);
        ctx.fillStyle = rgb((x & 3) < 2 ? [6, 5, 3] : [4, 3, 1]);
        ctx.fillRect(x, y, 1, 2);
    }
}

function marks(ctx) {
    ctx.fillStyle = rgb([7, 7, 7]);
    for (let i = -3; i <= 3; i++) {
        const x = MIDDLE + (i * TRAVEL) / 3;
        const high = i === 0 ? 5 : i % 3 === 0 ? 4 : 2;
        ctx.fillRect(x, GROUND - high + 1, 1, high);
    }
}

function ribbon(ctx, x, y, flutter) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(x - 3, y - 3, 7, 7);
    ctx.fillRect(x - 3 + flutter, y + 3, 6, 8);
    ctx.fillStyle = rgb([7, 0, 1]);
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillRect(x - 2 + flutter, y + 3, 2, 7);
    ctx.fillRect(x + 1 + flutter, y + 3, 2, 5);
    ctx.fillStyle = rgb([7, 4, 4]);
    ctx.fillRect(x - 2, y - 2, 2, 2);
}

/** Which way a team holds itself: they lean back as soon as somebody taps for them. */
function poseOf(tug, side) {
    if (tug.over && tug.pulled && tug.points !== 0) return (tug.points > 0) === (side === 0) ? 'seat' : 'flat';
    return tug.strength[side ? 'right' : 'left'] > 0.6 ? 'heave' : 'stand';
}

/** Somebody with the hands at `hands`; whoever has let go of the rope sits or lies where they stood. */
function person(ctx, who, side, pose, hands, nod) {
    const { head, arm, [who.body]: rows } = POSES[pose];
    const y = GROUND - rows.length + 1;
    const put = (map, dx, dy, turned = false) => {
        const x = side ? hands + FIST.x - dx - map[0].length + 1 : hands - FIST.x + dx;
        stamp(ctx, map, x, y + dy, who.colours, Boolean(side) !== turned);
    };
    if (pose === 'seat') put(ARMS.up, -4, -6, true);
    put(rows, 0, 0);
    put(HEADS[who.head], head[0], head[1] + nod);
    if (arm) put(ARMS.pull, arm[0], arm[1]);
    if (pose !== 'seat') return;
    put(ARMS.up, 8, -6);
    put(MUG.small, 9, -10); // nobody knows where from
}

/**
 * `time` runs on while nobody pulls; the teams stay where the whistle left them. `quiet`: where a
 * judge has the word already, left and right.
 */
export function drawTug(ctx, tug, time, quiet = [false, false]) {
    const t = Math.floor(time * PHASES) / PHASES;
    marks(ctx);
    const at = MIDDLE - Math.round(tug.pull * TRAVEL);
    const busy = tug.running && tug.pulled;
    const poses = [0, 1].map((side) => poseOf(tug, side));
    const beat = Math.floor(t / HEAVE);
    const handsOf = (side, i) => at + (side ? 1 : -1) * (NEAREST + i * APART);

    const down = tug.over && tug.points !== 0;
    const slack = busy ? 0 : 3;
    const end = (side) => handsOf(side, cast[side].length - 0.35);
    [0, 1].forEach((side) => { // the last one on either side has teeth to hold it with
        const { rows, bite, colours } = animals[side];
        const tugs = busy && poses[side] === 'heave' ? Math.floor(t * 8) % 2 : 0;
        const x = side ? end(1) + bite[0] - rows[0].length + 1 + tugs : end(0) - bite[0] - tugs;
        stamp(ctx, rows, x, down ? GROUND - rows.length + 1 : ROPE - bite[1], colours, Boolean(side));
    });
    if (!down) rope(ctx, end(0), end(1), at, slack);
    [0, 1].forEach((side) => {
        for (let i = cast[side].length - 1; i >= 0; i--) {
            const step = busy && poses[side] === 'heave' && (beat + side) % 2 === 0;
            person(ctx, cast[side][i], side, poses[side], handsOf(side, i) + (step ? (side ? 1 : -1) : 0), step ? 1 : 0);
        }
    });
    if (down) ribbon(ctx, at, GROUND - 5, 0);
    else ribbon(ctx, at, ROPE + slack, busy ? (Math.floor(t * 6) % 3) - 1 : 0);

    const side = beat % 2;
    if (busy && !quiet[side] && tug.strength[side ? 'right' : 'left'] > 1.5) {
        bubble(ctx, side ? 'RUCK!' : 'HAU...', side ? 236 : 58, 146);
    }
}

/** The two halves of whatever is being tapped on, and how things stand between them. `names`: after a duel, of the two. */
export function drawSlates(ctx, tug, flash, names = null) {
    const slate = (x, text, colour, lit) => {
        board(ctx, x, 188, 76, 10);
        ctx.fillStyle = lit ? '#FFFFFF' : rgb(colour);
        ctx.fillRect(x, 188, 76, 1);
        ctx.fillRect(x, 197, 76, 1);
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, text, x + 38, 197, 74);
    };
    slate(62, `< ${names?.[0] ?? 'CHEER'}`, [1, 7, 1], flash.left > 0);
    slate(182, `${names?.[1] ?? 'BOO'} >`, names ? [7, 6, 1] : [7, 2, 1], flash.right > 0);
    board(ctx, 141, 188, 38, 10);
    const { points } = tug;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = points > 0 ? rgb([3, 7, 2]) : points < 0 ? rgb(names ? [7, 6, 1] : [7, 3, 2]) : '#FFFFFF';
    drawText(ctx, names ? forWhom(points) : signed(points), 160, 197);
    ctx.textAlign = 'left';
    if (tug.running) { // what is left of the time
        ctx.fillStyle = rgb([7, 6, 1]);
        ctx.fillRect(142, 188, Math.round((36 * tug.left) / (tug.to - tug.from)), 1);
    }
}

/** "<0.2" for the one on the left, "0.2>" for the other. */
const forWhom = (points) => `${points > 0 ? '<' : ''}${Math.abs(points).toFixed(1)}${points < 0 ? '>' : ''}`;

/** What it is all about, before the first whistle of an evening. */
export function drawCall(ctx, mobile, names = null) {
    board(ctx, 40, 113, 240, 25);
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = rgb([7, 6, 1]);
    drawText(ctx, mobile ? 'PHONE ON THE TABLE! ALL OF YOU: PULL!' : 'EVERYBODY TO THE KEYS, AND PULL!', 160, 124, 234);
    ctx.font = '7px monospace';
    ctx.fillStyle = '#FFFFFF';
    const [left, right] = names ?? ['OUR SIDE', 'LOWER VILLAGE'];
    drawText(ctx, `${mobile ? 'TAP LEFT' : 'LEFT HALF'}: ${left}   -   ${mobile ? 'TAP RIGHT' : 'RIGHT HALF'}: ${right}`, 160, 134, 234);
    ctx.textAlign = 'left';
}

/**
 * Held up beside the high striker by somebody in the first row. After a duel it stands between the
 * two of them: `side` 0 or 1 says who has got the points.
 */
export function drawTentSign(ctx, points, { x = 265, side = null } = {}) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, 160, 27, 19);
    ctx.fillRect(x + 12, 179, 3, 12);
    ctx.fillStyle = rgb([7, 7, 6]);
    ctx.fillRect(x + 1, 161, 25, 17);
    ctx.textAlign = 'center';
    ctx.font = '7px monospace';
    ctx.fillStyle = '#000000';
    drawText(ctx, 'TENT', x + 14, 168);
    ctx.font = side === null ? 'bold 8px monospace' : '7px monospace';
    ctx.fillStyle = points > 0 ? rgb([0, 4, 1]) : rgb([6, 0, 1]);
    drawText(ctx, side === null ? signed(points) : forWhom(side ? -points : points), x + 14, 177);
    ctx.textAlign = 'left';
}
