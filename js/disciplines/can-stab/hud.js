import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { drawActionButtons } from '../../shared/Hud.js';
import { box } from '../../render/woodwork.js';
import { drawMiniFlag } from '../../shared/Flags.js';
import { BIG, drawBigCan, drawKey } from './can.js';
import { DOES, FULL, LAST, STROKES } from './Drinker.js';
import { CANS } from './Round.js';
import { AAH, STABS } from './drinkers.js';
import { WASP, drawWasp } from './wasp.js';
import { BOARD, FLOOR } from './yard.js';

const PLACES = [BOARD.x + 1, BOARD.x + BOARD.w - BIG.w - 1];
const MIDDLE = 160;

/** With chalk on the side of the trailer: what everybody has needed so far, and which can it is. */
export function drawBoard(ctx, run) {
    const { x, y, w } = BOARD;
    const base = y + 9;
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
    if (!run.started) { // whose trailer it is. The upper number was changed with a different piece of chalk
        ctx.fillStyle = rgb([6, 6, 6]);
        drawText(ctx, 'COUNTRY YOUTH, AGED 18 TO 64', MIDDLE + 1, base - 1, w - 6);
        ctx.textAlign = 'left';
        return;
    }
    ctx.fillStyle = rgb([5, 5, 5]);
    drawText(ctx, run.over ? 'ALL DRY' : `CAN ${run.number + 1}/${CANS}`, MIDDLE + 1, base - 1);
    const totals = run.totals;
    const ahead = Math.abs(totals[0] - totals[1]) < 0.05 ? -1 : totals[0] < totals[1] ? 0 : 1;
    run.players.forEach((player, side) => {
        const { sponsor } = player;
        if (sponsor) drawMiniFlag(ctx, sponsor, side ? x + w - 13 : x + 3, y + 2);
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = side ? 'right' : 'left';
        ctx.fillStyle = side === ahead ? rgb([7, 6, 1]) : '#FFFFFF';
        drawText(ctx, totals[side].toFixed(1), side ? x + w - 17 : x + 18, base);
        if (!run.over) drawStrokes(ctx, side ? x + w - 58 : x + 45, y + 2, run.round.drinkers[side].strokes, run.time - (run.chalkedAt[side] ?? -9));
    });
    ctx.textAlign = 'left';
}

/** One for every gulp in one go, four in a row and the fifth across them, like on a beer mat. The last one is gold for a moment. */
function drawStrokes(ctx, x, y, strokes, age) {
    const fresh = age < 0.35 ? [7, 6, 1] : [7, 7, 7];
    for (let i = 0; i < Math.min(4, strokes); i++) box(ctx, i === strokes - 1 ? fresh : [6, 6, 6], x + 1 + i * 3, y + (i % 2), 1, 7);
    if (strokes >= STROKES) for (let i = 0; i < 13; i++) box(ctx, fresh, x + i, y + 6 - (i >> 1), 1, 1);
}

/** The two cans, as big as they feel. */
export function drawCans(ctx, run) {
    const { round } = run;
    round.drinkers.forEach((drinker, side) => {
        const { does, age, bubble, hole, left } = drinker;
        const x = PLACES[side];
        const looks = does === DOES.STAB && run.phase === 'CAN';
        drawBigCan(ctx, run.players[side], x, BIG.y, {
            left, time: run.time, hole, at: run.stabbedAt[side], bubble: looks ? bubble : null, flat: does === DOES.DONE,
            pool: looks ? null : run.pools[side], runs: does === DOES.DRINK && drinker.up >= 1,
            shakes: drinker.drinks && drinker.mouth >= FULL ? Math.floor(run.time * 14) % 2 : 0,
            hidden: does === DOES.DRINK && !drinker.drinks && round.patrol.open > 0
        });
        if (does !== DOES.STAB && !(does === DOES.WAIT && age < STABS)) return;
        const tip = does === DOES.WAIT ? BIG.y + 9 : BIG.y - 1 + (Math.floor(run.time * 3) % 2);
        drawKey(ctx, x + (BIG.w >> 1) + (does === DOES.WAIT ? Math.round(run.stabbedAt[side] * 21) : 0) - 1, tip, true);
    });
}

const FLIGHT = 1.3;     // s from the flat can to the next one
const SEAT = { x: 160, y: FLOOR - 17 };

/** Whoever has been swimming in it does not wait for the KLONK. */
export function drawWasps(ctx, run) {
    run.round.drinkers.forEach((drinker, side) => {
        if (drinker.does !== DOES.DONE) return;
        const t = Math.min(1, drinker.age / FLIGHT);
        const from = { x: PLACES[side] + (BIG.w >> 1), y: BIG.y + 4 };
        const to = { x: SEAT.x + (side ? 9 : -9), y: SEAT.y + (run.pallet ? 0 : 9) };
        const loops = Math.sin(t * Math.PI);
        const x = Math.round(from.x + (to.x - from.x) * t + Math.sin(t * 17) * 7 * loops);
        const y = Math.round(from.y + (to.y - from.y) * t - loops * 34 + Math.cos(t * 13) * 4 * loops);
        drawWasp(ctx, x - (WASP.w >> 1), y - WASP.h, { how: t < 1 ? 'flies' : 'sits', time: run.time + side * 0.8, looks: side ? -1 : 1 });
    });
}

/** What the thumb should know, in one word: [word, is it wanted]. */
export function wordFor(run, side) {
    const drinker = run.round.drinkers[side];
    const { patrol } = run.round;
    if (run.phase !== 'CAN') return ['', false];
    if (drinker.does === DOES.STAB) return ['STAB IT!', true];
    if (drinker.does === DOES.WAIT) return [drinker.shower ? 'TOO SOON!' : 'WAIT...', false];
    if (drinker.does === DOES.DONE) return [`${drinker.time.toFixed(1)}s`, false];
    if (drinker.scolded > 0) return ['BUSTED!', false];
    if (drinker.cough > 0) return ['COUGH!', false];
    if (drinker.shower > 0) return ['WET EYES', false];
    if (drinker.asleep) return ['ZZZ...', false];
    if (drinker.potted) return ['A FLOWER!', false];
    if (drinker.sings > 0) return ['HOLLADIO!', false];
    if (drinker.hic > 0) return ['HIC!', false];
    if (drinker.patted > 0) return ['PAT, PAT', false];
    if (drinker.kiss > 0) return ['SMOOCH!', false];
    if (drinker.rises > 0 || drinker.lands > 0) return ['WHEEE!', false];
    if (drinker.lent) return ['DIETER!', false];
    if (drinker.safe && patrol.open > 0 && !drinker.drinks && drinker.does === DOES.DRINK) return ['DRINK ON!', true];
    if (!drinker.safe && patrol.who === 'host' && patrol.open > 0 && patrol.does !== 'scolds') return ['HANDS OFF', false];
    if (drinker.does === DOES.EMPTY) return ['CRUSH IT!', true];
    if (drinker.drinks) return drinker.mouth >= FULL ? ['LET GO!', false] : [drinker.left < LAST ? 'LAST SIP!' : 'GLUG GLUG', true];
    if (run.time - (run.sighedAt?.[side] ?? -9) < AAH) return ['AAAH!', true];
    return [drinker.mouth > 0.1 ? 'SWALLOW' : 'HOLD=DRINK', drinker.mouth <= 0.1];
}

/** The two barrels; the rim is what still fits between the cheeks, and gold means now. */
export function drawHud(ctx, run) {
    drawCans(ctx, run);
    const { drinkers } = run.round;
    const playing = run.phase === 'CAN';
    const words = [0, 1].map((side) => wordFor(run, side));
    drawActionButtons(ctx, {
        locked: !playing || run.round.clock === null && run.round.ready,
        lockedLabel: playing ? 'STILL' : 'WAIT',
        flashA: 0,
        flashB: 0,
        mobile: run.isMobile(),
        lit: { a: playing && words[0][1], b: playing && words[1][1] },
        calls: drinkers.map((drinker) => (playing && drinker.golden ? 'NOW!' : null)),
        subs: words.map(([word], side) => word || run.players[side].name.slice(0, 11)),
        waiting: { a: playing ? drinkers[0].mouth : 0, b: playing ? drinkers[1].mouth : 0 }
    });
}

/** Says who has said it: a slate with a rim, never over the edge. */
export function drawSays(ctx, text, x, y, angry = false) {
    ctx.font = 'bold 8px monospace';
    const w = text.length * 6 + 9;
    const left = Math.max(4, Math.min(316 - w, Math.round(x - w / 2)));
    ctx.fillStyle = '#000000';
    ctx.fillRect(left - 1, y - 1, w + 2, 14);
    ctx.fillRect(Math.round(x) - 2, y + 13, 5, 3);
    ctx.fillStyle = angry ? rgb([7, 6, 1]) : '#FFFFFF';
    ctx.fillRect(left, y, w, 12);
    ctx.fillRect(Math.round(x) - 1, y + 12, 3, 3);
    ctx.fillStyle = angry ? rgb([6, 0, 0]) : '#000000';
    ctx.textAlign = 'center';
    drawText(ctx, text, left + (w >> 1) + 1, y + 10);
    ctx.textAlign = 'left';
}
