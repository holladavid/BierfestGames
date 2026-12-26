/**
 * Frau Huber of the festival office. She writes everybody into the book, stamps it, and has
 * something to say about each of them (shared/athlete/stories.js knows why).
 */
import { rgb } from '../../render/palette.js';
import { stamp } from '../tent/pixelMaps.js';
import { box } from '../../render/woodwork.js';

/** On signing up: one for every figure. */
export const REMARKS = {
    sepp: 'THE CHAIR COUNTS AS HAND LUGGAGE.',
    vroni: 'TODAY YOU ARE A GUEST. PUT THE MUGS DOWN.',
    xaver: 'THE SWORD STAYS IN. I HAVE JUST EATEN.',
    resi: 'SIGN HERE. NO, THE DESK IS NOT FOR SALE.',
    flori: 'STOP WINKING. THIS IS AN OFFICE.',
    zenzi: 'DOES THE FLOWER NEED A FORM OF ITS OWN?',
    hias: 'WINDOW! SOMEBODY OPEN THE WINDOW!',
    gretl: 'BREATHE IN, GRETL. ONLY IN.',
    wastl: 'SIGN AT THE CROSS, WASTL. WASTL? WASTL!',
    toni: 'IS SHE ASLEEP? YOU ASK HER. I HAVE CHILDREN.',
    korbi: 'I SAID NAME, NOT HOLLADIO.',
    mitzi: 'NOT SO LOUD! THERE IS SNOW ON THE ROOF.',
    girgl: 'WIPE YOUR FEET. NOW THE REST OF YOU.',
    liesl: 'THE GOAT HAS EATEN THE FORM. TWICE.',
    alois: 'NO, ALOIS. THE BUS STOPS OUTSIDE.',
    traudl: 'HEART DROPS? AT YOUR AGE? GIVE ME SOME.'
};
export const FULL_BENCH = 'EIGHT. THE BENCH IS FULL. SO ARE THREE OF YOU.';
export const WELCOME_BACK = 'YOU AGAIN? THE BOOK IS STILL OPEN.';
export const WHO_GOES = 'WHO HAS TO BE HOME BY NINE?';
export const NOBODY_GOES = 'GOOD. I HATE PAPERWORK.';
export const gone = (name) => `${name}? NEVER HEARD OF.`;

const HEAD = [
    '............kkkkkk............',
    '...........khhHhhhk...........',
    '..........khhHhhHhhk..........',
    '..........khHhhHhhhk..........',
    '.........kkkhhhhhhkkk.........',
    '.......kkhhhhhhhhhhhhkk.......',
    '......khhhhHhhhhhhHhhhhk......',
    '.....khhhHhhhhhhhhhhHhhhk.....',
    '.....khhHhhhhkkkkhhhhHhhk.....',
    '....khhhhkkkkffffkkkkhhhhk....',
    '....khhkffffffffffffffkhhk....',
    '....khkfffffffffffffffFkhk....',
    '...kfkffkkkkffffffkkkkfFkfk...',
    '...kfkfffffkkffffkkffffFkfk...',
    '...kFkfggggggffffggggggFkFk...',
    '....kkfgwwwwggggggwwwwgFkk....',
    '.....kfgwwwwgfffFgwwwwgFk.....',
    '.....kffggggffffFfgggg.Fk.....',
    '.....kfrrffffffFFffffrrFk.....',
    '.....kfrrfffffkkkffffrrFk.....',
    '......kffffffffffffffffFk.....',
    '......kfffffffffffffffFk......',
    '.......kffffffffffffFFk.......',
    '........kfffffffffFFFk........',
    '.........kkfffffFFFkk.........',
    '...........kkkkkkkk...........'
];
const BODY = [
    '.........kkkwfffFwkkk.........',
    '......kkkcckwwfFwwkcckkk......',
    '....kkcccccckwwwwkcccccCkk....',
    '...kcccccccckkwwkkccccccCCk...',
    '..kccccccccccckkcccccccccCCk..',
    '..kcccccccccccykccccccccccCk..',
    '.kccccccccccccckcccccccccccCk.',
    '.kcccckcccccccckcccccccckccCk.',
    '.kcccckccccccccycccccccckccCk.',
    '.kcccckcccccccckcccccccckccCk.'
];
const COLOURS = {
    k: '#000000', h: rgb([5, 5, 6]), H: rgb([3, 3, 4]), f: rgb([7, 5, 3]), F: rgb([6, 4, 2]), r: rgb([7, 3, 2]), g: rgb([7, 5, 0]),
    w: rgb([7, 7, 7]), c: rgb([4, 1, 4]), C: rgb([3, 0, 3]), y: rgb([7, 6, 1])
};

export const CLERK = { w: 30, h: 34 };
const STAMP_LANDS = 0.16; // s

/**
 * Behind the desk, (x, y) is her top left corner and `desk` the edge of it.
 * @param {object} state time, talks (s she has been talking, or null), stamped (s since she let
 *        the stamp go down, or null), look: -1 | 0 | 1 where she looks, cross: she holds the red pencil
 */
export function drawClerk(ctx, x, y, { time, talks = null, stamped = null, look = 0, cross = false }) {
    const busy = stamped !== null && stamped < 0.6;
    const nod = busy && stamped > STAMP_LANDS && stamped < 0.3 ? 1 : 0;
    stamp(ctx, BODY, x, y + HEAD.length - 2, COLOURS);
    const top = y + nod;
    stamp(ctx, HEAD, x, top, COLOURS);
    const blink = time % 3.7 < 0.12;
    for (const [eye, dx] of [[8, 0], [18, 0]]) { // over the rim of her glasses
        if (blink) box(ctx, COLOURS.F, x + eye, top + 15, 4, 1);
        else {
            box(ctx, '#000000', x + eye + 1 + look + dx, top + 15, 2, 2);
            box(ctx, COLOURS.F, x + eye, top + 14, 4, 1);
        }
    }
    const open = talks !== null && Math.floor(talks * 9) % 3 !== 0;
    if (open) {
        box(ctx, '#000000', x + 12, top + 21, 6, 3);
        box(ctx, rgb([6, 0, 1]), x + 13, top + 22, 4, 1);
    } else {
        box(ctx, rgb([5, 0, 1]), x + 12, top + 22, 6, 1);
        box(ctx, COLOURS.F, x + 11, top + 23, 1, 1);
        box(ctx, COLOURS.F, x + 18, top + 23, 1, 1);
    }

    // her right hand, with the stamp or the red pencil
    const lift = busy ? (stamped < STAMP_LANDS ? Math.round((1 - stamped / STAMP_LANDS) * 14) : 0) : 5 + (Math.floor(time * 1.5) % 2);
    const [hx, hy] = [x + 33, y + 25 - lift];
    for (const [grow, colour] of [[1, '#000000'], [0, COLOURS.c]]) {
        for (let i = 0; i <= 8; i++) box(ctx, colour, x + 25 + i - grow, Math.round(y + 30 + ((hy + 1 - y - 30) * i) / 8) - grow, 4 + grow * 2, 4 + grow * 2);
    }
    if (cross) {
        for (let i = 0; i < 9; i++) box(ctx, i > 7 ? '#000000' : [7, 0, 0], hx + 6 - (i >> 1), hy - 4 + i, 2, 1);
    } else {
        box(ctx, '#000000', hx + 1, hy - 7, 7, 8);
        box(ctx, [6, 3, 0], hx + 2, hy - 6, 5, 6);
        box(ctx, [7, 5, 1], hx + 2, hy - 6, 1, 5);
        box(ctx, '#000000', hx - 1, hy + 4, 11, 5);
        box(ctx, [4, 2, 0], hx, hy + 5, 9, 2);
        box(ctx, [6, 0, 0], hx, hy + 7, 9, 1);
    }
    box(ctx, '#000000', hx - 1, hy - 1, 8, 6);
    box(ctx, COLOURS.f, hx, hy, 6, 4);
    box(ctx, COLOURS.F, hx, hy + 3, 6, 1);
    for (const dy of [1, 3]) box(ctx, COLOURS.F, hx + 4, hy + dy, 2, 1);
}
