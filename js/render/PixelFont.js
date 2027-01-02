import { LARGE, RISE, SMALL } from './glyphs.js';
import { spoken } from './occasion.js';

/**
 * Bitmap text: every glyph pixel is a whole game pixel, so text stays sharp at any size.
 *
 * drawText() takes the place of ctx.fillText(). Colour, alignment and size still come
 * from the context (fillStyle, textAlign, font), y is the baseline as before. With
 * maxWidth, text that is too wide is set smaller instead of being squeezed:
 *
 *     up to 7px    3x5 capitals
 *     8px - 11px   5x7
 *     12px - 17px  5x7, twice the size
 *     from 18px    5x7, three times the size
 */
const FACES = {
    small: { glyphs: SMALL, width: 3, height: 5, scale: 1 },
    large: { glyphs: LARGE, width: 5, height: 7, scale: 1 },
    double: { glyphs: LARGE, width: 5, height: 7, scale: 2 },
    triple: { glyphs: LARGE, width: 5, height: 7, scale: 3 }
};

const SMALLER = new Map([
    [FACES.triple, FACES.double],
    [FACES.double, FACES.large],
    [FACES.large, FACES.small]
]);

export function faceFor(size) {
    if (size <= 7) return FACES.small;
    if (size < 12) return FACES.large;
    return size < 18 ? FACES.double : FACES.triple;
}

/**
 * The small face is set in capitals. m, s, v and x stay small where they are a unit or a
 * sign next to a number (3.93s, 10m, v0.3, x5), not a letter inside a word.
 */
function cased(face, text) {
    const value = String(text);
    if (face.glyphs !== SMALL) return value;
    return value.replace(/\p{Ll}/gu, (char, at) => {
        const unit = 'msvx'.includes(char) && !/\p{L}/u.test(`${value[at - 1] ?? ''}${value[at + 1] ?? ''}`);
        return unit || char === 'ß' ? char : char.toUpperCase();
    });
}

const faceCache = new Map();
function faceOf(font) {
    let face = faceCache.get(font);
    if (!face) {
        face = faceFor(Number(/([\d.]+)px/.exec(font)?.[1] ?? 8));
        faceCache.set(font, face);
    }
    return face;
}

const runCache = new Map();
/** The lit pixels of one glyph as horizontal strips [x, y, length]; null if unknown. */
function strips(face, char) {
    const key = `${face.height}${char}`;
    if (runCache.has(key)) return runCache.get(key);

    let bitmap = face.glyphs[char];
    if (bitmap === undefined) {
        bitmap = face.glyphs[char.normalize('NFD')[0]]; // É -> E
    }
    if (bitmap === undefined) bitmap = face.glyphs['?'];

    const rows = bitmap.split(' ');
    const rises = [RISE[char] ?? 0].flat();
    const rise = face.glyphs[char] === undefined ? 0 : rises[face.glyphs === SMALL ? rises.length - 1 : 0];
    const list = [];
    rows.forEach((row, y) => {
        for (const match of row.matchAll(/#+/g)) list.push([match.index, y - rise, match[0].length]);
    });
    const glyph = { list, width: rows[0].length };
    runCache.set(key, glyph);
    return glyph;
}

function measure(face, text) {
    let width = 0;
    for (const char of cased(face, text)) width += strips(face, char).width + 1;
    return Math.max(0, width - 1) * face.scale;
}

/** Width in game pixels of `text` set in `font` (a canvas font string or a size in px). */
export function textWidth(text, font) {
    return measure(typeof font === 'number' ? faceFor(font) : faceOf(font), spoken(text));
}

/** Smaller face first, then shorten: keeps a long player name inside its box. */
function fit(face, text, maxWidth) {
    let fitted = face;
    while (measure(fitted, cased(fitted, text)) > maxWidth && SMALLER.has(fitted)) fitted = SMALLER.get(fitted);
    let value = cased(fitted, text);
    if (measure(fitted, value) <= maxWidth) return [fitted, value];
    while (value.length > 1 && measure(fitted, `${value}.`) > maxWidth) value = value.slice(0, -1);
    return [fitted, `${value.trimEnd()}.`];
}

export function drawText(ctx, text, x, y, maxWidth = Infinity) {
    const [face, value] = fit(faceOf(ctx.font), spoken(text), maxWidth);
    const { scale } = face;

    let left = x;
    if (ctx.textAlign === 'center') left -= measure(face, value) / 2;
    else if (ctx.textAlign === 'right' || ctx.textAlign === 'end') left -= measure(face, value);
    left = Math.round(left);
    const top = Math.round(y) - face.height * scale;

    for (const char of value) {
        const glyph = strips(face, char);
        for (const [gx, gy, length] of glyph.list) {
            ctx.fillRect(left + gx * scale, top + gy * scale, length * scale, scale);
        }
        left += (glyph.width + 1) * scale;
    }
}
