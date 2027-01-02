import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { poured } from '../render/occasion.js';

// The small pictures of the tricks: used at the funnel, at the judges' desk and on the
// result card. All in game pixels; (x, y) is the top left corner unless said otherwise.

/**
 * Draws a picture given as rows of letters; letters without a colour stay empty.
 * `size` is the edge of one letter in game pixels.
 */
function sprite(ctx, rows, x, y, colors, { mirrored = false, size = 1 } = {}) {
    rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
            const color = colors[row[mirrored ? row.length - 1 - i : i]];
            if (!color) continue;
            ctx.fillStyle = color;
            ctx.fillRect(x + i * size, y + j * size, size, size);
        }
    });
}

export function bubble(ctx, text, x, y, width, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, 15);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 2, y + 2, width - 4, 11);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, text, x + Math.floor(width / 2), y + 11);
    ctx.textAlign = 'left';
}

export function note(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 6, 3, 3);
    ctx.fillRect(x + 2, y, 1, 7);
    ctx.fillRect(x + 3, y + 1, 2, 2);
}

export function halo(ctx, x, y) {
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.fillRect(x - 7, y, 15, 2);
    ctx.fillRect(x - 7, y + 4, 15, 2);
    ctx.fillRect(x - 9, y + 2, 3, 2);
    ctx.fillRect(x + 7, y + 2, 3, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - 3, y, 3, 1);
}

const HEART = [
    '.XX.XX.',
    'XoXXXXX',
    'XXXXXXX',
    '.XXXXX.',
    '..XXX..',
    '...X...'
];
const SMALL_HEART = [
    '.X.X.',
    'XXXXX',
    '.XXX.',
    '..X..'
];

export function heart(ctx, x, y, { big = true, size = 1 } = {}) {
    sprite(ctx, big ? HEART : SMALL_HEART, x, y, { X: rgb([7, 0, 2]), o: rgb([7, 5, 6]) }, { size });
}

const MUG = [
    '...FFFF.FF...',
    '..FFFFFFFFF..',
    '...KFFFFFFFK.',
    'KKKKYyYYYYYK.',
    'K..KYyYFYYYK.',
    'K..KYyYYYYYK.',
    'K..KYyYYYYYK.',
    'KKKKYyYYYYYK.',
    '...KYyYYYYYK.',
    '...KKKKKKKKK.'
];

/** A full mug, handle on the left; `mirrored` for the one that comes from the right. */
export function mug(ctx, x, y, { mirrored = false, size = 1 } = {}) {
    sprite(ctx, MUG, x, y, {
        K: '#000000', F: '#FFFFFF', Y: rgb(poured([7, 5, 0])), y: rgb(poured([7, 7, 4]))
    }, { mirrored, size });
}

/**
 * Two mugs that meet in the middle at `x`: `age` seconds since they set off. The foam
 * flies when they hit, and they settle a little apart.
 */
export function clink(ctx, x, y, age, size = 1) {
    const arrive = 0.22;
    const way = Math.max(0, 1 - age / arrive);
    const rebound = age < arrive ? 0 : Math.max(0, Math.sin((age - arrive) * 14)) * 3;
    const apart = Math.round((22 * way * way + rebound) * size);
    const lift = Math.round(6 * way * size);
    mug(ctx, x - 12 * size - apart, y + lift, { size });
    mug(ctx, x - size + apart, y + lift, { mirrored: true, size });
    splashOfFoam(ctx, x, y, age - arrive, size);
}

/** One mug that flies in from the right and meets whatever is at `x`: a judge's own Mass. */
export function cheers(ctx, x, y, age, size = 1) {
    const arrive = 0.22;
    const way = Math.max(0, 1 - age / arrive);
    const rebound = age < arrive ? 0 : Math.max(0, Math.sin((age - arrive) * 14)) * 3;
    const apart = Math.round((14 * way * way + rebound) * size);
    mug(ctx, x - size + apart, y + Math.round(6 * way * size), { mirrored: true, size });
    splashOfFoam(ctx, x, y, age - arrive, size);
}

function splashOfFoam(ctx, x, y, splash, size) {
    if (splash < 0 || splash > 0.5) return;
    ctx.fillStyle = '#FFFFFF';
    [[-1, -2.2], [1, -2.6], [-0.4, -3], [0.5, -1.8], [-1.5, -1.2], [1.6, -1.4]].forEach(([dx, dy], i) => {
        const px = x + Math.round(dx * splash * 28 * size);
        const py = y + Math.round((dy * splash * 22 + 90 * splash * splash) * size);
        const drop = (i % 3 === 0 ? 2 : 1) * size;
        ctx.fillRect(px, py, drop, drop);
    });
    if (splash < 0.12) { // the flash of the hit
        ctx.fillStyle = rgb([7, 7, 3]);
        ctx.fillRect(x, y - 7 * size, size, 5 * size);
        ctx.fillRect(x - 6 * size, y - 4 * size, 4 * size, size);
        ctx.fillRect(x + 3 * size, y - 4 * size, 4 * size, size);
    }
}

const ANGEL_WINGS_UP = [
    'WW.....hhhhhh.....WW',
    'WWW...h......h...WWW',
    'WWWW...hhhhhh...WWWW',
    '.WWWW..kkkkkk..WWWW.',
    '..WWWW.skssks.WWWW..',
    '...WWW.ssssss.WWW...',
    '....WWWwssssWWWW....',
    '.....WwwwwwwwW......',
    '......wwwwwwsMMm....',
    '......wwwwwwwBBm....',
    '.....wwwwwwwwBBm....',
    '.....wwwwwwww.......',
    '....wwwwwwwwww......'
];
const ANGEL_WINGS_DOWN = [
    '.......hhhhhh.......',
    '......h......h......',
    '.......hhhhhh.......',
    '.......kkkkkk.......',
    '.......skssks.......',
    '.......ssssss.......',
    '....WWWwssssWWWW....',
    '..WWWWwwwwwwwwWWWW..',
    '.WWWWWwwwwwwsMMmWWW.',
    'WWWW..wwwwwwwBBm.WWW',
    'WWW..wwwwwwwwBBm..WW',
    'WW...wwwwwwww......W',
    '....wwwwwwwwww......'
];

/** The guardian angel, with a mug of its own share. 20 x 13 times `size`; `flap` picks the wings, `rim` is for a light background. */
export function angel(ctx, x, y, flap, size = 1, rim = false) {
    const black = Object.fromEntries([...'WwhksMmB'].map((letter) => [letter, '#000000']));
    if (rim) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) sprite(ctx, flap ? ANGEL_WINGS_DOWN : ANGEL_WINGS_UP, x + dx, y + dy, black, { size });
    sprite(ctx, flap ? ANGEL_WINGS_DOWN : ANGEL_WINGS_UP, x, y, {
        W: rgb([6, 7, 7]), w: '#FFFFFF', h: rgb([7, 6, 1]), k: rgb([6, 4, 0]), s: rgb([7, 5, 3]),
        M: '#FFFFFF', m: '#000000', B: rgb([7, 5, 0])
    }, { size });
}

const LIVER = [
    '....KKKKKKKKKKKKKK..........',
    '..KKHHHHHHHHSSSSSSKKKK......',
    '.KHHHHSSSSSSSSSSSSSSSSKKKK..',
    'KHHSSSSSSSSSSSDSSSSSSSSSSSKK',
    'KHSSrSSSSSSSSSDSSSSSrSSSSSSK',
    'KHSSSSSSSSSSSSDSSSSSSSSSSKK.',
    'KSSSSSSSSSSSSSDSSSSSSSKKK...',
    'KSSSSSSSSSSSSSDSSSSKKK......',
    '.KSSSSSSSSSSSDDSKKK.........',
    '.KSSrSSSSSSSKKKK............',
    '..KSSSSSSSKK................',
    '...KKSSSKK..................',
    '.....KKK....................'
];

/** An iron liver with rivets, 28 x 13 times `size`. `shine` runs from 0 to 1 across it. */
export function ironLiver(ctx, x, y, { shine = -1, size = 1 } = {}) {
    sprite(ctx, LIVER, x, y, {
        K: rgb([1, 1, 2]), H: rgb([6, 6, 7]), S: rgb([4, 4, 5]), D: rgb([2, 2, 3]), r: '#FFFFFF'
    }, { size });
    if (shine < 0 || shine > 1) return;
    const column = Math.floor(shine * 30);
    ctx.fillStyle = '#FFFFFF';
    for (let j = 1; j < LIVER.length - 1; j++) {
        const i = column - Math.floor(j / 2);
        if (LIVER[j][i] === 'S' || LIVER[j][i] === 'H') ctx.fillRect(x + i * size, y + j * size, 2 * size, size);
    }
}

/** Sparks flying out of (x, y); `age` in seconds. */
export function sparks(ctx, x, y, age) {
    if (age < 0 || age > 0.35) return;
    const reach = 6 + age * 60;
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + 0.3;
        ctx.fillStyle = i % 2 === 0 ? rgb([7, 7, 3]) : '#FFFFFF';
        for (let step = 0; step < 3; step++) {
            ctx.fillRect(
                Math.round(x + Math.cos(angle) * (reach - step * 2)),
                Math.round(y + Math.sin(angle) * (reach - step * 2) * 0.7),
                1, 1
            );
        }
    }
}

/** A green cloud that drifts up and thins out; (x, y) is where it starts. */
export function stink(ctx, x, y, age) {
    const colors = [rgb([2, 5, 1]), rgb([4, 6, 2]), rgb([5, 5, 1])];
    for (let i = 0; i < 4; i++) {
        const t = (age * 0.7 + i / 4) % 1; // every puff starts again at the bottom
        const size = 7 - Math.round(t * 4);
        const px = x + Math.round(Math.sin(t * 7 + i * 2) * 5) + (i - 2) * 4;
        const py = y - Math.round(t * 34);
        ctx.fillStyle = colors[i % 3];
        ctx.fillRect(px, py + 1, size, size - 2);
        ctx.fillRect(px + 1, py, size - 2, size);
    }
}

// --- What comes out of a cabbage field ---------------------------------------------------------------

export const GREENS = [[1, 3, 0], [3, 5, 1], [5, 7, 2]];

/** Many round ones that become a single one: all the rims first, then the bodies, then the light on them. */
export function billow(ctx, puffs) {
    [[1, 0, GREENS[0]], [0, 0, GREENS[1]], [-3, -1, GREENS[2]]].forEach(([grows, up, colour]) => puffs.forEach(({ x, y, r }) => {
        const radius = r + grows;
        if (radius < 1) return;
        for (let dy = -radius; dy <= radius; dy++) {
            const half = Math.floor(Math.sqrt(radius * radius - dy * dy + 0.5));
            put(ctx, colour, x - half + up, y + dy + up, half * 2 + 1, 1);
        }
    }));
}

// --- For everybody who falls asleep over it ------------------------------------------------------

const put = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

const CAP = [[0, 15], [1, 14], [2, 12], [3, 11], [4, 9], [5, 7]];

/** (x, y): top left corner of the face it sits on; `flap` px that the tip is lower. */
export function nightcap(ctx, x, y, flap = 0) {
    CAP.forEach(([row, w], i) => {
        put(ctx, '#000000', x + i - 1, y - 2 - row * 2, w + 3, 2);
        put(ctx, i % 2 ? [7, 7, 7] : [6, 0, 1], x + i, y - 2 - row * 2, w + 1, 2);
    });
    put(ctx, '#000000', x - 2, y - 1, 19, 4);
    put(ctx, [7, 7, 7], x - 1, y, 17, 2);
    // the tip hangs over to the left
    [[4, -13], [0, -12], [-4, -10], [-7, -7]].forEach(([dx, dy], i) => {
        put(ctx, '#000000', x + dx - 1, y + dy - 1 + flap, 6, 6);
        put(ctx, i % 2 ? [7, 7, 7] : [6, 0, 1], x + dx, y + dy + flap, 4, 4);
    });
    put(ctx, '#000000', x - 11, y - 4 + flap, 7, 7);
    put(ctx, [7, 7, 7], x - 10, y - 3 + flap, 5, 5);
}

/** What comes and goes at a sleeper's nose; (x, y) is its middle, `size` its radius. */
export function snoreBubble(ctx, x, y, size) {
    for (let dy = -size; dy <= size; dy++) {
        const half = Math.floor(Math.sqrt(size * size - dy * dy + 0.5));
        put(ctx, [4, 6, 7], x - half, y + dy, half * 2 + 1, 1);
        if (Math.abs(dy) < size && half > 1) put(ctx, [6, 7, 7], x - half + 1, y + dy, half * 2 - 1, 1);
    }
    put(ctx, '#FFFFFF', x - Math.floor(size / 2), y - Math.floor(size / 2), 2, 1);
}

/** What is held stays held. (x, y) is the middle of the top edge; it snaps shut 0.18 s into `age`. */
export function padlock(ctx, x, y, age) {
    const click = age < 0.18 ? 3 : 0;
    put(ctx, '#000000', x - 4, y - 6 - click, 8, 7);
    put(ctx, [6, 6, 7], x - 3, y - 5 - click, 6, 6);
    put(ctx, '#000000', x - 1, y - 3 - click, 2, 4);
    put(ctx, '#000000', x - 6, y, 12, 10);
    put(ctx, [7, 5, 0], x - 5, y + 1, 10, 8);
    put(ctx, [7, 7, 3], x - 5, y + 1, 10, 1);
    put(ctx, '#000000', x - 1, y + 3, 2, 4);
    if (click === 0) sparks(ctx, x, y + 4, age - 0.18);
}
