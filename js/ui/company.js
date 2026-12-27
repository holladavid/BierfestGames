/**
 * Who makes this: Albhörnchen, a squirrel (Eichhörnchen) from the hills of the Schwäbische Alb. Its picture is
 * here twice, for the beam of the title screen and larger for the start of the computer.
 */
import { rgb } from '../render/palette.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { stamp } from '../shared/tent/pixelMaps.js';

export const COMPANY = 'ALBHÖRNCHEN';
export const COPYRIGHT = `(C) 1988 ${COMPANY}`;

const LARGE = [
    '......kkkkk.................', '....kkTTTTTkk......k..k.....', '...kTTtttttTTk....krkkrk....', '..kTttttttttTk....krrrrk....',
    '..kTtttkkktttTk..krrrrrrk...', '.kTttk...kttttk..krrrwkrrk..', '.kTttk....kttttk.krrrkkrrrk.', '.kTttk....ktttTk.krrrrrrrwkk',
    '..kTtk....ktttTk..krrrrwwwk.', '..kkk....kttttTk..kkrrwwkk..', '........kttttTTk.krrrwwk....', '......kkttttttTkkrrrrwwkkk..',
    '.....ktttttttTTkrrrrrwrrcck.', '....kttttttttTkkrrrrrrrccck.', '...ktttttttttTkrrrrrkkkaAak.', '...kttttttttTkkrrrrrwwkaAak.',
    '...kttttttttTkrrrrrwwwkkak..', '...ktttttttTTkrrrrrwwwk.k...', '...ktttttttTkrrrrrrwwwk.....', '....kttttttTkrrrrrrrwwk.....',
    '....ktttttTTkrrrrrrrrwk.....', '.....kttttTkrrrkkrrrrkk.....', '......kkttTkrrrrkrrrrrkk....', '........kkkkrrrrrkrrrrrrk...',
    '..........kkkkkkkkkkkkkkk...'
];
const SMALL = [
    '..kkk.....k.k...', '.kTTTk...krkrk..', 'kTtttTk..krrrrk.', 'kTk.ktTk.krkrrrk', '.k..ktTk.krrrwkk', '...kttTkkrrrwk..', '..ktttTkrrrwkkk.',
    '.kttttTkrrrrrcck', '.ktttTkrrrwwkaak', '.ktttTkrrrwwkak.', '.kkttTkrrrwwkk..', '..kkttkrrkrrk...', '....kkrrrkrrrk..', '.....kkkkkkkkk..'
];
const COLOURS = {
    k: '#000000', t: rgb([5, 1, 0]), T: rgb([7, 3, 0]), r: rgb([6, 2, 0]), w: rgb([7, 6, 4]),
    a: rgb([6, 4, 1]), A: rgb([7, 6, 2]), c: rgb([3, 2, 0])
};
/** The head has to move without the tail: [rows of the head, the column where it begins]. */
const parted = (picture, rows, column) => ({
    head: picture.slice(0, rows).map((row) => row.slice(column)), column,
    rest: picture.map((row, y) => (y < rows ? row.slice(0, column) : row)),
    w: Math.max(...picture.map((row) => row.length)), h: picture.length
});
export const SQUIRREL = { large: parted(LARGE, 10, 17), small: parted(SMALL, 6, 9) };

/** `time` in s: it takes a few bites of its acorn, and thinks about them; without it, it sits still. */
export function drawSquirrel(ctx, x, y, { large = false, time = 0 } = {}) {
    const { head, rest, column } = SQUIRREL[large ? 'large' : 'small'];
    const bites = time % 3.2 < 1.2 && Math.floor(time * 10) % 2 ? 1 : 0;
    stamp(ctx, rest, x, y, COLOURS);
    stamp(ctx, head, x + column, y + bites, COLOURS);
}

const FONT = 'bold 8px monospace';
const PLAIN = COMPANY.replace('Ö', 'O');
export const companyWidth = () => textWidth(PLAIN, FONT);
/** The name in capitals of the same height; the dots of the Ö sit on top of it. (x, y): where the line begins. */
export function drawCompany(ctx, x, y, colour) {
    ctx.save();
    ctx.font = FONT;
    ctx.textAlign = 'left';
    ctx.fillStyle = colour;
    drawText(ctx, PLAIN, x, y);
    const dots = x + textWidth(COMPANY.slice(0, COMPANY.indexOf('Ö')), FONT) + 1;
    for (const dx of [1, 3]) ctx.fillRect(dots + dx, y - 9, 1, 1);
    ctx.restore();
}
