import { drawText, textWidth } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { castShadow } from '../../render/raster.js';
import { view } from '../../render/view.js';
import { box, grainAt } from '../../render/woodwork.js';
import { poured } from '../../render/occasion.js';
import { GUESTS } from '../../disciplines/table-four/guests.js';
import { FEET } from '../../shared/athlete/frontPixels.js';
import { man, woman } from '../../shared/athlete/looks.js';
import { bus } from '../../shared/athlete/rituals/props.js';
import { drawFolk } from '../../shared/fair/folk.js';
import { drawWavingFlag } from '../../shared/Flags.js';
import { FRONT, drawCowFront } from '../../shared/tent/cow.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { drawWaldi } from '../../shared/Waldi.js';
import { MAST, drawBandstand, drawBoards, drawFairground, drawMast } from '../ceremonyStage.js';
import { FLAG, drawLowerVillage, drawTheirRope, lowerVillage } from './flagPicture.js';
import { SMALL_PRINT, drawSmallPhoto } from './groupPhoto.js';
import { FLOOR, LOO, MASS, TUBA, broomAt, busAt, coupleAt, homewards, massAt, stillThere } from './lastDance.js';
import { SMALL, drawSmallPodium } from './smallPodium.js';

// The last picture: two of them dance, and everybody else goes home. lastDance.js says who and when.

const HILL = 121;                      // y of the road
const MEADOW = 146;                    // where the five run, behind the podium
const EASEL = { x: 246, y: 121 };
const HUT = { x: 6, y: 114, w: 22, h: 35 };
const MUSICIANS = {
    drums: man('m_drums', '', { shirt: 'jacket', top: 'red', hair: 'brown', style: 'short', legwear: 'brown' }),
    trombone: man('m_trombone', '', { shirt: 'jacket', top: 'red', hair: 'grey', style: 'bald', beard: 'moustache', legwear: 'brown' }),
    trumpet: man('m_trumpet', '', { shirt: 'jacket', top: 'red', hair: 'brown', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]], legwear: 'brown' }),
    horn: man('m_horn', '', { shirt: 'jacket', top: 'red', hair: 'ginger', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]], legwear: 'brown', build: 'barrel' }),
    accordion: man('m_accordion', '', { shirt: 'jacket', top: 'red', hair: 'grey', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]], legwear: 'brown' }),
    clarinet: woman('m_clarinet', '', { top: 'red', apron: 'white', hair: 'blond', style: 'braids' }),
    tuba: man('m_tuba', '', { shirt: 'jacket', top: 'red', hair: 'brown', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]], legwear: 'brown', build: 'barrel' })
};
const CASES = { drums: [15, 15], trombone: [17, 5], trumpet: [9, 5], horn: [10, 9], accordion: [11, 10], clarinet: [8, 3], tuba: [0, 0] };

const flip = (time, pace) => Math.floor(time * pace) % 2;
const glyph = (ctx, text, x, y, colour = [7, 7, 7], font = '6px monospace') => { ctx.font = font; ctx.textAlign = 'left'; ctx.fillStyle = rgb(colour); drawText(ctx, text, x, y); };
const zzz = (ctx, x, y, time, n) => { const age = (time * 0.4 + n * 0.37) % 1; glyph(ctx, 'Z', Math.round(x + age * 6), Math.round(y - age * 12)); };

/** On the block of the winner. She has waited for this since the opening. */
function drawHisMass(ctx, time) {
    const { stands, lifted, left, gone } = massAt(time);
    if (!stands || gone) return;
    const [x, y] = [SMALL.winner.x, SMALL.winner.y - Math.round(lifted * 4)];
    const tips = lifted === 1 && left > 0 ? 1 : 0;
    box(ctx, '#000000', x - 5, y - 11 - tips, 10, 11 + tips);
    box(ctx, '#000000', x + 4, y - 9, 4, 7);
    box(ctx, [6, 6, 7], x + 5, y - 8, 2, 5);
    box(ctx, [6, 6, 7], x - 4, y - 10, 8, 9);
    const full = Math.round(left * 7);
    if (full) box(ctx, poured([7, 6, 0]), x - 4, y - 1 - full, 8, full);
    if (full) box(ctx, '#FFFFFF', x - 4, y - 2 - full, 8, 2);
    box(ctx, '#FFFFFF', x - 3, y - 7, 1, 4);
}

function drawHut(ctx, time) {
    const x = view.wing > 24 ? view.left + 16 : HUT.x;
    const { y, w, h } = HUT;
    const opens = time > LOO.opens && time < LOO.shuts;
    box(ctx, '#000000', x - 1, y, w + 2, h);
    box(ctx, [4, 2, 1], x, y + 1, w, h - 2);
    for (let i = 3; i < w; i += 4) box(ctx, [3, 1, 0], x + i, y + 6, 1, h - 7);
    box(ctx, '#000000', x - 3, y - 2, w + 6, 6);
    box(ctx, [6, 1, 1], x - 2, y - 1, w + 4, 4);
    box(ctx, '#000000', x + 4, y + 9, 14, h - 10);
    if (opens) {
        box(ctx, [1, 0, 1], x + 5, y + 10, 12, h - 12);
        box(ctx, [5, 3, 1], x + 1, y + 9, 4, h - 10); // the door, wide open
        const blink = time % 2.1 < 0.12;
        for (const dx of [7, 12]) { box(ctx, '#FFFFFF', x + dx, y + 15 + (blink ? 1 : 0), 4, blink ? 1 : 4); if (!blink) box(ctx, '#000000', x + dx + 2, y + 16, 2, 2); }
        box(ctx, '#000000', x + 7, y + 14, 4, 1); box(ctx, '#000000', x + 13, y + 14, 3, 1); // is it over already?
    } else {
        box(ctx, [5, 3, 1], x + 5, y + 10, 12, h - 12);
        box(ctx, '#000000', x + 9, y + 13, 4, 4); box(ctx, '#000000', x + 10, y + 12, 2, 1); // a heart
        box(ctx, [7, 5, 0], x + 14, y + 22, 2, 2);
    }
    glyph(ctx, 'WC', x + 7, y - 4, [7, 7, 7]);
    if (opens && time > LOO.opens + 0.5) bubble(ctx, 'OVER? ALREADY?', Math.max(view.left + 4, x - 2), y - 24, x + 12);
}

/** What the hats and the horns have left on the boards, as long as the broom has not been there. */
function drawConfetti(ctx, reach) {
    const swept = view.left + reach * (view.width + 10);
    for (let i = 0; i < 90; i++) {
        const x = view.left + Math.floor(grainAt(i, 3) * view.width);
        if (x < swept) continue;
        box(ctx, [[7, 1, 1], [7, 6, 0], [1, 5, 7], [7, 7, 7], [2, 6, 1]][i % 5], x, 157 + Math.floor(grainAt(i, 8) * 20), 2, 1);
    }
}

/** Nobody has ever seen more of him than this. */
export function drawBroom(ctx, { push, reach, leaves }) {
    const x = Math.round(view.left - 24 + reach * (view.width + 10) - (1 - push) * 12 - leaves * (view.width + 40));
    const long = x - 12 - view.left; // as long as it has to be
    for (let i = 0; i < long; i++) { const y = 170 - Math.round((i / long) * 34); box(ctx, '#000000', x - 12 - i, y, 1, 4); box(ctx, [6, 4, 1], x - 12 - i, y + 1, 1, 2); }
    box(ctx, '#000000', x - 13, 167, 14, 11);
    box(ctx, [5, 2, 0], x - 12, 168, 12, 3);
    for (let i = 0; i < 12; i++) box(ctx, i % 2 ? [7, 6, 2] : [6, 4, 1], x - 12 + i + Math.round(push), 171, 1, 6);
    if (push < 1 && !leaves) for (let i = 0; i < 5; i++) box(ctx, [6, 5, 4], x + 3 + i * 3, 176 - ((i * 5) % 7), 2, 1);
}

/** The five from the bus of 1962. It has come, and it does not stop. */
function drawTravellers(ctx, time) {
    const { bus: x, five } = busAt(time);
    if (x !== null) {
        ctx.save();
        ctx.translate(0, HILL - FEET);
        bus(ctx, x, time);
        ctx.restore();
    }
    return () => five?.forEach((fx, i) => {
        const y = MEADOW + (i % 2) * 3;
        drawFolk(ctx, GUESTS[i].look, `run_${Math.floor(time * 9 + i) % 4}`, fx, y);
        const colour = [[4, 2, 1], [6, 1, 1], [3, 1, 0], [1, 3, 5], [2, 2, 2]][i];
        box(ctx, '#000000', fx - 17, y - 16 - flip(time + i * 0.1, 9), 11, 9); box(ctx, colour, fx - 16, y - 15 - flip(time + i * 0.1, 9), 9, 7); box(ctx, '#000000', fx - 13, y - 18 - flip(time + i * 0.1, 9), 3, 2);
        if (!i) bubble(ctx, 'WAIT!', fx - 4, y - 54, fx + 4);
    });
}

function drawTuba(ctx, { x, y }, time) { // nobody holds it any more, and it is not empty either
    const [left, top] = [x - 1, y - 25];
    box(ctx, '#000000', left + 2, top, 15, 6); box(ctx, [6, 4, 0], left + 3, top + 1, 13, 4); box(ctx, [7, 6, 2], left + 3, top + 1, 13, 1);
    box(ctx, '#000000', left + 5, top + 6, 9, 5); box(ctx, [7, 5, 0], left + 6, top + 6, 7, 5);
    box(ctx, '#000000', left, top + 10, 18, 14); box(ctx, [7, 5, 0], left + 1, top + 11, 16, 12); box(ctx, [5, 3, 0], left + 1, top + 20, 16, 3);
    box(ctx, '#000000', left + 5, top + 14, 8, 7);
    box(ctx, time < TUBA.dark ? [7, 7, 3] : [1, 0, 1], left + 6, top + 15, 6, 5); // a window
    box(ctx, '#000000', left + 9, top + 15, 1, 5);
    if (time < TUBA.dark && time % 9 > 4 && time % 9 < 5.5) box(ctx, [1, 0, 1], left + 10, top + 16, 2, 4); // somebody walks past
}

function drawEasel(ctx, looks) {
    const { x, y } = EASEL;
    for (const [from, to] of [[8, 0], [SMALL_PRINT.w - 8, SMALL_PRINT.w]]) for (let i = 0; i < 56; i++) { const at = Math.round(x + from + ((to - from) * i) / 56); box(ctx, '#000000', at - 1, y - 4 + i, 4, 1); box(ctx, [6, 4, 1], at, y - 4 + i, 2, 1); }
    box(ctx, '#000000', x - 3, y + SMALL_PRINT.h + 1, SMALL_PRINT.w + 6, 4); box(ctx, [6, 4, 1], x - 2, y + SMALL_PRINT.h + 2, SMALL_PRINT.w + 4, 2);
    drawSmallPhoto(ctx, looks, x, y);
}
/** Whoever wants to see it from close up. */
export const onEasel = (vx, vy) => vx >= EASEL.x - 4 && vx <= EASEL.x + SMALL_PRINT.w + 4 && vy >= EASEL.y - 6 && vy <= EASEL.y + SMALL_PRINT.h + 8;

/**
 * @param {object} scene time; looks: of everybody who has taken part, best first; sponsor of the winner; band and beat; he, she: Actors, already in
 *        their pose of the moment; blush: his
 */
export function drawDancePicture(ctx, { time, looks, sponsor, band, beat, he, she, blush = 0 }) {
    drawFairground(ctx, time * 0.5, () => {});
    const five = drawTravellers(ctx, time);
    drawMast(ctx);
    if (sponsor) drawWavingFlag(ctx, sponsor, MAST.x + 3, FLAG.to, time * 0.6, 2);
    drawHut(ctx, time);
    five();
    const cow = { x: SMALL.winner.x - (FRONT.w >> 1), feet: 152 };
    drawCowFront(ctx, cow.x, cow.feet, time, { mood: time > MASS.sniffs && time < MASS.drinks || time > MASS.empty && time < MASS.empty + 1 ? 'moos' : time > MASS.empty ? 'proud' : 'waits' });
    drawBoards(ctx);
    drawBandstand(ctx, () => {
        const here = band.players.filter(({ part }) => stillThere(part, time));
        const tuba = band.players.find(({ part }) => part === 'tuba');
        band.draw(ctx, { beat, meter: '3/4', swaying: true, players: here });
        if (!stillThere('tuba', time)) drawTuba(ctx, tuba, time);
    });
    const others = lowerVillage(1, time * 0.4); // still there, and fast asleep
    drawTheirRope(ctx, FLAG.to, others);
    drawLowerVillage(ctx, others, time, { asleep: true });
    others.forEach(({ hand: [x, y] }, i) => { if (i < 2) zzz(ctx, x + 8, y + 2, time, i); });
    drawSmallPodium(ctx);
    drawHisMass(ctx, time);
    drawTheHen(ctx, SMALL.x + 78, SMALL.y + 14, { kind: 'sits' });
    if (time > MASS.empty + 0.3 && time < MASS.empty + 1.5) bubble(ctx, 'MMMUH.', SMALL.winner.x + 14, 84, SMALL.winner.x + 16);

    const broom = broomAt(time);
    drawConfetti(ctx, broom ? broom.reach : time > 25 ? 1 : 0);
    drawEasel(ctx, looks);
    drawWaldi(ctx, 62, FLOOR + 5, { down: 7 });
    zzz(ctx, 70, FLOOR - 8, time, 2);
    for (const { part, since, way } of homewards(time)) {
        const { x } = band.players.find((player) => player.part === part);
        const [wide, high] = CASES[part];
        const [fx, fy] = [x + way, FLOOR + 1];
        if (fx > view.right + 24) continue;
        castShadow(ctx, fx, fy, 8);
        drawFolk(ctx, MUSICIANS[part], since < 0.4 ? 'stand_0' : `walk_${Math.floor(time * 6) % 4}`, fx, fy);
        if (wide) { box(ctx, '#000000', fx + 6, fy - 5 - high, wide + 2, high + 2); box(ctx, [2, 1, 1], fx + 7, fy - 4 - high, wide, high); box(ctx, [6, 5, 1], fx + 7 + (wide >> 1), fy - 4 - high, 1, 2); }
        const words = part === 'tuba' ? 'IT STAYS HERE.' : 'SERVUS.';
        if (since > 0.3 && since < 2.2) bubble(ctx, words, Math.min(view.right - 8 - textWidth(words, '6px monospace'), fx - 12), fy - 56, fx);
    }

    const { he: him, she: her, hers } = coupleAt(time);
    castShadow(ctx, Math.round((him.x + her.x) / 2), FLOOR, him.pose === 'dance' ? 17 : 8);
    const both = [() => she.draw(ctx, her.x, FLOOR, { flip: her.flip }), () => he.draw(ctx, him.x, FLOOR, { flip: him.flip, blush })];
    (hers ? both.reverse() : both).forEach((draw) => draw());
    if (broom) drawBroom(ctx, broom);
}
