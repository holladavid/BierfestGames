import { rgb } from '../render/palette.js';
import { drawMiniFlag } from './Flags.js';
import { drawFrontFigure } from './athlete/front.js';
import { getLook } from './athlete/looks.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { board } from './Hud.js';
import { ironLiver, sparks } from './trickArt.js';
import { stanceAt } from './promille.js';
import { box, chalkDust, chalkLine, drawFly, piece } from '../render/woodwork.js';
import { RED_INK, drawMat, drawNote, drawTally, writeNote } from './inn/paper.js';
import { WRITTEN, drawSlate, reads } from './inn/slate.js';

// The boxes that open and close a turn: rules, countdown, result.

/**
 * Rules before a turn, so whoever takes the phone knows who and what. Below them the
 * player's own trick (shared/athlete/perks.js), if it counts in this event. With `bests` it is the short
 * card: two lines in large letters for somebody who has played it before, and what there is to beat.
 */
export function drawRulesCard(ctx, { player, heading, title, rules, bests = null, perk = null, mobile, blink, time = 0, houseRule = 0 }) {
    const accent = player.sponsor?.ui_accent || '#FFDB00';
    board(ctx, 30, 40, 260, 137);
    chalkDust(ctx, 30, 40, 260, 137);
    chalkLine(ctx, 42, 60, 174, accent);

    if (player.sponsor) drawMiniFlag(ctx, player.sponsor, 42, 49);
    ctx.fillStyle = accent;
    ctx.font = 'bold 9px monospace';
    drawText(ctx, `UP NEXT: ${player.name}`, 60, 56, 168);

    // The right side belongs to the player's figure
    drawFigureFrame(ctx, 226, 44, 60, 86);
    const stance = stanceAt(player.promille, time);
    drawFrontFigure(ctx, getLook(player.look), 257, 128, { ...stance, sway: Math.max(-2, Math.min(2, stance.sway ?? 0)) }); // there is not much room in it

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, `${heading}: ${title}`, 42, 71, 186);

    ctx.font = bests ? 'bold 8px monospace' : '7px monospace';
    rules.forEach((rule, i) => {
        ctx.fillStyle = rule.color;
        drawText(ctx, rule.text, 42, bests ? 88 + i * 13 : 85 + i * 11, bests ? 178 : 186);
    });
    if (bests) {
        ctx.font = '7px monospace';
        ctx.fillStyle = '#AAAAAA';
        drawText(ctx, `YOU KNOW THE REST. BEAT YOUR ${bests[0]}!`, 42, 118, 178);
    }

    const [number, ...order] = HOUSE_RULES[houseRule % HOUSE_RULES.length];
    drawNote(ctx, 196, 135, 88, 29);
    writeNote(ctx, [`HOUSE RULE ${number}`], 240, 146, { colour: RED_INK });
    writeNote(ctx, order, 240, order.length > 1 ? 153 : 156, { step: 7 });
    drawFly(ctx, time, { x: 198, y: 137, w: 84, h: 25 }, houseRule);

    if (perk) {
        chalkLine(ctx, 42, 131, 144, [4, 4, 4]);
        ctx.fillStyle = accent;
        ctx.font = 'bold 7px monospace';
        drawText(ctx, `YOUR TRICK: ${perk.name}`, 42, 141, 150);
        ctx.font = '7px monospace';
        ctx.fillStyle = rgb([2, 7, 2]);
        drawText(ctx, `+ ${perk.pro}`, 42, 150, 150);
        if (perk.con) {
            ctx.fillStyle = rgb([7, 3, 2]);
            drawText(ctx, `- ${perk.con}`, 42, 158, 150);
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

/** A framed photograph, taken by the brother-in-law. */
export function drawFigureFrame(ctx, x, y, w, h) {
    piece(ctx, `frame ${w} ${h}`, x - 2, y - 2, w + 4, h + 4, (sheet) => {
        box(sheet, '#000000', 0, 0, w + 4, h + 4);
        box(sheet, [6, 4, 1], 1, 1, w + 2, h + 2);
        box(sheet, [4, 2, 0], 2, 2, w + 1, h + 1);
        box(sheet, [1, 1, 3], 3, 3, w - 2, h - 2);
        for (const [cx, cy] of [[1, 1], [w, 1], [1, h], [w, h]]) box(sheet, [7, 6, 1], cx, cy, 3, 3);
    });
}

/** They hang in every tent, and nobody has ever read them. The number, then one or two lines. */
export const HOUSE_RULES = [
    [1, 'WHO SPILLS, LICKS.'], [4, 'NO COWS ON TABLES.'], [7, 'BURPING IS APPLAUSE.'], [9, 'A BOOT IS NO GLASS.'],
    [11, 'THE TUBA IS RIGHT.'], [12, 'NO YODELLING', 'AFTER YOU FALL OVER.'], [15, 'TEETH GET A GLASS', 'OF THEIR OWN.'], [19, 'GOATS PAY HALF.'],
    [23, 'WHO FALLS, LIES.'], [27, 'OWN DRINKS STAY OUT.'], [28, 'WHAT CAN?'], [31, 'WATER IS FOR COWS.'], [33, 'PULL, DO NOT BITE.'], [40, 'LET GRANDPA SLEEP.'], [44, 'SING OR LEAVE.'], [47, 'A HORN HAS NO FEET.'],
    [52, 'NO DUELS BEFORE 10.'], [68, 'THE MAYOR SWEEPS.']
];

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

/** The same for two at once, each in their own corner: { line, accent }, or null for whoever is done. */
export function drawTwoWarmUps(ctx, acts, mobile) {
    board(ctx, 5, 183, 310, 12);
    ctx.font = 'bold 8px monospace';
    acts.forEach((act, i) => {
        if (!act) return;
        ctx.textAlign = i ? 'right' : 'left';
        ctx.fillStyle = act.accent;
        drawText(ctx, act.line, i ? 310 : 10, 192, 130);
    });
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb([4, 4, 4]);
    drawText(ctx, mobile ? 'SKIP' : 'SPACE', 160, 191);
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

/**
 * The mat it all goes on: a stroke for every tenth of a permille, as the waitress does it. What
 * was sweated out is crossed off again.
 */
function drawTab(ctx, x, y, promille) {
    drawMat(ctx, x, y, 27, 25);
    ctx.fillStyle = rgb([2, 4, 6]);
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, 'PROST', x + 14, y + 10);
    ctx.textAlign = 'left';
    drawTally(ctx, x + 5, y + 13, Math.round(Math.abs(promille) * 10));
    if (promille < 0) for (let i = 0; i < 9; i++) box(ctx, [7, 0, 0], x + 3 + i, y + 19 - (i >> 1), 1, 2);
}

/** The line about the blood on the result card. */
function bloodLine(promille, halved) {
    if (promille < 0) return `BAC: ${promille.toFixed(2)} PERMILLE (SWEATED OUT)`;
    if (promille === 0) return 'BAC: STILL SOBER';
    return `BAC: +${promille.toFixed(2)} PERMILLE${halved ? ' (HALF!)' : ''}`;
}

/** Short count-in after a pause in the middle of a turn. */
export function drawGetReady(ctx, number) {
    ctx.save();
    board(ctx, 100, 66, 120, 48);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    drawText(ctx, 'MUGS UP...', 160, 80);
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 22px monospace';
    drawText(ctx, String(number), 160, 106);
    ctx.restore();
}

/**
 * What the turn brought, before the judges have their say.
 * `halved`: an iron liver at work, which drops onto the card `age` seconds after it opened.
 * `record`: the turn set a new world record. `notice`: what was on the slate before (inn/slate.js).
 */
export function drawResultCard(ctx, {
    name, value, score, detail, promille, record = false, halved = false, age = 99, notice = 0, mobile, blink
}) {
    drawSlate(ctx, { x: 42, y: 46, w: 236, h: 114 }, age, notice);
    const line = (n, ...words) => { if (reads(age, n)) drawText(ctx, ...words); };
    if (reads(age, 4)) drawTab(ctx, 54, 121, promille);

    ctx.textAlign = 'center';
    ctx.fillStyle = record ? rgb([7, 6, 1]) : '#00FF00';
    ctx.font = 'bold 9px monospace';
    line(0, record ? `${name}: WORLD RECORD!` : `${name} FINISHED!`, 160, 62, 230);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px monospace';
    line(1, value, 160, 82, 230);

    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.font = 'bold 10px monospace';
    line(2, `BASE SCORE: ${score.toFixed(1)} / 10.0`, 160, 100);

    ctx.fillStyle = '#CCCCCC';
    ctx.font = '7px monospace';
    line(3, detail, 160, 116, 230);
    ctx.fillStyle = rgb([7, 4, 0]);
    line(4, bloodLine(promille, halved), 160, 129);

    if (blink && age >= WRITTEN) {
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, mobile ? 'TAP FOR THE JUDGES!' : 'SPACE: JUDGES SCORING', 160, 148);
    }
    ctx.textAlign = 'left';

    const fell = age - WRITTEN;
    if (halved && fell > 0) {
        const drop = Math.round(Math.max(0, 1 - fell / 0.2) * 40);
        ironLiver(ctx, 219, 118 - drop, { shine: ((fell - 0.5) % 1.6) / 0.6, size: 2 });
        sparks(ctx, 246, 134, fell - 0.2);
    }
}
