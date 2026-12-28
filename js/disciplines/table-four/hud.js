import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { view } from '../../render/view.js';
import { box, grain, piece } from '../../render/woodwork.js';
import { VESSELS, drawVessel } from '../../shared/athlete/drinks/vessels.js';
import { board, drawActionButtons } from '../../shared/Hud.js';
import { drawMat } from '../../shared/inn/paper.js';
import { drawBigVessel } from './bigVessels.js';
import { drawn } from './table.js';
import { DOES } from './Toast.js';

const MAT = { w: 78, h: 33, y: 152, x: [80, 162] };
const SLATE = { x: 70, y: 189, w: 180, h: 10 };
const PANEL = { x: 80, y: 151, w: 160, h: 36 };
const DROPS = 0.16;             // s until a mat has fallen on the table

/** What it is called at home, and what is in it: two lines beside the picture. */
const LABELS = {
    lage: [['LÜTTJE', 'LAGE'], ['BEER+KORN', 'ONE HAND']],
    tumbler: [['BIA ĐÁ', 'ON ICE'], ['IT IS HOT', 'AT HOME']],
    kantsi: [['A HORN', 'OF RED'], ['IT HAS', 'NO FEET']],
    shot: [['AQUAVIT', 'A SMALL ONE'], ['THE SONG', 'IS LONGER']],
    masu: [['SAKE', 'IN A MASU'], ['HE HAS', 'MADE IT']]
};

/** "MỘT, HAI, BA, DÔ!" needs two lines; the others one. */
export const linesOf = (word) => {
    if (word.length < 12) return [word];
    const at = word.indexOf(',', 4) + 1;
    return [word.slice(0, at), word.slice(at + 1)];
};

function mat(ctx, i, { word, vessel, right }, { kind, sketch, age, letter }) {
    const falls = Math.max(0, 1 - age / DROPS);
    const x = MAT.x[i];
    const y = MAT.y + Math.round(falls * falls * 26);
    drawMat(ctx, x, y, MAT.w, MAT.h, kind);
    box(ctx, '#000000', x + 3, y + 3, 9, 9); // whose thumb
    box(ctx, kind === 'go' ? [0, 5, 1] : [2, 4, 6], x + 4, y + 4, 7, 7);
    ctx.font = '6px monospace';
    ctx.fillStyle = '#FFFFFF';
    drawText(ctx, letter, x + 6, y + 10);
    const lines = linesOf(word);
    const picture = sketch && vessel;
    if (picture) {
        const { rows, hold: [u, v] } = VESSELS[vessel];
        const [w, h] = [rows[0].length, rows.length];
        const [middle, top] = lines.length > 1 ? [x + 9, y + 15] : [x + (MAT.w >> 1), y + 4 + ((13 - h) >> 1)]; // two lines need the room beside it
        drawVessel(ctx, vessel, middle + u - (w >> 1), top + v, { level: 0.95 });
    }
    const beside = picture && lines.length > 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = kind === 'gone' && !right ? rgb([5, 1, 1]) : '#000000';
    const base = lines.length > 1 ? y + 15 : picture ? y + 28 : y + 21;
    lines.forEach((line, n) => drawText(ctx, line, x + (MAT.w >> 1) + (beside ? 7 : 0), base + n * 12, MAT.w - (beside ? 18 : 6)));
    ctx.textAlign = 'left';
}

function drawMats(ctx, { phase, toast, time }) {
    if (phase !== 'TOAST' || !toast) return;
    const { does, plan, age, quiet, answer } = toast;
    if (does === DOES.CLINK || does === DOES.DRINK || does === DOES.DONE) return;
    if (plan.late && does === DOES.LURK) return;
    const since = plan.late ? (does === DOES.CALL ? age : 9) : quiet + (does === DOES.LURK ? 0 : 9);
    plan.mats.forEach((each, i) => {
        const wrong = does === DOES.WRONG;
        const kind = wrong ? (i === answer ? 'gone' : age > 0.75 && Math.floor(time * 6) % 2 ? 'go' : 'plain') : 'plain';
        mat(ctx, i, each, { kind, sketch: plan.sketch, age: since - i * 0.05, letter: 'AB'[i] });
    });
}

/** What is still in there, as big as it feels. */
function drawPanel(ctx, { toast, time }) {
    const { x, y, w, h } = PANEL;
    piece(ctx, 'toast panel', x, y, w, h, (sheet) => {
        box(sheet, '#000000', 0, 0, w, h);
        box(sheet, [6, 4, 1], 1, 1, w - 2, h - 2);
        box(sheet, [4, 2, 0], 2, 2, w - 4, h - 4);
        grain(sheet, 2, 3, w - 4, h - 5, [[5, 3, 1], [3, 1, 0]], 4);
    });
    const { vessel } = toast.plan.guest;
    const slosh = toast.drinks ? Math.round(Math.sin(drawn(time) * 13) * 2) / 2 : 0;
    drawBigVessel(ctx, vessel, x + (w >> 1), y + 2, { left: toast.left, slosh, time: drawn(time) });
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    LABELS[vessel].forEach((lines, side) => {
        ctx.fillStyle = side ? rgb([7, 5, 2]) : rgb([7, 7, 4]);
        ctx.font = side ? '6px monospace' : 'bold 8px monospace';
        lines.forEach((line, i) => drawText(ctx, line, side ? x + w - 28 : x + 28, y + 16 + i * 10, 50));
    });
    ctx.textAlign = 'left';
}

/** Everybody's seconds in chalk, and a hand at whoever is at it. */
function drawSlate(ctx, run) {
    const { players, current, time } = run;
    const { x, y, w, h } = SLATE;
    board(ctx, x, y, w, h, rgb([1, 1, 1]));
    const step = Math.floor(w / players.length);
    players.forEach((player, i) => {
        const on = i === current;
        const left = x + i * step;
        if (on) box(ctx, [2, 2, 3], left, y, step, h);
        if (i) box(ctx, [3, 3, 3], left, y + 1, 1, h - 2);
        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = on && Math.floor(time * 3) % 2 ? '#FFFFFF' : player.sponsor?.ui_accent || rgb([5, 5, 5]);
        drawText(ctx, player.name, left + 3, y + 8, step - 21);
        ctx.textAlign = 'right';
        ctx.fillStyle = on && run.owes ? rgb([7, 4, 0]) : rgb([7, 6, 1]);
        drawText(ctx, run.secondsOf(i).toFixed(1), left + step - 3, y + 8);
        ctx.textAlign = 'left';
    });
}

const label = { LURK: ['HANDS', 'OFF!'], CALL: ['THIS ONE?', 'THAT ONE?'], WRONG: ['OH...', 'OH...'], CLINK: ['CLINK!', '-'], DRINK: ['HOLD=DRINK', '-'], DONE: ['AAH!', '-'] };

export function drawHud(ctx, run) {
    const { phase, toast } = run;
    if (phase === 'OVER') return;
    const plays = phase === 'TOAST' && toast;
    const does = plays ? toast.does : null;
    if (does === DOES.CLINK || does === DOES.DRINK || does === DOES.DONE) drawPanel(ctx, run);
    else drawMats(ctx, run);
    const { a, b } = view.buttons;
    drawActionButtons(ctx, {
        locked: !plays || does === DOES.LURK || does === DOES.WRONG,
        lockedLabel: does === DOES.LURK ? 'HUSH' : 'WAIT',
        flashA: run.pressed[0] && run.time - run.pressed[0] < 0.1 ? 0.2 : 0,
        flashB: run.pressed[1] && run.time - run.pressed[1] < 0.1 ? 0.2 : 0,
        mobile: run.isMobile(),
        lit: { a: does === DOES.CALL || does === DOES.CLINK || does === DOES.DRINK, b: does === DOES.CALL },
        subs: label[does] ?? ['A', 'B'],
        waiting: { a: does === DOES.DRINK ? toast.left : 0, b: 0 },
        y: 167, places: { a: Math.min(40, a), b: Math.max(280, b) }
    });
    drawSlate(ctx, run);
}
