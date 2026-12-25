import { rgb } from '../render/palette.js';
import { drawMiniFlag } from './Flags.js';
import { drawFrontFigure } from './athlete/front.js';
import { getLook } from './athlete/looks.js';
import { drawText } from '../render/PixelFont.js';
import { ironLiver, sparks } from './trickArt.js';

// The boxes that open and close a turn: rules, countdown, result.

/**
 * Rules before a turn, so whoever takes the phone knows who and what. Below them the
 * player's own trick (shared/athlete/perks.js), if it counts in this event.
 */
export function drawRulesCard(ctx, { player, eventNumber, title, rules, perk = null, mobile, blink }) {
    const accent = player.sponsor?.ui_accent || '#FFDB00';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
    ctx.fillRect(30, 40, 260, 138);
    ctx.strokeStyle = accent;
    ctx.strokeRect(30, 40, 260, 138);

    if (player.sponsor) drawMiniFlag(ctx, player.sponsor, 42, 49);
    ctx.fillStyle = accent;
    ctx.font = 'bold 9px monospace';
    drawText(ctx, `UP NEXT: ${player.name}`, 60, 56, 168);

    // The right side belongs to the player's figure
    drawFrontFigure(ctx, getLook(player.look), 258, 128);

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
        drawText(ctx, mobile ? 'TAP START TO BEGIN!' : 'PRESS SPACE / [A] TO START!', 160, 172);
        ctx.textAlign = 'left';
    }
}

/** 3, 2, 1. */
export function drawCountdown(ctx, number) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(126, 72, 68, 42);
    ctx.strokeStyle = rgb([7, 6, 1]);
    ctx.strokeRect(126, 72, 68, 42);

    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, String(number), 160, 102);
    ctx.textAlign = 'left';
}

/** Short count-in after a pause in the middle of a turn. */
export function drawGetReady(ctx, number) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(100, 66, 120, 48);
    ctx.strokeStyle = rgb([7, 6, 1]);
    ctx.strokeRect(100, 66, 120, 48);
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
    ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
    ctx.fillRect(42, 46, 236, 114);
    ctx.strokeStyle = '#00FF00';
    ctx.strokeRect(42, 46, 236, 114);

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
        drawText(ctx, mobile ? 'TAP NEXT FOR JUDGES!' : 'SPACE: JUDGES SCORING', 160, 148);
    }
    ctx.textAlign = 'left';

    if (halved) {
        const drop = Math.round(Math.max(0, 1 - age / 0.2) * 40);
        ironLiver(ctx, 219, 118 - drop, { shine: ((age - 0.5) % 1.6) / 0.6, size: 2 });
        sparks(ctx, 246, 134, age - 0.2);
    }
}
