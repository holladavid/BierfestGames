import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { box } from '../../render/woodwork.js';
import { drawMiniFlag } from '../../shared/Flags.js';
import { board, drawActionButtons } from '../../shared/Hud.js';
import { drawHand } from './hand.js';

const SLATES = [{ x: 6, w: 100 }, { x: 214, w: 100 }];  // in the two corners in front, two players on each
const ROW = 10;
const CAPS = 5;

const accentOf = (player) => player.sponsor?.ui_accent || rgb([5, 5, 5]);

/** What everybody has, cap by cap: chalk on two slates. Whose turn it is has a hand beside it. */
function drawSlates(ctx, run) {
    const { players, current, time } = run;
    const slates = players.length > 2 ? [players.slice(0, 2), players.slice(2)] : players.map((player) => [player]);
    slates.forEach((rows, s) => {
        const { x, w } = SLATES[s];
        const y = 198 - rows.length * ROW;
        board(ctx, x, y, w, rows.length * ROW, rgb([1, 1, 1]));
        rows.forEach((player, r) => {
            const i = (players.length > 2 ? s * 2 : s) + r;
            const top = y + r * ROW;
            const on = i === current;
            if (on) box(ctx, [2, 2, 3], x, top, w, ROW);
            if (player.sponsor) drawMiniFlag(ctx, player.sponsor, x + 2, top + 1);
            ctx.font = '6px monospace';
            ctx.fillStyle = on && Math.floor(time * 3) % 2 ? '#FFFFFF' : accentOf(player);
            drawText(ctx, player.name.slice(0, 7), x + 16, top + 8, 28);
            const caps = run.capsOf(i);
            const still = ['SLIDE', 'TRICK'].includes(run.phase) ? run.cap : null; // nobody knows yet
            for (let c = 0; c < CAPS; c++) {
                const cap = caps[c];
                const settled = cap && cap !== still;
                ctx.fillStyle = settled ? (cap.points >= 8 ? '#00FF49' : cap.points ? '#FFFFFF' : rgb([7, 2, 1])) : rgb([3, 3, 3]);
                const text = settled ? (cap.points === 10 ? 'X' : cap.points || '-') : '.';
                drawText(ctx, `${text}`, x + 47 + c * 7, top + 8);
            }
            ctx.textAlign = 'right';
            ctx.fillStyle = rgb([7, 6, 1]);
            ctx.font = 'bold 8px monospace';
            drawText(ctx, `${run.sumOf(i) - (caps.includes(still) ? still.points : 0)}`, x + w - 2, top + 9);
            ctx.textAlign = 'left';
        });
    });
}

export function drawHud(ctx, run) {
    const { phase, finger } = run;
    drawHand(ctx, run);
    if (phase === 'OVER') return;
    const aims = phase === 'AIM';
    const slides = phase === 'SLIDE';
    drawActionButtons(ctx, {
        locked: !aims && !slides,
        flashA: 0,
        flashB: run.puffed && run.time - run.puffed < 0.1 ? 0.2 : 0,
        mobile: run.isMobile(),
        lit: { a: aims, b: slides && finger.breath > 0.1 },
        subs: [aims && finger.locked !== null ? 'LET GO!' : 'HOLD', 'BLOW!'],
        waiting: { a: aims ? finger.bent : 0, b: slides ? 1 - finger.breath : 0 }
    });
    drawSlates(ctx, run);
}
