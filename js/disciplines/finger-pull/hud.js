import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { box, grain, piece } from '../../render/woodwork.js';
import { painted } from '../../render/painted.js';
import { board, drawActionButtons } from '../../shared/Hud.js';
import { HOOK_UP, drawHookUp } from '../../shared/athlete/closeUp.js';
import { getLook } from '../../shared/athlete/looks.js';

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
