/**
 * The regulars' table (Stammtisch) at the opening ceremony. Everybody on the bench sways and
 * toasts, but these have a habit of their own: one sleeps through everything, one knits, one
 * bathes his feet, one has the largest tuft of chamois hair in the district on his hat, and
 * the smallest came with a balloon. The dog is not allowed in here.
 */
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { pouredSet } from '../../render/occasion.js';
import { bubble, coloursOf, stamp } from './pixelMaps.js';
import { edgeAt, floorAt } from './frontTable.js';
import { ARM_RAISED, HEADS, MUG } from './schunkelSprites.js';
import { swayOffset } from './sway.js';

const box = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const BLACK = '#000000';
const WHITE = rgb([7, 7, 7]);
const flip = (time, pace) => Math.floor(time * pace) % 2;

const SLEEPER = [ // a round back, and the hat over the eyes
    '....kkkkkk......', '..kksssssskk....', '.kssvsssssvkk...', 'kssvssskkkkkkk..', 'kssvsskttttttkk.',
    'ksssskTTTTTTTTTk', 'ksssskfffkkffFk.', 'kssssskffffmmfk.', 'kfffssskkffffkk.', '.kkkkkkkkkkkkk..'
];

/** Fast asleep, face on his arm. When the tent raises its mugs one arm goes up all by itself. */
export function drawSleeper(ctx, guest, look, toast, time) {
    const colours = coloursOf(look);
    return () => { // on the table, so after it
        const y = guest.seat - 6 - flip(time, 0.7);
        const high = toast && toast.age >= 1 && toast.age < toast.length - 0.5;
        if (high) {
            const { arm, armX, armY, mugX, mugY } = ARM_RAISED.big;
            const bob = toast.age % 1 < 0.25 ? 1 : 0;
            stamp(ctx, arm, guest.x + armX + 2, y + armY + bob, colours);
            stamp(ctx, MUG.big, guest.x + mugX + 2, y + mugY + bob, pouredSet(colours, 'yY'));
        }
        stamp(ctx, SLEEPER, guest.x - 2, y, colours);
        for (const n of [0, 1]) { // Zzz
            const age = (time * 0.35 + n * 0.5) % 1;
            ctx.font = '6px monospace';
            ctx.textAlign = 'left';
            for (const [colour, d] of [[BLACK, 1], [rgb([5, 6, 7]), 0]]) {
                ctx.fillStyle = colour;
                drawText(ctx, 'Z', guest.x + 2 + d - Math.round(age * 4), Math.round(y - 3 + d - age * 13));
            }
        }
    };
}

/** The needles never rest; after the tap they keep time. */
export function drawKnitting(ctx, guest, parts, beat, time) {
    const { bodyX, bodyY, colours } = parts;
    const stitch = beat === null ? flip(time, 5) : flip(beat, 2);
    box(ctx, BLACK, bodyX - 2, bodyY + 1, 3, 5);
    box(ctx, BLACK, bodyX + 9, bodyY + 1, 3, 5);
    box(ctx, colours.b, bodyX - 1, bodyY + 1, 2, 4);
    box(ctx, colours.b, bodyX + 9, bodyY + 1, 2, 4);
    const y = bodyY + 4;
    for (const rim of [1, 0]) { // two needles, crossed, with knobs
        for (let i = 0; i < 8; i++) {
            const colour = rim ? BLACK : i === 7 ? rgb([7, 0, 2]) : WHITE;
            box(ctx, colour, bodyX + 2 + i - rim, y + 1 - i + stitch, 1 + rim * 2, 1);
            box(ctx, colour, bodyX + 8 - i - rim, y + 2 - i - stitch, 1 + rim * 2, 1);
        }
    }
    box(ctx, BLACK, bodyX + 1, y, 8, 4);
    box(ctx, colours.f, bodyX + 1, y + 1 - stitch, 2, 2);
    box(ctx, colours.f, bodyX + 7, y + stitch, 2, 2);
}

const [BLUE, SNOW] = [rgb([1, 4, 7]), rgb([7, 7, 7])];
/** Seconds of knitting, pixels of scarf: it reaches the dog first and then the stairs. */
export const scarfLength = (time) => Math.round(Math.min(112, 58 + time * 1.4));

/** Over the edge of the table, down, and along the floor. */
export function drawScarf(ctx, guest, time) {
    const from = guest.x + 1;
    const shift = guest.shift ?? 0;
    const edge = edgeAt(from - shift);
    const long = scarfLength(time);
    const path = (d) => {
        if (d < 6) return [from + 3 - (d >> 1), edge - 6 + d, true];
        if (d < 21) return [from, edge - 6 + d, true];
        const x = from + d - 21;
        return [x, floorAt(x - shift) + (Math.floor((d + 2) / 7) % 2), false];
    };
    for (let d = 0; d < long; d++) {
        const [x, y, falls] = path(d);
        box(ctx, BLACK, x - 1, y - 1, falls ? 6 : 3, falls ? 3 : 6);
    }
    for (let d = 0; d < long; d++) {
        const [x, y, falls] = path(d);
        ctx.fillStyle = Math.floor((long - d) / 4) % 2 ? BLUE : SNOW;
        ctx.fillRect(x, y, falls ? 4 : 1, falls ? 1 : 4);
    }
    const [x, y] = path(long); // the fringe
    for (const dy of [0, 2]) box(ctx, SNOW, x, y + dy, 2, 1);
}

/** Bare feet in warm water, and somebody who keeps him company. */
export function drawFootBath(ctx, x, floor, beat, time) {
    const kick = beat === null ? 0 : flip(beat, 1);
    const skin = rgb([5, 3, 1]);
    x += 1;
    box(ctx, BLACK, x + 1, floor - 11 - kick, 4, 8);
    box(ctx, BLACK, x + 5, floor - 12 + kick, 4, 8);
    box(ctx, skin, x + 2, floor - 11 - kick, 2, 7);
    box(ctx, skin, x + 6, floor - 12 + kick, 2, 8);
    box(ctx, BLACK, x - 4, floor - 7, 19, 9);
    box(ctx, rgb([5, 5, 6]), x - 3, floor - 6, 17, 6);
    box(ctx, rgb([3, 3, 4]), x + 9, floor - 5, 5, 5);
    box(ctx, rgb([6, 7, 7]), x - 3, floor - 6, 17, 1);
    box(ctx, rgb([2, 5, 7]), x - 1, floor - 7, 13, 1);
    box(ctx, rgb([3, 3, 4]), x - 3, floor - 1, 17, 1);
    const bob = flip(time, 1.5);
    box(ctx, BLACK, x + 8, floor - 12 + bob, 6, 6); // the duck
    box(ctx, rgb([7, 6, 0]), x + 9, floor - 9 + bob, 4, 2);
    box(ctx, rgb([7, 6, 0]), x + 11, floor - 11 + bob, 2, 3);
    box(ctx, rgb([7, 3, 0]), x + 13, floor - 10 + bob, 1, 1);
    box(ctx, BLACK, x + 12, floor - 11 + bob, 1, 1);
    if (beat !== null && beat % 1 < 0.4) for (const [dx, dy] of [[-3, 10], [1, 13], [6, 12]]) box(ctx, rgb([3, 6, 7]), x + dx, floor - dy + Math.floor((beat % 1) * 8), 1, 1);
}

/** As high as his head, and always a little late. */
export function drawGamsbart(ctx, parts, beat, time) {
    const lag = beat === null ? Math.sin(time * 1.3) * 0.7 : swayOffset(beat - 0.7, 4) * -0.8;
    const [x, y] = [parts.headX + 5, parts.headY + 3];
    const wide = [2, 2, 3, 3, 4, 5, 6, 7, 8, 9, 9]; // like a shaving brush, frayed at the top
    wide.forEach((w, row) => {
        const h = row + 1;
        const left = x + Math.round(lag * (h / 9) ** 2) - (w >> 1);
        box(ctx, BLACK, left - 1, y - h, w + 2, 1);
        for (let i = 0; i < w; i++) {
            if (h === wide.length && i % 2) continue;
            box(ctx, h > 8 ? TIPS : i % 3 === 1 ? HAIRS[1] : HAIRS[0], left + i, y - h, 1, 1);
        }
    });
}
const TIPS = rgb([7, 6, 4]);
const HAIRS = [rgb([3, 2, 1]), rgb([2, 1, 0])];

/** Just tall enough to see over the edge, legs that do not reach the ground, a lemonade. */
export function drawChild(ctx, guest, look, beat, time) {
    const colours = coloursOf(look);
    const lean = beat === null ? 0 : swayOffset(beat, 1);
    const floor = floorAt(guest.x + 5 - (guest.shift ?? 0)) - 5;
    const swing = beat === null ? flip(time, 1.2) : flip(beat, 1);
    [[2, swing ? 1 : -1], [6, swing ? -1 : 1]].forEach(([dx, dy]) => {
        box(ctx, BLACK, guest.x + dx - 1, floor - 8 + dy, 4, 7);
        box(ctx, rgb([6, 6, 6]), guest.x + dx, floor - 8 + dy, 2, 4);
        box(ctx, rgb([5, 0, 1]), guest.x + dx, floor - 4 + dy, 2, 2);
    });
    stamp(ctx, HEADS.small.braids, guest.x + 1 + lean, guest.seat - 7, colours);
    const hand = { x: guest.x + 9, y: guest.seat - 3 };
    return () => {
        for (const x of [guest.x - 1, hand.x]) {
            box(ctx, BLACK, x - 1, hand.y + 1, 4, 4);
            box(ctx, colours.f, x, hand.y + 2, 2, 2);
        }
        box(ctx, BLACK, guest.x + 3, guest.seat + 1, 5, 5); // lemonade, with a straw
        box(ctx, rgb([7, 7, 4]), guest.x + 4, guest.seat + 2, 3, 3);
        box(ctx, rgb([7, 1, 1]), guest.x + 6, guest.seat - 1, 1, 3);
        const drift = beat === null ? Math.round(Math.sin(time * 0.9) * 2) : swayOffset(beat - 0.5, 4);
        const [x, y] = [hand.x + 3 + drift, hand.y - 47 + Math.round(Math.sin(time * 1.4))];
        for (let i = 0; i < 38; i++) box(ctx, rgb([5, 5, 5]), hand.x + 1 + Math.round(((x - hand.x) * i) / 38 + Math.sin(i * 0.3)), hand.y - i, 1, 1);
        stamp(ctx, BALLOON, x - 6, y - 4, BALLOON_COLOURS);
    };
}
const BALLOON = [
    '..kkk...kkk..', '.krrrk.krrrk.', 'krwrrrkrrrrrk', 'krwrrrrrrrrRk', 'krrrrrrrrrrRk', 'krrrrrrrrrRRk',
    '.krrrrrrrrRk.', '..krrrrrrRk..', '...krrrrRk...', '....krrRk....', '.....krk.....', '.....kkk.....'
];
const BALLOON_COLOURS = { k: BLACK, r: rgb([7, 0, 2]), R: rgb([4, 0, 1]), w: rgb([7, 5, 6]) };

// --- The dog -----------------------------------------------------------------------

const DOG_COLOURS = { k: BLACK, b: rgb([5, 3, 1]), B: rgb([3, 1, 0]), t: rgb([7, 5, 2]), w: WHITE, r: rgb([6, 0, 1]) };
const DOG = {
    asleep: [
        '..............kkkk....',
        '...kkkkkkkkkkkbbbbkk..',
        '..kbbbbbbbbbbkBBbbbbk.',
        '.kbbbbbbbbbbbkBBkkbbkk',
        'kBkbbbbbbbbbrkBBbbbbkk',
        'kBkbbkkkkbbbrkBktttttk',
        '.kkttk..kkttttkkkkkkk.'
    ],
    sits: [
        '...............kkkk...',
        '..............kbbbbkk.',
        '.............kBBbwkbbk',
        'k............kBBbbbbkk',
        'kk..........kbBBkttttk',
        '.kBkkkkkkkkkkbBkrkkkk.',
        '..kbbbbbbbbbbbkbrk....',
        '..kbbbbbbbbbbbbbk.....',
        '..kbbkkkkkkbbttk......',
        '..kbbk....kbbbk.......',
        '..kttk....kttk........',
        '...kk......kk.........'
    ],
    howls: [
        '................kkkk..',
        '...............kbbkbk.',
        '..............kbbbkkk.',
        'k............kBbwbk...',
        'kk...........kBBbbk...',
        '.kBkkkkkkkkkkkBBrk....',
        '..kbbbbbbbbbbbbrbk....',
        '..kbbbbbbbbbbbbbk.....',
        '..kbbkkkkkkbbttk......',
        '..kbbk....kbbbk.......',
        '..kttk....kttk........',
        '...kk......kk.........'
    ]
};

/** The dachshund under the table: asleep on the scarf until the tap, then he has work to do. */
export function drawDog(ctx, { x, table, beat, time, party }) {
    const floor = floorAt(x + 10) + 5;
    if (!party) {
        const rows = DOG.asleep;
        stamp(ctx, rows, x, floor - rows.length, DOG_COLOURS);
        if (flip(time, 0.8)) box(ctx, DOG_COLOURS.b, x + 4, floor - rows.length, 8, 1); // he breathes
        return;
    }
    const howls = beat !== null && beat % 48 >= 45; // the end of every phrase is his
    const rows = howls ? DOG.howls : DOG.sits;
    stamp(ctx, rows, x, floor - rows.length, DOG_COLOURS);
    const wag = beat === null ? flip(time, 8) : flip(beat, 2);
    box(ctx, BLACK, x - 2 + wag, floor - 12, 3, 4);
    box(ctx, DOG_COLOURS.B, x - 1 + wag, floor - 11, 1, 3);
    if (howls) {
        bubble(ctx, 'AUUU!', x + 25, floor + 1);
        return;
    }
    // a chain of sausages leads from somebody's plate to his mouth
    const mouth = { x: x + 20, y: floor - 7 };
    const from = { x: mouth.x, y: table - 3 };
    const tug = flip(time, 2.5);
    for (let i = 0; i < 4; i++) {
        const y = from.y + i * 4 + tug;
        if (y > mouth.y) break;
        const px = Math.round(from.x + ((mouth.x - from.x) * i) / 4) + (i % 2);
        box(ctx, BLACK, px - 2, y - 1, 4, 5);
        box(ctx, rgb([6, 2, 1]), px - 1, y, 2, 3);
        box(ctx, rgb([7, 4, 2]), px - 1, y, 1, 1);
    }
}
