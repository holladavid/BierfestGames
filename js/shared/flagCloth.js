/**
 * The waving cloth, the way a game of 1988 had it: a few phases drawn beforehand and shown one
 * after the other. The cloth hangs in strips of whole pixels, the shade of a fold is a darker
 * colour of the palette with a hard edge, and a flag never needs more than sixteen colours.
 */
import Picture from '../render/Picture.js';
import { FLAG } from './flagArt.js';

export const PHASES = 8;     // then it begins again; a fold is as long as eight strips
export const RATE = 8;       // phases per second
export const STRIP = 4;      // columns that move together
export const SWING = 2;      // so many rows up and down at the free end
const COLOURS = 16;

/** Strip `n` from the mast in one of the phases: how far it hangs down, and is it in the shade? */
export function fold(n, phase) {
    if (n === 0) return { dy: 0, dark: false };
    const place = (((n - phase) % PHASES) + PHASES) % PHASES; // within the fold; it runs away from the mast
    const dy = Math.round(Math.sin((place * 2 * Math.PI) / PHASES) * Math.min(SWING, n * 0.6)) || 0;
    return { dy, dark: place === 4 || place === 5 };
}

const key = (colour) => colour.join('');
const distance = (a, b) => a.reduce((sum, c, k) => sum + (c - b[k]) ** 2, 0);

/**
 * A darker partner for every colour of the flag. When the sixteen are used up, the rarest colours
 * take the best one there is, and if none of them is better they stay as they are.
 */
export function shades(picture) {
    const count = new Map();
    for (const colour of picture.pixels) count.set(key(colour), { colour, n: (count.get(key(colour))?.n ?? 0) + 1 });
    const palette = new Map([...count].map(([name, { colour }]) => [name, colour]));
    const partner = new Map();
    for (const { colour } of [...count.values()].sort((a, b) => b.n - a.n)) {
        const dark = colour.map((c) => Math.floor(c * 0.78));
        if (!palette.has(key(dark)) && palette.size < COLOURS) palette.set(key(dark), dark);
        const best = [colour, ...palette.values()].sort((a, b) => distance(a, dark) - distance(b, dark))[0];
        partner.set(key(colour), best);
    }
    return partner;
}

/** All phases of a flag, each SWING rows higher and lower than the cloth itself. */
export function clothPhases(flag) {
    const partner = shades(flag);
    return Array.from({ length: PHASES }, (_, phase) => {
        const picture = new Picture(FLAG.w, FLAG.h + 2 * SWING);
        for (let x = 0; x < FLAG.w; x++) {
            const { dy, dark } = fold(Math.floor(x / STRIP), phase);
            for (let y = 0; y < FLAG.h; y++) {
                const colour = flag.get(x, y);
                picture.set(x, y + dy + SWING, dark ? partner.get(key(colour)) : colour);
            }
        }
        return picture;
    });
}
