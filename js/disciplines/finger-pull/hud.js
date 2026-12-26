import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { box } from '../../render/woodwork.js';
import { board, drawActionButtons } from '../../shared/Hud.js';
import { LIMIT } from './Bout.js';

const MIDDLE = 160;
const GAUGE = { y: 178, half: 58 };

export const accentOf = (player) => player.sponsor?.ui_accent || rgb([5, 5, 5]);

/** Rounds won, on a slate that hangs from the roof between the two. */
export function drawScore(ctx, wins, round, over) {
    board(ctx, 126, 47, 68, 23);
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = rgb([7, 6, 1]);
    drawText(ctx, `${wins[0]} : ${wins[1]}`, MIDDLE, 61);
    ctx.font = '6px monospace';
    ctx.fillStyle = '#AAAAAA';
    drawText(ctx, over ? 'FINISHED' : `ROUND ${round}`, MIDDLE, 68);
    ctx.textAlign = 'left';
}

/** How far it is to the edge, for both: big enough for whoever only has half an eye for it. */
export function drawGauge(ctx, { bout, players, phase }) {
    const { y, half } = GAUGE;
    board(ctx, MIDDLE - half - 6, y, half * 2 + 12, 16);
    [-1, 1].forEach((side, i) => { // whoever gets the knot home has won
        ctx.fillStyle = accentOf(players[i]);
        ctx.fillRect(side < 0 ? MIDDLE - half - 5 : MIDDLE + half - 1, y + 3, 6, 9);
    });
    ctx.fillStyle = rgb([5, 2, 0]);
    ctx.fillRect(MIDDLE - half + 1, y + 6, half * 2 - 2, 3);
    ctx.fillStyle = rgb([7, 4, 1]);
    ctx.fillRect(MIDDLE - half + 1, y + 6, half * 2 - 2, 1);
    ctx.fillStyle = rgb([5, 5, 5]);
    for (let i = -3; i <= 3; i++) ctx.fillRect(MIDDLE + i * 14, y + (i ? 10 : 2), 1, i ? 2 : 11);
    const at = MIDDLE - Math.round(bout.pull * (half - 3));
    const hot = Math.abs(bout.pull) > 0.6 && Math.floor(bout.time * 8) % 2;
    box(ctx, '#000000', at - 4, y + 2, 9, 11);
    box(ctx, hot ? '#FFFFFF' : [7, 0, 1], at - 3, y + 3, 7, 9);
    box(ctx, [7, 5, 4], at - 3, y + 3, 7, 2);
    if (phase !== 'PULL') return;
    ctx.fillStyle = rgb(LIMIT - bout.time < 5 ? [7, 2, 0] : [5, 4, 1]); // what is left of the time
    ctx.fillRect(MIDDLE - half, y + 14, Math.round(half * 2 * (1 - bout.time / LIMIT)), 1);
}

const wordFor = (puller) => (puller.gasp > 0 ? 'NO AIR!' : puller.holding ? 'PULLING' : puller.breath < 1 ? 'BREATHING' : 'HOLD=PULL');

/** The two barrels: green while their player pulls, and the rim is the breath. */
export function drawHud(ctx, { bout, phase, players, isMobile }) {
    const { pullers } = bout;
    const [a, b] = pullers;
    const pulling = phase === 'PULL';
    drawActionButtons(ctx, {
        locked: !pulling,
        lockedLabel: phase === 'READY' ? 'STILL' : 'WAIT',
        flashA: 0,
        flashB: 0,
        mobile: isMobile(),
        lit: { a: pulling && a.holding, b: pulling && b.holding },
        subs: pulling ? pullers.map(wordFor) : players.map(({ name }) => name.slice(0, 11)),
        waiting: { a: pulling ? 1 - a.breath : 0, b: pulling ? 1 - b.breath : 0 }
    });
}
