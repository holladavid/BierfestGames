import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { drawn } from '../../render/phases.js';
import { view } from '../../render/view.js';
import { box, grain, piece } from '../../render/woodwork.js';
import { VESSELS, drawVessel } from '../../shared/athlete/drinks/vessels.js';
import { board, drawActionButtons } from '../../shared/Hud.js';
import { drawMat } from '../../shared/inn/paper.js';
import { getLook } from '../../shared/athlete/looks.js';
import { drawBigVessel, drawCount } from './bigVessels.js';
import { drawTheFly } from './fly.js';
import { DOES } from './Toast.js';
import { hopOf } from './trickPoses.js';

const MAT = { w: 78, h: 33, y: 152, x: [80, 162] };
const SLATE = { x: 70, y: 189, w: 180, h: 10 };
const PANEL = { x: 80, y: 151, w: 160, h: 36 };
const DROPS = 0.16;             // s until a mat has fallen on the table

/** What it is called at home, and what belongs to it: on each side of the picture. */
export const LABELS = {
    lage: [['LÜTTJE', 'LAGE'], ['KORN IN', 'AT THE', 'LINE']],
    tumbler: [['BIA ĐÁ', 'ON ICE'], ['LET GO', 'BEFORE ICE', 'MEETS NOSE']],
    kantsi: [['A HORN', 'OF RED'], ['AIR IN', 'THE TIP?', 'LET IT OUT']],
    shot: [['AQUAVIT', 'TINY'], ['THEN LOOK', 'AT HER']],
    masu: [['SAKE', 'IN MASU'], ['BOTH HANDS', 'LEAVE ONE', 'DROP']]
};
/** ...and if somebody has a trick, it is something else that belongs to it. */
const HELP = { straw: ['DIETER', 'HAS A', 'STRAW'], gulp: ['ICE IS', 'ONLY', 'WATER'], kiss: ['NOBODY', 'MINDS', 'TONIGHT'], push: ['UP WITH', 'YOU, DOWN', 'WITH IT'] };
const COUNT = ['MỘT', 'HAI', 'BA', 'DÔ!'];
const LINGERS = 0.55;           // s that one still sees how it has gone

/** "MỘT, HAI, BA, DÔ!" needs two lines; the others one. */
export const linesOf = (word) => {
    if (word.length < 12) return [word];
    const at = word.indexOf(',', 4) + 1;
    return [word.slice(0, at), word.slice(at + 1)];
};

/** `hop` 0..1: on its way over (or under) the other one, from where that one is going to be. */
function mat(ctx, i, { word, vessel, right }, { kind, sketch, age, letter, hop = null }) {
    const falls = Math.max(0, 1 - age / DROPS);
    const p = hop === null ? 1 : Math.min(1, hop * 1.15);
    const x = Math.round(MAT.x[1 - i] + (MAT.x[i] - MAT.x[1 - i]) * p * p * (3 - 2 * p));
    const y = MAT.y + Math.round(falls * falls * 26 - Math.sin(p * Math.PI) * (i ? 30 : 9));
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
    lines.forEach((line, n) => drawText(ctx, line, x + (MAT.w >> 1) + (beside ? 7 : lines.length > 1 ? 4 : 0), base + n * 12, MAT.w - (beside ? 18 : 6)));
    ctx.textAlign = 'left';
}

function drawMats(ctx, run) {
    const { phase, toast, time } = run;
    if (phase !== 'TOAST' || !toast) return;
    const { does, plan, age, quiet, answer } = toast;
    if (does === DOES.CLINK || does === DOES.DRINK || does === DOES.DONE) return;
    if (plan.late && does === DOES.LURK) return;
    const since = plan.late ? (does === DOES.CALL ? age : 9) : quiet + (does === DOES.LURK ? 0 : 9);
    const hop = hopOf(run);
    const fits = toast.anything && does === DOES.CALL ? { word: 'HOLLADIO!', vessel: null, right: true } : null;
    plan.mats.forEach((each, i) => {
        const wrong = does === DOES.WRONG;
        const kind = wrong ? (i === answer ? 'gone' : age > 0.75 && Math.floor(time * 6) % 2 ? 'go' : 'plain') : 'plain';
        mat(ctx, i, fits ?? each, { kind: fits ? 'go' : kind, sketch: plan.sketch, age: since - i * 0.05, letter: 'AB'[i], hop });
    });
}

/** What is still in there, as big as it feels, and what has to be done with it. */
function drawPanel(ctx, { toast, time, player }) {
    const { x, y, w, h } = PANEL;
    const { does, custom, moment, result, hands, left, plan: { guest } } = toast;
    const golden = moment && Math.floor(time * 10) % 2;
    piece(ctx, `toast panel ${golden ? 'gold' : ''}`, x, y, w, h, (sheet) => {
        box(sheet, '#000000', 0, 0, w, h);
        box(sheet, golden ? [7, 6, 1] : [6, 4, 1], 1, 1, w - 2, h - 2);
        box(sheet, [4, 2, 0], 2, 2, w - 4, h - 4);
        grain(sheet, 2, 3, w - 4, h - 5, [[5, 3, 1], [3, 1, 0]], 4);
    });
    const look = getLook(player.look);
    const counted = Boolean(custom.counts) && (does === DOES.CLINK || (does === DOES.DRINK && toast.age < 0.22 && result?.during === DOES.CLINK));
    const looks = does === DOES.LOOK || result?.during === DOES.LOOK;
    const [line] = moment ? [moment] : toast.coming;
    const now = result && (counted || result.during !== DOES.CLINK) ? result : null; // what was at the clink is over
    const { vessel } = guest;
    drawBigVessel(ctx, vessel, x + (w >> 1), y + 2, {
        left, time: drawn(time), slosh: toast.drinks ? Math.round(Math.sin(drawn(time) * 13) * 2) / 2 : 0,
        near: toast.near, gold: Boolean(moment), mark: line?.at ?? null, beat: counted ? toast.beat : null,
        what: now?.what ?? null, since: now ? toast.clock - now.clock + (does === DOES.DONE ? toast.age : 0) : 9, kept: toast.kept,
        straw: toast.used?.how === 'straw' && Boolean(toast.flows), whole: toast.used?.how === 'gulp' && left < 0.55, hands, skin: look.skin.base, shade: look.skin.shade, own: look.hair[0], eyes: looks ? [guest.look.skin.base, [1, 4, 7], guest.look.hair[1]] : null
    });
    if (looks) return;
    ctx.textAlign = 'center';
    if (counted) drawCount(ctx, x + w - 34, y + 24, toast.beat, COUNT);
    else [LABELS[vessel][0], HELP[toast.used?.how] ?? LABELS[vessel][1]].forEach((lines, side) => {
        ctx.fillStyle = side ? (golden ? '#FFFFFF' : rgb([7, 5, 2])) : rgb([7, 7, 4]);
        ctx.font = side ? '6px monospace' : 'bold 8px monospace';
        ctx.textAlign = 'center';
        lines.forEach((text, i) => drawText(ctx, text, side ? x + w - 24 : x + (vessel === 'masu' ? 21 : 25), y + 26 - lines.length * 5 + i * (lines.length > 2 ? 9 : 10), side || vessel !== 'masu' ? 46 : 40)); // hands take room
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

/** Somebody sleeps through all of it. */
const ASLEEP = ['SLEEP', 'WELL!'];
const label = { LURK: ['HANDS', 'OFF!'], CALL: ['THIS ONE?', 'THAT ONE?'], WRONG: ['OH...', 'OH...'], CLINK: ['CLINK!', ''], LOOK: ['', 'UP HERE!'], DONE: ['AAH!', ''] };

/** What stands on the boards below the barrels while somebody drinks. */
function drinking({ custom, hands, moment, flows, used }) {
    if (flows) return used.how === 'push' ? ['WHOOSH!', ''] : ['LOOK, NO', 'HANDS!'];
    if (moment?.up) return ['LET GO!', custom.hands === 2 ? 'LET GO!' : ''];
    if (custom.hands === 2) return hands === 2 ? ['HOLD', 'HOLD'] : ['BOTH!', 'BOTH!'];
    return ['HOLD=DRINK', moment ? 'NOW!' : ''];
}

/** `at`: where everybody's head is (drawCompany()): grandpa's is of interest to the fly. */
export function drawHud(ctx, run, at) {
    const { phase, toast, time } = run;
    if (phase === 'OVER') return;
    const plays = phase === 'TOAST' && toast;
    const does = plays ? toast.does : null;
    if ([DOES.CLINK, DOES.DRINK, DOES.LOOK].includes(does) || (phase === 'DOWN' && run.age < LINGERS)) drawPanel(ctx, run);
    else drawMats(ctx, run);
    const nose = at?.get('opa')?.head;
    drawTheFly(ctx, run, MAT.x.map((x) => [x, MAT.y, MAT.w, MAT.h]), nose ? { x: nose.x + 5, y: nose.y + 6 } : null);
    const { a, b } = view.buttons;
    const drinks = does === DOES.CLINK || does === DOES.DRINK;
    const { moment = null, custom = null } = plays ? toast : {};
    const word = (thumb) => (moment && (moment.thumb === thumb || moment.thumb === 2) ? moment.word : null);
    const calls = [word(0), word(1)];
    const runsOut = moment ? moment.age / moment.lasts : 0;
    const flash = (i) => (run.pressed[i] && time - run.pressed[i] < 0.1 ? 0.2 : 0);
    const singing = run.arms;
    const waits = plays && (toast.asleep || toast.hopping); // nothing that a thumb could do
    drawActionButtons(ctx, {
        locked: !plays || does === DOES.LURK || does === DOES.WRONG || does === DOES.DONE || waits,
        lockedLabel: waits ? (toast.asleep ? 'ZZZ' : 'HIC!') : does === DOES.LURK ? 'HUSH' : singing ? 'SING' : 'WAIT',
        flashA: flash(0), flashB: flash(1), mobile: run.isMobile(), calls,
        lit: waits ? { a: false, b: false } : { a: does === DOES.CALL || (drinks && !(does === DOES.CLINK && custom.counts)), b: does === DOES.CALL || (drinks && custom?.hands === 2) },
        subs: waits ? (toast.asleep ? ASLEEP : ['OOPS', '']) : does === DOES.DRINK ? drinking(toast) : does === DOES.CLINK && custom.counts ? ['', 'ON DÔ!'] : label[does] ?? (singing ? ['TRINK,', 'TRINK!'] : ['', '']),
        waiting: { a: calls[0] ? runsOut : does === DOES.DRINK ? toast.left : 0, b: calls[1] ? runsOut : 0 },
        y: 167, places: { a: Math.min(40, a), b: Math.max(280, b) }
    });
    drawSlate(ctx, run);
}
