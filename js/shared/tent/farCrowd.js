/**
 * The whole village, far behind in the dark of the tent: small, but with hats, buns and moustaches. They stand close
 * together, those in front hide those behind them.
 */
import { rgb } from '../../render/palette.js';
import { MAX_WING, STAGE, view } from '../../render/view.js';
import { pouredSet } from '../../render/occasion.js';
import { stamp } from './pixelMaps.js';
import { swayOffset } from './sway.js';

const BODY = 26;   // rows below the head, enough for the last one in the back
const HEADS = [
    ['.......w...', '...hhhhw...', '...hhhhh...', '..HHHHHHH..', '...fefef...', '...fffff...', '...fmmmf...', '....fff....'],
    ['...........', '....hhh....', '...hhHhh...', '..hhfffhh..', '..hfefefh..', '..hfffffh..', '..hhfmfhh..', '..h.fff.h..'],
    ['...........', '...........', '....fff....', '...fffff...', '...fefef...', '..hfffffh..', '...hmmmh...', '....fff....'],
    ['....hh.....', '....hHh....', '...hhhhh...', '...hhhhh...', '...fefef...', '...fffff...', '....fmf....', '....fff....'],
    ['...........', '...HHHHH...', '..HHHHHHH..', '...hhhhh...', '...fefef...', '...fffff...', '...fffff...', '....fff....'],
    ['...hhhhh...', '..hhhhhhh..', '..hhfffhh..', '..hfffffh..', '..hfefefh..', '..hfffffh..', '...hfmfh...', '....fff....'],
    ['...........', '...hhhhh...', '..hhhhhh...', '..hhffff...', '...fefef...', '...fffff...', '...hhmhh...', '....hhh....']
];
const TOPS = [ // what one sees of their clothes
    (dx, row) => (Math.abs(dx) === 2 || row === 4 ? 'b' : 'c'),
    (dx, row) => (row < 2 && Math.abs(dx) < 2 ? 'f' : Math.abs(dx) > 3 ? 'w' : 'c'),
    (dx) => (dx === 0 ? 'b' : 'c'),
    (dx, row) => ((dx + row) % 2 ? 'c' : 'b')
];
const people = HEADS.flatMap((head) => TOPS.map((top) => [...head, ...Array.from({ length: BODY }, (_, row) => {
    const half = row === 0 ? 3 : row === 1 ? 4 : 5;
    return Array.from({ length: 11 }, (_, i) => { const dx = i - 5; return Math.abs(dx) > half ? '.' : Math.abs(dx) === 5 ? 'k' : top(dx, row); }).join('');
})]));

const RAISED = ['www.', 'yyyk', 'yyyk', 'yyy.', '.f..', '.cc.', '..cc', '..cc', '..cc', '..cc'];
const CLAPS = [['f.......f', 'c.......c', 'cc.....cc', '.c.....c.'], ['....f....', '...cfc...', '..cc.cc..', '.cc...cc.']];

const clothes = [[2, 1, 1], [3, 2, 1], [2, 1, 2], [1, 1, 3], [1, 2, 1], [3, 1, 1]];
const hair = [[2, 1, 0], [3, 2, 0], [3, 3, 3], [1, 0, 0], [4, 2, 0]];
const COLOURS = Array.from({ length: 30 }, (_, i) => {
    const c = clothes[i % 6];
    const all = { k: [1, 0, 0], c, b: c.map((v) => Math.max(0, v - 1)), f: [4, 2, 1], e: [1, 0, 0], m: [2, 0, 0], h: hair[i % 5], H: hair[i % 5].map((v) => Math.min(7, v + (i % 2 ? 1 : 0))), w: [4, 4, 4], y: [6, 4, 0] };
    return Object.fromEntries(Object.entries(all).map(([key, colour]) => [key, rgb(colour)]));
});

/** `count` of them over `width` pixels from x on. */
const row = (count, from, width) => Array.from({ length: count }, (_, i) => ({
    x: ((i * 53) % width) + from, y: 74 + ((i * 7) % 5) * 5, phase: i * 1.7, mug: i % 4 === 0, claps: i % 4 === 2,
    rows: people[(i * 11) % people.length], colours: COLOURS[(i * 7) % COLOURS.length]
})).sort((a, b) => a.y - b.y);
const FAR = [
    ...row(62, -3, 326),
    ...row(23, -MAX_WING - 5, MAX_WING - 2), ...row(23, STAGE.width + 4, MAX_WING - 2)
];

/**
 * `doing`: what the tent does (ACTS in Festzelt.js). `up` lifts them, `bottom` is where the furniture in front of them
 * begins. `beat` of a song, if they sway to one.
 */
export function drawFarCrowd(ctx, { doing, time, beat = null, up = 0, bottom = 98 }) {
    const wild = ['party', 'pogo', 'chant'].includes(doing);
    const still = ['hush', 'gasp', 'groan', 'breath'].includes(doing);
    const cheers = wild || doing === 'toast';
    const clap = wild || doing === 'polite' || doing === 'clap' ? CLAPS[Math.floor(time * (wild ? 6 : 4)) % 2] : null;
    ctx.save();
    ctx.beginPath();
    ctx.rect(view.left, 24, view.width, bottom - 24);
    ctx.clip();
    for (const { x, y, phase, mug, claps, rows, colours } of FAR) {
        if (x < view.left - 12 || x > view.right + 12) continue;
        const hop = still ? 0 : Math.round(Math.abs(Math.sin(time * (wild ? 8 : 2.4) + phase)) * (wild ? 3 : 1));
        const left = x - 3 + (beat === null ? 0 : swayOffset(beat, 2, y % 2 ? Math.PI : 0)); // every other bench the other way
        const top = y - hop - up;
        if (mug && cheers) stamp(ctx, RAISED, left + 9, top - 3, pouredSet(colours, 'y'));
        stamp(ctx, rows, left, top - 2, colours);
        if (claps && clap) stamp(ctx, clap, left + 1, top + 1, colours);
    }
    ctx.restore();
}
