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

// The boxes that open and close a duel. A is on the left and B on the right, as they sit.

const FRAMES = [36, 224];       // left edges of the two photographs
const FRAME = { y: 46, w: 60, h: 86 };
const MIDDLE = 160;

const accentOf = (player) => player.sponsor?.ui_accent || '#FFDB00';

/**
 * Both of them, the rules between them, and under each what they have to press to say that they are
 * ready. `perks`: the trick of each if it counts here, or null. `bests`: the short card, for two who have
 * played it before, and the best of each so far (null for the house).
 */
export function drawDuelCard(ctx, { players, ready, heading, title, rules, bests = null, perks, mobile, blink, time = 0 }) {
    board(ctx, 30, 40, 260, 137);
    chalkDust(ctx, 30, 40, 260, 137);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, heading, MIDDLE, 54);
    ctx.fillStyle = rgb([7, 6, 1]);
    drawText(ctx, title, MIDDLE, 65, 118);
    chalkLine(ctx, 104, 69, 112, rgb([7, 6, 1]));

    ctx.font = bests ? 'bold 8px monospace' : '7px monospace';
    rules.forEach((rule, i) => {
        ctx.fillStyle = rule.color;
        drawText(ctx, rule.text, MIDDLE, 83 + i * (bests ? 12 : 11), 118);
    });
    ctx.font = '7px monospace';
    if (bests) {
        ctx.fillStyle = '#AAAAAA';
        drawText(ctx, 'BEST SO FAR', MIDDLE, 108);
        bests.forEach((best, i) => {
            if (best === null) return;
            ctx.fillStyle = accentOf(players[i]);
            drawText(ctx, best, MIDDLE + (i ? 28 : -28), 117);
        });
    }
    const tricks = perks.map((perk, i) => perk && { perk, i }).filter(Boolean);
    if (tricks.length) chalkLine(ctx, 110, 120, 100, [4, 4, 4]);
    tricks.forEach(({ perk, i }, row) => { // and what is so special about each of them
        ctx.fillStyle = accentOf(players[i]);
        drawText(ctx, `${i ? '' : '< '}${perk.name}${i ? ' >' : ''}`, MIDDLE, 129 + row * 17, 118);
        ctx.fillStyle = '#AAAAAA';
        drawText(ctx, perk.pro, MIDDLE, 137 + row * 17, 118);
    });

    players.forEach((player, i) => {
        const x = FRAMES[i];
        const middle = x + FRAME.w / 2;
        drawFigureFrame(ctx, x, FRAME.y, FRAME.w, FRAME.h);
        const stance = stanceAt(player.promille, time + i);
        drawFrontFigure(ctx, getLook(player.look), middle + 1, FRAME.y + 84, { ...stance, sway: Math.max(-2, Math.min(2, stance.sway ?? 0)), mirrored: i === 1 });
        ctx.textAlign = 'center';
        ctx.fillStyle = accentOf(player);
        ctx.font = 'bold 8px monospace';
        drawText(ctx, player.name, middle, 145, 62);
        if (player.sponsor) drawMiniFlag(ctx, player.sponsor, middle - 5, 148);

        const lit = ready[i] || blink;
        box(ctx, '#000000', x + 3, 158, 54, 13);
        box(ctx, ready[i] ? [0, 5, 1] : lit ? [5, 3, 1] : [4, 2, 0], x + 4, 159, 52, 11);
        box(ctx, ready[i] ? [2, 7, 2] : [6, 4, 2], x + 4, 159, 52, 1);
        ctx.fillStyle = ready[i] ? '#FFFFFF' : lit ? '#FFFFFF' : rgb([7, 6, 1]);
        drawText(ctx, ready[i] ? 'READY!' : 'READY?', middle, 168, 50);
    });
    ctx.textAlign = 'center';
    ctx.font = '7px monospace';
    ctx.fillStyle = '#AAAAAA';
    const alone = players.some(({ house }) => house);
    const call = alone ? `${mobile ? 'TAP' : 'ANY KEY'} WHEN YOU ARE READY!` : mobile ? 'PHONE BETWEEN YOU, THEN TAP!' : 'ANY KEY ON YOUR HALF!';
    drawText(ctx, call, MIDDLE, 168, 122);
    ctx.textAlign = 'left';
}

/**
 * How it went, side by side. `outcomes` say `won`, `rating` and `details`; `record`: which of the
 * two has set a new one, or null.
 */
export function drawDuelResult(ctx, { results, outcomes, metric, loses = 'IS LYING THERE.', record, age = 99, notice = 0, mobile, blink }) {
    drawSlate(ctx, { x: 34, y: 46, w: 252, h: 114 }, age, notice);
    if (reads(age, 0)) box(ctx, [4, 4, 4], MIDDLE, 54, 1, 82);
    results.forEach((result, i) => {
        const { won, rating, details } = outcomes[i];
        const middle = i ? 223 : 97;
        const line = (n, text, y, colour, font) => {
            if (!reads(age, n)) return;
            ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
            ctx.font = font;
            drawText(ctx, text, middle, y, 116);
        };
        ctx.textAlign = 'center';
        line(0, result.player_name, 62, accentOf(result), 'bold 9px monospace');
        line(1, won ? 'HAS WON!' : loses, 73, won ? '#00FF00' : [7, 3, 2], 'bold 8px monospace');
        line(2, formatValue(metric, result.raw_value, { gap: true }), 91, '#FFFFFF', 'bold 12px monospace');
        if (record === i) line(2, 'NEW WORLD RECORD', 100, [7, 6, 1], '7px monospace');
        line(3, `BASE SCORE: ${result.calculated_score.toFixed(1)}`, 111, [7, 6, 1], 'bold 8px monospace');
        line(4, rating, 122, '#CCCCCC', '7px monospace');
        line(4, details, 131, '#999999', '7px monospace');
    });
    if (blink && age >= WRITTEN) {
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, mobile ? 'TAP FOR THE JUDGES!' : 'SPACE: JUDGES SCORING', MIDDLE, 150);
    }
    ctx.textAlign = 'left';
}
