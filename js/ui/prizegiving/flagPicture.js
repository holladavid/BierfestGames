import { drawText } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { castShadow } from '../../render/raster.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { BRIGADE, LOWER, drawFolk, drawRunner } from '../../shared/fair/folk.js';
import { drawWavingFlag } from '../../shared/Flags.js';
import { board } from '../../shared/Hud.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { MAST, drawBandstand, drawBoards, drawFairground, drawMast } from '../ceremonyStage.js';
import { ALONE, CALLED, ENOUGH } from './Heave.js';
import { drawSmallPodium } from './smallPodium.js';
import { drawTribune } from './tribune.js';

// The picture with the flag: whoever has taken part at one end of the rope, the Lower Village at the other. Heave.js says who is winning.

/** y of the flag behind the band and at the top; it is twice as large as elsewhere. */
export const FLAG = { from: 96, to: 31, high: 48 };
const GROUND = 169;
const GRIP = 16;             // px above the ground at which they hold the rope...
const REACH = 12;            // ...and in front of themselves
const FIRST = 178;           // x of the winner, who is nearest to the mast
const APART = 21;
const BACKWARDS = 18;        // px that they get back until it is up there
const THEM = { x: 236, apart: 19, long: 39 }; // x of the first of the others below the mast; px from the hands to the feet of somebody who hangs there
const LIFTS = 0.55;          // of their way, from when on there is no ground any more below the first
const ROPE = 4;              // px of it that are left between the flag and his hands in the end
const GRASP = 5;             // px above the soles at which the next one has got hold of him
const MARKS = ['9.0', '10', '4.5']; // Clara has seen it done faster, Dieter likes everything that goes up, and Svetlana did not care for the landing
const MARKED = 0.3;           // s after which they have made up their minds
const MEDALS = [[7, 6, 0], [6, 6, 7], [6, 3, 1]];

const flip = (time, pace) => Math.floor(time * pace) % 2;
const ease = (t) => t * t * (3 - 2 * t);
const ramp = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));

/** A rope from one point to the next, two pixels thick. */
function rope(ctx, points) {
    for (const [colour, dy, h] of [['#000000', -1, 4], [[6, 5, 3], 0, 2]]) points.slice(1).forEach(([x1, y1], i) => {
        const [x0, y0] = points[i];
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let k = 0; k <= steps; k++) box(ctx, k % 5 === 3 && h === 2 ? [4, 3, 1] : colour, Math.round(x0 + ((x1 - x0) * k) / steps) - (h === 4 ? 1 : 0), Math.round(y0 + ((y1 - y0) * k) / steps) + dy, h === 4 ? 4 : 2, h);
    });
}

/**
 * Where the Lower Village is, once it has been pulled into the picture: hands and feet of each of the four. The first one has the rope and goes up with the
 * flag, the second one has his legs, and the other two have still got ground below them and pull. `hangs`: whose legs are in the air.
 */
export function lowerVillage(dragged, time) {
    const corner = FLAG.from + (FLAG.to - FLAG.from) * dragged + FLAG.high - 4;
    const slides = ease(ramp(dragged, 0, LIFTS));
    const up = ease(ramp(dragged, LIFTS, 0.97));
    const swings = Math.sin(time * 2.6) * 2.4 * up;
    const stands = LOWER.map((look, i) => {
        const from = view.right + 14 + i * THEM.apart;
        const x = Math.round(from + (THEM.x + i * THEM.apart - from) * slides);
        return { look, hangs: false, hand: [x - REACH, GROUND - GRIP], feet: [x, GROUND] };
    });
    if (up <= 0) return stands;
    const hanging = (i, x, y) => ({ look: LOWER[i], hangs: true, hand: [Math.round(x), Math.round(y)], feet: [Math.round(x), Math.round(y) + THEM.long] });
    const top = GROUND - THEM.long + (corner + ROPE - GROUND + THEM.long) * up;
    const first = hanging(0, THEM.x + (MAST.x + 9 - THEM.x) * up + swings, top);
    const legs = first.feet[1] - GRASP;
    const second = legs + THEM.long <= GROUND ? hanging(1, first.feet[0] + swings, legs) : { ...stands[1], hand: [first.feet[0] + 2, Math.min(legs, GROUND - GRIP)], feet: [first.feet[0] + 2 + REACH, GROUND] };
    const pulls = second.hangs ? second.feet[0] + 2 : second.hand[0] + THEM.apart;
    return [first, second, ...[0, 1].map((k) => ({ ...stands[2 + k], hand: [pulls + k * THEM.apart, GROUND - GRIP], feet: [pulls + k * THEM.apart + REACH, GROUND] }))];
}

/** Their end of the rope, from the lower corner of the flag to whoever has got hold of it. */
export const drawTheirRope = (ctx, flagY, others) => rope(ctx, [[MAST.x + 4, flagY + FLAG.high - 4], ...(others[0].hangs ? others.slice(0, 1) : others).map(({ hand }) => hand)]);

/** The four of them; `asleep`: it has been a long night, but they have still not let go. */
export function drawLowerVillage(ctx, others, time, { heaves = false, asleep = false } = {}) {
    [...others.entries()].reverse().forEach(([i, { look, hangs, feet: [x, y] }]) => { // whoever is held is in front of whoever holds him
        if (x > view.right + 30) return;
        castShadow(ctx, x, GROUND, hangs ? 5 : 8);
        if (hangs) drawFolk(ctx, look, `hang_${flip(time + i * 0.31, asleep ? 0.7 : 5)}`, x, y, { flip: true });
        else if (asleep) drawFolk(ctx, look, `sleep_${flip(time + i, 0.8)}`, x + 14, GROUND - 2 + i, { flip: true });
        else drawFolk(ctx, look, `pull_${heaves ? 1 : flip(time + i * 0.2, 3)}`, x, y, { flip: true });
        if (!hangs && heaves) box(ctx, [6, 5, 4], x + 11, y - 1, 3, 2);
    });
}

/** `players`: best first, for the first one is nearest to the mast. */
export function ropeTeam(players, heave) {
    const step = Math.min(APART, 150 / Math.max(1, players.length - 1));
    const back = Math.round(BACKWARDS * heave.dragged);
    return players.map((player, i) => ({ player, x: Math.round(FIRST - i * step) - back, y: GROUND + (i % 2) }));
}

function drawTeam(ctx, team, { heave, time, isUp }) {
    const holds = time > CALLED - 0.35;
    team.forEach(({ player, x, y }, i) => {
        const leans = heave.isRuck || time - heave.pulled < 0.12 ? 1 : 0;
        const pose = isUp ? `win_${flip(time + i * 0.17, 4)}` : holds ? `pull_${leans}` : time > ALONE ? 'stand_0' : `clap_${flip(time + i * 0.1, 4)}`;
        castShadow(ctx, x, y, 8);
        drawRunner(ctx, player.look, pose, x, y);
        if (i < MEDALS.length) { box(ctx, '#000000', x + (holds && !isUp ? -3 : -1), y - 20, 4, 4); box(ctx, MEDALS[i], x + (holds && !isUp ? -2 : 0), y - 19, 2, 2); }
        if (holds && !isUp && leans && heave.isRuck) box(ctx, [6, 5, 4], x - 13 - flip(time + i, 9) * 3, y - 1, 3, 2); // heels in the boards
    });
}

const SLATE = { x: 64, y: 29, w: 80, h: 25 };
/** What everybody shouts, and how many hands there are on the rope. */
function drawShout(ctx, heave, time) {
    if (!heave.isPulling) return;
    const ruck = heave.isRuck;
    const { x, y, w, h } = SLATE;
    board(ctx, x, y + (ruck ? 1 : 0), w, h);
    ctx.save();
    ctx.font = `bold ${ruck ? 12 : 8}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb(ruck ? [7, 6, 0] : [6, 6, 6]);
    drawText(ctx, ruck ? 'RUCK!' : 'HAU...', x + (w >> 1), y + (ruck ? 15 : 12));
    ctx.restore();
    for (let i = 0; i < ENOUGH; i++) box(ctx, i < heave.taps ? (flip(time, 8) ? [7, 7, 3] : [7, 6, 0]) : [2, 2, 3], x + 13 + i * 9, y + h - 6, 7, 3);
}

/** The fire brigade is ready for action. It has been, at least. */
function drawBrigade(ctx, heave, time) {
    if (time < ALONE) drawFolk(ctx, BRIGADE, `pull_${flip(time, 6)}`, 196, GROUND + 3);
    else {
        drawFolk(ctx, BRIGADE, `sleep_${flip(time, 0.8)}`, 206, GROUND + 7);
        const age = (time * 0.5) % 1;
        ctx.font = '6px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = rgb([7, 7, 7]);
        drawText(ctx, 'Z', 226 + Math.round(age * 6), GROUND - 6 - Math.round(age * 12));
    }
}

/**
 * @param {object} scene heave; players: who has taken part, best first; sponsor of the winner; band and beat; village: draws the first row;
 *        sparks: fireworks, painted between the sky and the mast
 */
export function drawFlagPicture(ctx, { heave, players, sponsor, band, beat, village, sparks = () => {} }) {
    const { time, height, dragged } = heave;
    const isUp = heave.up !== null && time >= heave.up;
    const flagY = Math.round(FLAG.from + (FLAG.to - FLAG.from) * height);
    drawFairground(ctx, time);
    drawTribune(ctx, time, isUp && time - heave.up > MARKED ? { marks: MARKS, since: time - heave.up - MARKED } : {});
    sparks();
    drawMast(ctx);
    if (sponsor) drawWavingFlag(ctx, sponsor, MAST.x + 3, flagY, time, 2);
    drawBoards(ctx);
    drawBandstand(ctx, () => band.draw(ctx, { beat, swaying: isUp }));
    drawSmallPodium(ctx);

    const team = ropeTeam(players, heave);
    const others = lowerVillage(dragged, time);
    const pulley = [MAST.x, MAST.top + 5];
    const ends = team.at(-1) ?? { x: FIRST, y: GROUND };
    const taut = time > CALLED - 0.35 || time < ALONE;
    const hands = time < ALONE ? [[196 + REACH, GROUND + 3 - GRIP]] : [[(team[0]?.x ?? FIRST) + REACH + 2, GROUND - GRIP]];
    if (!isUp) rope(ctx, taut ? [pulley, ...hands, [time < ALONE ? 180 : ends.x - 4, GROUND - GRIP + 2], [(time < ALONE ? 180 : ends.x - 4) - 8, GROUND + 1]] : [pulley, [MAST.x - 6, GROUND - 40], [MAST.x - 22, GROUND + 2], [MAST.x - 40, GROUND + 2]]);
    const there = others[0].hand[0] < view.right + 20;
    drawTheirRope(ctx, flagY, there ? others : [{ hand: [view.right + 6, GROUND - GRIP] }]);
    if (there) drawLowerVillage(ctx, others, time, { heaves: heave.isRuck });
    drawBrigade(ctx, heave, time);
    drawTeam(ctx, team, { heave, time, isUp });
    village();
    drawShout(ctx, heave, time);

    if (time > ALONE + 0.1 && time < CALLED - 0.1) bubble(ctx, 'IT IS STUCK.', 150, 118, 190);
    else if (!isUp && dragged > 0.08 && dragged < LIFTS) bubble(ctx, 'OH. GOOD MORNING.', Math.min(view.right - 78, 236), 124, others[0].feet[0] - 2);
    else if (isUp && time - heave.up > 0.5) bubble(ctx, 'WE ARE NOT LETTING GO!', 112, 92, 210);
}
