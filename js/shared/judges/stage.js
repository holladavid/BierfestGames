/**
 * The jury's stand in the tent and everything on it that is not a judge: the desk with the
 * cards, their speech bubbles, and the high striker that shows the total.
 */
import { inCone, inLight, litWide } from '../../render/light.js';
import { paintedWide } from '../../render/painted.js';
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { board } from '../Hud.js';
import { boxOn, bunting, canvasRoof, post, stageFloor, tableCloth } from '../tent/scenery.js';
import { drawSlip, placesIn } from '../tent/tableLife.js';
import { view } from '../../render/view.js';
import { flight, flightTime } from './director.js';

export const DESK = 107;      // its top edge
const DESK_FOOT = 142;
const BUBBLE = { y: 145, h: 13, w: 90 };
const STRIKER = { x: 58, y: 163, w: 204, h: 15, from: 66, to: 191, bell: 198 };
/** After a duel there is one for each of the two. */
export const PAIR = [6, 176].map((x) => ({ x, y: 163, w: 138, h: 15, from: x + 7, to: x + 85, bell: x + 92 }));

const hall = litWide(DESK, (ctx, from, to) => {
    const box = boxOn(ctx);
    box([1, 0, 1], from, 24, to - from, DESK - 24);
    canvasRoof(box, from, to);
    bunting(box, from, to);
    [-52, 18, 112, 204, 298, 368].forEach((x) => post(box, x, 24, DESK));
});
const floor = paintedWide(200 - DESK_FOOT, (ctx, from, to) => {
    ctx.translate(0, -DESK_FOOT);
    stageFloor(boxOn(ctx), DESK_FOOT, from, to);
});

const desk = paintedWide(DESK_FOOT - DESK, (ctx, from, to) => {
    const box = boxOn(ctx);
    tableCloth(box, from, 0, to - from, DESK_FOOT - DESK);
});

/**
 * The lamps are on the judges: roof and crowd stay in the dark behind them, except where a lamp passes.
 * `lamps`: [{ x, strong }], from the roof onto whoever is at x.
 */
export function drawBackdrop(ctx, tent, lamps = []) {
    const behind = () => {
        hall(ctx);
        tent.drawFarCrowd(ctx, { up: 8, bottom: DESK });
    };
    inLight(ctx, 'lower', behind);
    for (const { x, strong } of lamps) inCone(ctx, { x, top: 24, narrow: 7, bottom: DESK, wide: 43 }, strong ? 'beam' : null, behind);
    floor(ctx, DESK_FOOT);
    tent.drawHangings(ctx);
    tent.drawBulbs(ctx);
}

/** What visitors have pinned to the cloth beside the jury, as far as there is room for it. */
const SLIPS = [['BRIBES', 'BACK DOOR'], ['QUEUE HERE', 'NO PUSHING'], ['COMPLAINTS', 'ASK THE COW'], ['DIETER', 'IS TAKEN']];
const SLIP = 48;

export function drawDesk(ctx) {
    desk(ctx, DESK);
    const places = [...placesIn(view.left + view.edge + 3, 26, SLIP), ...placesIn(294, view.right - view.edge - 3, SLIP)];
    places.forEach((x, i) => drawSlip(ctx, x, DESK + 9, SLIP, SLIPS[i % SLIPS.length]));
}

export const cardColour = (score) => (score >= 8.0 ? [0, 6, 1] : score >= 5.0 ? [7, 4, 0] : [7, 0, 0]);

/** A card on the desk: face down as long as `score` is null. `turn` 0..1 while it is put down. */
export function drawCard(ctx, cx, score, turn = 1) {
    const y = 113 - Math.round((1 - turn) * 4);
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 21, y - 1, 42, 16);
    if (score === null) {
        ctx.fillStyle = rgb([5, 3, 1]);
        ctx.fillRect(cx - 20, y, 40, 14);
        ctx.fillStyle = rgb([3, 1, 0]);
        ctx.fillRect(cx - 18, y + 2, 36, 10);
        ctx.fillStyle = rgb([7, 5, 0]);
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, '?.?', cx, y + 11);
        ctx.textAlign = 'left';
        return;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 20, y, 40, 14);
    ctx.fillStyle = rgb(cardColour(score));
    ctx.fillRect(cx - 19, y + 1, 38, 12);
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    drawText(ctx, score.toFixed(1), cx + 1, y + 11);
    ctx.fillStyle = '#FFFFFF';
    drawText(ctx, score.toFixed(1), cx, y + 10);
    ctx.textAlign = 'left';
}

/** The paddle of limbs.js once more, for whoever has to hold up two of them. */
export function drawSecondCard(ctx, x, y, { w, h }) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y - 1, w, h + 2);
    ctx.fillRect(x - 1, y, w + 2, h);
    ctx.fillStyle = rgb([6, 4, 1]);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

/** What the player's trick did to a card. */
export function drawBonusTag(ctx, x, bonus, y = 115) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y, 21, 11);
    ctx.fillStyle = bonus > 0 ? rgb([3, 7, 2]) : rgb([7, 3, 2]);
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, `${bonus > 0 ? '+' : ''}${bonus.toFixed(1)}`, x + 10, y + 8);
    ctx.textAlign = 'left';
}

/** A small wooden sign on the cloth. */
export function drawNameSign(ctx, cx, name, weight) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 37, 130, 74, 10);
    ctx.fillStyle = rgb([5, 3, 1]);
    ctx.fillRect(cx - 36, 131, 72, 8);
    ctx.fillStyle = rgb([2, 1, 0]);
    ctx.fillRect(cx - 35, 132, 70, 7);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, `${name} ${weight}`, cx, 138);
    ctx.textAlign = 'left';
}

/** Two lines as even as possible. */
export function wrap(text, width = 14) {
    if (text.length <= width) return [text];
    const gaps = [...text.matchAll(/ /g)].map((m) => m.index);
    const middle = gaps.reduce((best, at) => (Math.abs(at - text.length / 2) < Math.abs(best - text.length / 2) ? at : best), 0);
    return middle ? [text.slice(0, middle), text.slice(middle + 1)] : [text];
}

/** A judge's words under the desk; `letters` of them have been said. */
export function drawBubble(ctx, cx, text, letters) {
    const { y, h, w } = BUBBLE;
    const lines = wrap(text);
    const width = lines.length > 1 ? Math.max(...lines.map((line) => line.length)) * 4 + 12 : text.length * 6 + 8;
    const half = Math.min(w, width) >> 1;
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - half - 1, y - 1, half * 2 + 2, h + 2);
    ctx.fillRect(cx - 4, y - 4, 7, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - half, y, half * 2, h);
    ctx.fillRect(cx - 2, y - 3, 3, 4); // points up, at whoever is speaking
    ctx.fillStyle = '#000000';
    if (lines.length === 1) {
        ctx.font = 'bold 8px monospace';
        drawText(ctx, text.slice(0, letters), cx - Math.floor((text.length * 6 - 1) / 2), y + 10);
        return;
    }
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, lines[0].slice(0, letters), cx, y + 6, w - 4);
    drawText(ctx, lines[1].slice(0, Math.max(0, letters - lines[0].length)), cx, y + 12, w - 4);
    ctx.textAlign = 'left';
}

const SHOVE = { after: 0.3, takes: 0.24 }; // s: the puck rests, then the tent leans on it

/** When the puck has got to the total, in seconds after the hammer came down; and when the tent leans on it. */
export const shoveAt = (jury) => flightTime(jury) + SHOVE.after;
export const landsAt = (jury, total = jury) => (total === jury ? flightTime(jury) : shoveAt(jury) + SHOVE.takes);

/** How far it has got: up to what the jury said, and from there to the total. */
export function strikerValue(jury, age, total = jury) {
    const shoved = total === jury ? 0 : Math.max(0, Math.min(1, (age - shoveAt(jury)) / SHOVE.takes));
    return jury * flight(age / flightTime(jury)) + (total - jury) * shoved;
}

/**
 * The high striker, lying on its side: ten points and a bell. `age` is null as long as
 * nobody has swung the hammer. `jury`: the score before the tent has had its say. `place`: one
 * of PAIR, where there are two; its puck can have the colour of the player.
 */
export function drawStriker(ctx, score, age, time, jury = score, place = STRIKER) {
    const { x, y, w, h, from, to, bell } = place;
    board(ctx, x, y, w, h);
    if (age === null) {
        ctx.fillStyle = rgb([5, 5, 5]);
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, `THE JURY IS THINKING${'.'.repeat(Math.floor(time * 3) % 4)}`, x + w / 2, y + 11);
        ctx.textAlign = 'left';
        return;
    }
    const value = strikerValue(jury, age, score);
    const landing = landsAt(jury, score);
    const landed = age >= landing;
    const at = (points) => Math.round(from + ((to - from) * points) / 10);
    ctx.fillStyle = rgb([3, 1, 0]);
    ctx.fillRect(from - 2, y + 5, to - from + 4, 5);
    for (let i = 0; i < at(value) - from; i += 2) { // the trail, from red to green
        const points = (i / (to - from)) * 10;
        ctx.fillStyle = rgb(cardColour(points));
        ctx.fillRect(from + i, y + 6, 2, 3);
    }
    for (let points = 0; points <= 10; points++) {
        ctx.fillStyle = rgb(points % 5 ? [4, 4, 4] : [7, 7, 7]);
        ctx.fillRect(at(points), y + (points % 5 ? 12 : 11), 1, points % 5 ? 2 : 3);
    }
    // the puck, and the bell waiting for it
    ctx.fillStyle = '#000000';
    ctx.fillRect(at(value) - 3, y + 2, 7, 11);
    ctx.fillStyle = place.puck ?? rgb([7, 6, 1]);
    ctx.fillRect(at(value) - 2, y + 3, 5, 9);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(at(value) - 2, y + 3, 1, 9);
    const ringing = landed && score >= 9.5 && age < landing + 1.4;
    const swing = ringing ? (Math.floor(age * 16) % 2 ? 1 : -1) : 0;
    ctx.fillStyle = rgb(landed && score >= 9.5 ? [7, 7, 3] : [6, 4, 0]);
    ctx.fillRect(bell + 1 + swing, y + 3, 3, 2);
    ctx.fillRect(bell + swing, y + 5, 5, 4);
    ctx.fillRect(bell - 1 + swing, y + 9, 7, 1);
    ctx.fillRect(bell + 2 - swing, y + 10, 1, 2);

    ctx.fillStyle = landed && Math.floor(age * 8) % 2 && age < landing + 0.6 ? '#FFFFFF' : rgb(cardColour(value));
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    drawText(ctx, value.toFixed(1), x + w - 1, y + 14);
    ctx.textAlign = 'left';
}

/** What to press, on a slate between the people of the first row. */
export function drawPrompt(ctx, text, bright) {
    board(ctx, 82, 186, 156, 10);
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = bright ? '#00FF00' : rgb([0, 4, 1]);
    drawText(ctx, text, 160, 195, 152);
    ctx.textAlign = 'left';
}
