import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { box, grain, piece } from '../../render/woodwork.js';
import { painted } from '../../render/painted.js';
import { board, drawActionButtons } from '../../shared/Hud.js';
import { HOOK_UP, drawHookUp } from '../../shared/athlete/closeUp.js';
import { getLook } from '../../shared/athlete/looks.js';
import { view } from '../../render/view.js';
import { chanceOf } from './Bout.js';
import { isPoker } from './trickPoses.js';

const MIDDLE = 160;
const GAUGE = { y: 178, half: 66, h: 17, home: 46 }; // `home`: px from the middle to the lines that count
const PICTURE = { x: 90, y: 48, opens: 0.2 };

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

/** The table from above: big enough for whoever only has half an eye for it. The knot has to get home. */
export function drawGauge(ctx, run) {
    const { bout, players, hooked } = run;
    const { y, half, h, home } = GAUGE;
    const left = MIDDLE - half;
    piece(ctx, 'finger gauge', left - 1, y - 1, half * 2 + 2, h + 2, (sheet) => {
        box(sheet, '#000000', 0, 0, half * 2 + 2, h + 2);
        box(sheet, [6, 4, 1], 1, 1, half * 2, h);
        grain(sheet, 1, 2, half * 2, h - 1, [[7, 5, 2], [5, 3, 0]], 4);
        for (const row of [6, 12]) box(sheet, [4, 2, 0], 1, row, half * 2, 1);
        box(sheet, [7, 6, 3], 1, 1, half * 2, 1);
        box(sheet, '#FFFFFF', half, 1, 2, h);
        for (const side of [-1, 1]) box(sheet, [6, 0, 1], half + side * home, 1, 2, h);
    });
    players.forEach((player, i) => { // whose end is whose
        ctx.fillStyle = accentOf(player);
        ctx.fillRect(i ? left + half * 2 - 5 : left, y, 5, h);
    });
    const at = MIDDLE - Math.round(bout.pull * home);
    const middle = y + (h >> 1);
    if (hooked) {
        box(ctx, '#000000', at - 15, middle - 3, 31, 7);
        box(ctx, [5, 2, 0], at - 14, middle - 2, 29, 5);
        box(ctx, [7, 4, 1], at - 14, middle - 2, 29, 1);
        box(ctx, '#000000', at - 9, middle, 19, 1);
        players.forEach((player, i) => { // two fists, from above
            const look = getLook(player.look);
            const x = i ? at + 13 : at - 21;
            const sleeve = look.body === 'dirndl' || look.shirt === 'check' ? [7, 7, 7] : look.top[0];
            const [from, to] = i ? [x + 8, left + half * 2 - 6] : [left + 5, x - 1];
            if (to > from) {
                box(ctx, '#000000', from, middle - 3, to - from + 1, 7);
                box(ctx, sleeve, from, middle - 2, to - from + 1, 5);
            }
            box(ctx, '#000000', x - 1, middle - 5, 10, 11);
            box(ctx, look.skin.base, x, middle - 4, 8, 9);
            for (const dy of [-2, 0, 2]) box(ctx, look.skin.shade, i ? x : x + 5, middle + dy, 3, 1);
        });
    }
    const hot = Math.abs(bout.pull) > 0.6 && Math.floor(bout.time * 8) % 2;
    box(ctx, '#000000', at - 4, y + 1, 9, h - 2);
    box(ctx, hot ? '#FFFFFF' : [7, 0, 1], at - 3, y + 2, 7, h - 4);
    box(ctx, [7, 5, 4], at - 3, y + 2, 7, 1);
}

const picture = painted(HOOK_UP.w, HOOK_UP.h, () => {});

/** Two fingers and a strap, from close up, `age` seconds after the picture has opened. */
export function drawCloseUp(ctx, players, age, seconds) {
    const { x, y, opens } = PICTURE;
    const { w, h } = HOOK_UP;
    const open = Math.min(1, Math.ceil(Math.min(age, seconds - age) / opens * 3) / 3);
    const high = Math.max(4, Math.round(h * open));
    const top = y + ((h - high) >> 1);
    board(ctx, x, top, w, high);
    const canvas = picture();
    drawHookUp(canvas.getContext('2d'), players.map(({ look }) => getLook(look)), age);
    ctx.drawImage(canvas, 0, top - y, w, high, x, top, w, high);
}

const LUNGS = { y: 168, h: 17, least: 6, most: 34 };   // an accordion below each barrel: px of its bellows
const LOW = 0.25;                                       // of a breath: time to let go

/** What each of the two could do about the other one just now (Bout.js); nobody can tell with somebody who shows nothing. */
export const chancesOf = (run) => (run.phase === 'PULL' ? run.bout.pullers.map((me, i) => (isPoker(run, 1 - i) ? null : chanceOf(me, run.bout.pullers[1 - i]))) : [null, null]);

const lungAt = (i) => Math.max(view.left + 30, Math.min(view.right - 30, i ? view.buttons.b : view.buttons.a));
/** Nobody in the first row sits behind an accordion without a head: [from, to] of both, for Festzelt.drawFront(). */
export const lungRoom = () => [0, 1].map((i) => [lungAt(i) - 22, lungAt(i) + 30]);

/** The lungs of the two, as the band has them: pulled out when they are full, and squeezed together when there is nothing left. */
export function drawLungs(ctx, run) {
    const { y, h, least, most } = LUNGS;
    run.bout.pullers.forEach((puller, i) => {
        const x = lungAt(i);
        const hidden = isPoker(run, i);
        const full = hidden ? 0.5 : puller.breath;
        const wide = Math.round((least + (most - least) * full) / 2) * 2;
        const low = !hidden && run.phase === 'PULL' && (puller.breath < LOW || puller.gasp > 0);
        const [left, right] = [x - (wide >> 1), x + (wide >> 1)];
        box(ctx, '#000000', left - 1, y + 1, wide + 2, h - 2);
        for (let dx = 0; dx < wide; dx++) { // the folds stand wider apart the more there is in it
            const fold = Math.floor((dx / wide) * 12) % 2;
            box(ctx, low && Math.floor(run.time * 8) % 2 ? (fold ? '#FFFFFF' : [7, 1, 0]) : fold ? (low ? [6, 0, 0] : [6, 1, 1]) : [7, 6, 4], left + dx, y + 2 + fold, 1, h - 4 - fold * 2);
        }
        for (const [cx, keys] of [[left - 7, i], [right, 1 - i]]) { // wood, buttons on one side
            box(ctx, '#000000', cx - 1, y - 1, 9, h + 2);
            box(ctx, [5, 3, 1], cx, y, 7, h);
            box(ctx, [7, 5, 2], cx, y, 7, 1);
            for (let k = 0; k < 3; k++) box(ctx, keys ? '#FFFFFF' : [7, 6, 1], cx + 2, y + 3 + k * 4, 3, 2);
        }
        if (hidden) for (const [dx, colour] of [[1, '#000000'], [0, '#FFFFFF']]) { ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = colour; drawText(ctx, '?', x + 1 + dx, y + 12 + dx); ctx.textAlign = 'left'; }
    });
}

const WORDS = { jerk: 0.95, pull: 0.55 };      // s
/** What the last thing that somebody has done was good for, over the strap. */
export function drawVerdicts(ctx, run) {
    run.acts.forEach((act, i) => {
        const age = act ? run.time - act.at : 9;
        if (!WORDS[act?.act] || age > WORDS[act.act] || act.spent) return;
        const [text, colour, font] = act.act === 'pull' ? ['NO GAP!', [6, 6, 6], 'bold 7px monospace'] : act.home ? [`${Math.round(act.kilos)} KG!`, act.kilos > 90 ? [7, 2, 0] : [7, 6, 1], 'bold 8px monospace'] : ['TOO LATE', [6, 6, 6], 'bold 7px monospace'];
        const [x, y] = [MIDDLE + (i ? 30 : -30), 122 - Math.round(Math.min(1, age * 3) * 14)];
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) drawText(ctx, text, x + dx, y + dy);
        ctx.fillStyle = act.home && Math.floor(age * 14) % 2 ? '#FFFFFF' : rgb(colour);
        drawText(ctx, text, x, y);
        ctx.textAlign = 'left';
    });
}

const wordFor = (puller, chance) => {
    if (puller.asleep > 0) return 'ASLEEP';
    if (puller.startled > 0) return 'MY EARS!';
    if (puller.weak > 0) return 'HIC!';
    if (chance) return chance.how === 'now' ? 'PULL NOW!' : 'LET GO+PULL';
    if (puller.gasp > 0 || (puller.choked > 0 && !puller.holding)) return 'NO AIR!';
    if (puller.holding) return puller.breath < LOW ? 'LET GO!' : 'PULLING';
    return puller.breath < 1 ? 'BREATHING' : 'HOLD=PULL';
};

/** What everybody may know about the breath of each: [how much of it is missing, in a word]. */
export const breathOf = (run) => {
    const chances = chancesOf(run);
    return run.bout.pullers.map((puller, i) => (isPoker(run, i) && !chances[i] ? [0, '? ? ?'] : [1 - puller.breath, wordFor(puller, chances[i])]));
};

/** The two barrels: green while their player pulls, gold as long as a jerk is worth it; below them the lungs. */
export function drawHud(ctx, run) {
    const { bout, phase, players, isMobile } = run;
    const { pullers } = bout;
    const [a, b] = pullers;
    const pulling = phase === 'PULL';
    const known = breathOf(run);
    const chances = chancesOf(run);
    const missing = known.map(([part], i) => (chances[i] ? 1 - chances[i].left : pulling ? part : 0));
    drawLungs(ctx, run);
    if (pulling) drawVerdicts(ctx, run);
    drawActionButtons(ctx, {
        locked: !pulling,
        lockedLabel: phase === 'READY' ? 'STILL' : 'WAIT',
        flashA: 0,
        flashB: 0,
        mobile: isMobile(),
        lit: { a: pulling && a.holding, b: pulling && b.holding },
        calls: chances.map((chance) => chance && (chance.how === 'now' ? 'JERK!' : 'AGAIN!')),
        subs: pulling ? known.map(([, word]) => word) : players.map(({ name }) => name.slice(0, 11)),
        waiting: { a: missing[0], b: missing[1] }
    });
}
