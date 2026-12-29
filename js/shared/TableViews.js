import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { box, chalkDust, chalkLine } from '../render/woodwork.js';
import { drawFrontFigure } from './athlete/front.js';
import { getLook } from './athlete/looks.js';
import { drawMiniFlag } from './Flags.js';
import { board } from './Hud.js';
import { WRITTEN, drawSlate, reads } from './inn/slate.js';
import { formatValue } from './metrics.js';
import { drawFigureFrame } from './Overlays.js';
import { stanceAt } from './promille.js';

// The boxes that open and close a turn that belongs to a whole table: up to four who play one after the
// other. The first one in the row begins.

const MIDDLE = 160;
const FRAME = { w: 44, h: 70 };
const READS = 2.2;          // s for one of the tricks

const accentOf = (player) => player.sponsor?.ui_accent || '#FFDB00';

/**
 * `perks`: what everybody's trick does here (DisciplineRunner.trick), one after the other in the last line.
 * `bests`: the short card, if all of them have played it before; what each has done stands below the name.
 */
export function drawTableCard(ctx, { players, perks = [], heading, title, rules, bests = null, mobile, blink, time = 0 }) {
    board(ctx, 30, 40, 260, 137);
    chalkDust(ctx, 30, 40, 260, 137);
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#FFFFFF';
    drawText(ctx, `${heading}: ${title}`, MIDDLE, 51, 250);
    chalkLine(ctx, 42, 54, 236, rgb([7, 6, 1]));

    const step = players.length > 3 ? 60 : 72;
    const first = MIDDLE - ((players.length - 1) * step) / 2;
    players.forEach((player, i) => {
        const middle = first + i * step;
        drawFigureFrame(ctx, middle - FRAME.w / 2, 59, FRAME.w, 58);
        const { flush, bob } = stanceAt(player.promille, time + i * 0.4);
        ctx.save(); // only down to the belt: there is a table in between anyway
        ctx.beginPath();
        ctx.rect(middle - FRAME.w / 2 + 1, 50, FRAME.w - 1, 67);
        ctx.clip();
        drawFrontFigure(ctx, getLook(player.look), middle + 1, 148 + getLook(player.look).build.legs, { time, flush, bob, shadow: false });
        ctx.restore();
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = accentOf(player);
        drawText(ctx, player.name, middle, 127, step - 4);
        if (bests) {
            ctx.font = '7px monospace';
            ctx.fillStyle = '#AAAAAA';
            drawText(ctx, bests[i] ?? '', middle, 136, step - 4);
        } else if (player.sponsor) drawMiniFlag(ctx, player.sponsor, middle - 5, 129);
        if (i) box(ctx, [5, 5, 5], middle - step / 2 - 3, 87, 6, 1); // and then
        if (i) box(ctx, [5, 5, 5], middle - step / 2 + 1, 86, 1, 3);
    });

    ctx.font = bests ? 'bold 8px monospace' : '7px monospace';
    rules.forEach((rule, i) => {
        ctx.fillStyle = rule.color;
        drawText(ctx, rule.text, i % 2 ? 224 : 96, bests ? 150 : 145 + Math.floor(i / 2) * 8, 124);
    });
    ctx.font = '7px monospace';
    const known = players.map((player, i) => ({ player, perk: perks[i] })).filter(({ perk }) => perk);
    if (known.length) {
        const { player, perk } = known[Math.floor(time / READS) % known.length];
        ctx.fillStyle = accentOf(player);
        drawText(ctx, `${player.name}: ${perk.pro}`, MIDDLE, 162, 244);
    }
    if (blink) {
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, `${players[0].name} BEGINS: ${mobile ? 'TAP!' : 'PRESS SPACE!'}`, MIDDLE, 172, 250);
    }
    ctx.textAlign = 'left';
}

/** Who has done how well, the best on top. `outcomes[i].details` belongs to `results[i]`; `record`: who has set a new one, or null. */
export function drawTableResult(ctx, { results, outcomes, metric, record, age = 99, notice = 0, mobile, blink }) {
    const order = results.map((result, i) => ({ result, i, outcome: outcomes[i] })).sort((a, b) => b.result.calculated_score - a.result.calculated_score);
    const high = 40 + order.length * 21;
    const top = Math.round(108 - high / 2);
    drawSlate(ctx, { x: 40, y: top, w: 240, h: high }, age, notice);
    order.forEach(({ result, i, outcome }, row) => {
        if (!reads(age, order.length - 1 - row)) return; // the winner last
        const y = top + 17 + row * 21;
        if (result.sponsor) drawMiniFlag(ctx, result.sponsor, 48, y - 7);
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = accentOf(result);
        drawText(ctx, result.player_name, 64, y, 84);
        ctx.font = '7px monospace';
        ctx.fillStyle = i === record ? rgb([7, 6, 1]) : '#999999';
        drawText(ctx, i === record ? 'NEW WORLD RECORD' : outcome.details, 64, y + 8, 100);
        ctx.textAlign = 'right';
        ctx.font = 'bold 12px monospace';
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, formatValue(metric, result.raw_value), 206, y + 5); // between the lines, not on one
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = rgb([7, 6, 1]);
        drawText(ctx, `SCORE ${result.calculated_score.toFixed(1)}`, 272, y + 3);
        ctx.textAlign = 'left';
        if (row) chalkLine(ctx, 48, y - 11, 224, [3, 3, 3]);
    });
    if (blink && age >= WRITTEN) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, mobile ? 'TAP FOR THE JUDGES!' : 'SPACE: JUDGES SCORING', MIDDLE, top + high - 7);
        ctx.textAlign = 'left';
    }
}
