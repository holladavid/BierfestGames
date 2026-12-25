import { rgb } from '../render/palette.js';
import { drawMiniFlag } from './Flags.js';
import { drawFrontFigure } from './athlete/front.js';
import { getLook } from './athlete/looks.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { board } from './Hud.js';
import { ironLiver, sparks } from './trickArt.js';

// The boxes that open and close a turn: rules, countdown, result.

/**
 * Rules before a turn, so whoever takes the phone knows who and what. Below them the
 * player's own trick (shared/athlete/perks.js), if it counts in this event.
 */
export function drawRulesCard(ctx, { player, eventNumber, title, rules, perk = null, mobile, blink, time = 0 }) {
    const accent = player.sponsor?.ui_accent || '#FFDB00';
    board(ctx, 30, 40, 260, 137);
    ctx.fillStyle = accent;
    ctx.fillRect(42, 60, 176, 1);

    if (player.sponsor) drawMiniFlag(ctx, player.sponsor, 42, 49);
    ctx.fillStyle = accent;
    ctx.font = 'bold 9px monospace';
    drawText(ctx, `UP NEXT: ${player.name}`, 60, 56, 168);

    // The right side belongs to the player's figure
    ctx.fillStyle = rgb([1, 1, 3]);
    ctx.fillRect(226, 44, 60, 86);
    drawFrontFigure(ctx, getLook(player.look), 257, 128, { time, bob: Math.floor(time * 2) % 2 });

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `EVENT ${eventNumber}: ${title}`, 42, 71, 186);

    ctx.font = '7px monospace';
    rules.forEach((rule, i) => {
        ctx.fillStyle = rule.color;
        drawText(ctx, rule.text, 42, 85 + i * 11, 186);
    });

    if (perk) {
        ctx.fillStyle = '#444444';
        ctx.fillRect(42, 131, 236, 1);
        ctx.fillStyle = accent;
        ctx.font = 'bold 7px monospace';
        drawText(ctx, `YOUR TRICK: ${perk.name}`, 42, 141, 236);
        ctx.font = '7px monospace';
        ctx.fillStyle = rgb([2, 7, 2]);
        drawText(ctx, `+ ${perk.pro}`, 42, 150, 236);
        if (perk.con) {
            ctx.fillStyle = rgb([7, 3, 2]);
            drawText(ctx, `- ${perk.con}`, 42, 158, 236);
        }
    }

    if (blink) {
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, mobile ? 'TAP TO BEGIN!' : 'PRESS SPACE / [A] TO START!', 160, 172);
        ctx.textAlign = 'left';
    }
}

/** Below the stage during the warm-up: what is going on, and that nobody has to watch it. */
export function drawWarmUpPlate(ctx, { name, line, mobile, accent = '#FFDB00' }) {
    board(ctx, 5, 183, 310, 12);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    drawText(ctx, `${name}:`, 10, 192, 74);
    const from = 16 + Math.min(74, textWidth(`${name}:`, ctx.font));
    ctx.fillStyle = '#FFFFFF';
    drawText(ctx, line, from, 192);
    ctx.font = '7px monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = rgb([4, 4, 4]);
    drawText(ctx, mobile ? 'TAP: SKIP' : 'SPACE: SKIP', 310, 191);
    ctx.textAlign = 'left';
}

const COUNT = ['OANS!', 'ZWOA!', 'DREI!'];

/** "Oans, zwoa, drei" on a sign over the contestant; step 0 to 2, `y` is its top. */
export function drawCountdown(ctx, step, y = 72) {
    board(ctx, 122, y, 76, 40);
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 18px monospace';
    drawText(ctx, String(step + 1), 161, y + 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, COUNT[step], 161, y + 36);
    ctx.textAlign = 'left';
}

/** Short count-in after a pause in the middle of a turn. */
export function drawGetReady(ctx, number) {
    ctx.save();
    board(ctx, 100, 66, 120, 48);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, 'GET READY...', 160, 80);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 22px monospace';
    drawText(ctx, String(number), 160, 106);
    ctx.restore();
}

/**
 * What the turn brought, before the judges have their say.
 * `halved`: an iron liver at work, which drops onto the card `age` seconds after it opened.
 * `record`: the turn set a new world record.
 */
export function drawResultCard(ctx, {
    name, value, score, detail, promille, record = false, halved = false, age = 0, mobile, blink
}) {
    board(ctx, 42, 46, 236, 114);

    ctx.textAlign = 'center';
    ctx.fillStyle = record ? rgb([7, 6, 1]) : '#00FF00';
    ctx.font = 'bold 9px monospace';
    drawText(ctx, record ? `${name}: WORLD RECORD!` : `${name} FINISHED!`, 160, 62, 230);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px monospace';
    drawText(ctx, value, 160, 82, 230);

    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 10px monospace';
    drawText(ctx, `BASE SCORE: ${score.toFixed(1)} / 10.0`, 160, 100);

    ctx.fillStyle = '#CCCCCC';
    ctx.font = '7px monospace';
    drawText(ctx, detail, 160, 116, 230);
    ctx.fillStyle = rgb([7, 4, 0]);
    drawText(ctx, `BAC: +${promille.toFixed(2)} PERMILLE${halved ? ' (HALF!)' : ''}`, 160, 129);

    if (blink) {
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, mobile ? 'TAP FOR THE JUDGES!' : 'SPACE: JUDGES SCORING', 160, 148);
    }
    ctx.textAlign = 'left';

    if (halved) {
        const drop = Math.round(Math.max(0, 1 - age / 0.2) * 40);
        ironLiver(ctx, 219, 118 - drop, { shine: ((age - 0.5) % 1.6) / 0.6, size: 2 });
        sparks(ctx, 246, 134, age - 0.2);
    }
}
