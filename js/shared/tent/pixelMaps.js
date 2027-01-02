import { rgb } from '../../render/palette.js';
import { litSet } from '../../render/light.js';
import { spoken } from '../../render/occasion.js';
import { painted } from '../../render/painted.js';
import { drawText, textWidth } from '../../render/PixelFont.js';

const outfits = new WeakMap(); // look -> its colours per dim, so that the same person keeps the same object

/** Common colours of the little people plus an outfit's own, darker by `dim` further away. */
export function coloursOf(look, dim = 0) {
    if (!outfits.has(look)) outfits.set(look, []);
    return (outfits.get(look)[dim] ??= dye(look, dim));
}

function dye(look, dim) {
    const shade = (c) => rgb(c.map((v) => Math.max(0, v - dim)));
    const colours = {
        k: '#000000',
        f: shade([6, 4, 2]), F: shade([5, 3, 1]), e: shade([1, 0, 0]), m: shade([4, 1, 1]),
        w: shade([7, 7, 6]), c: shade([6, 0, 1]), p: shade([7, 7, 7]),
        y: shade([7, 6, 1]), Y: shade([7, 4, 0]), g: shade([5, 5, 6]), d: shade([2, 1, 0])
    };
    for (const [key, value] of Object.entries(look)) {
        if (Array.isArray(value)) colours[key] = shade(value);
    }
    colours.s ??= colours.b; // a Dirndl has blouse sleeves
    return colours;
}

function paint(ctx, rows, x, y, colours, flip) {
    rows.forEach((row, j) => {
        const width = row.length;
        for (let i = 0; i < width;) {
            const key = row[flip ? width - 1 - i : i];
            let end = i + 1;
            while (end < width && row[flip ? width - 1 - end : end] === key) end++;
            if (key !== '.') {
                ctx.fillStyle = colours[key];
                ctx.fillRect(x + i, y + j, end - i, 1);
            }
            i = end;
        }
    });
}

const stamps = new WeakMap(); // rows -> colours -> [as drawn, mirrored]

/**
 * Draws a pixel map with its top left corner at (x, y); '.' is transparent. Maps and colours
 * that stay the same objects are painted once and copied from then on.
 */
export function stamp(ctx, rows, x, y, plain, flip = false) {
    const colours = litSet(plain); // in the light of the moment (render/light.js)
    if (typeof document === 'undefined') { // a test without a page
        paint(ctx, rows, x, y, colours, flip);
        return;
    }
    if (!stamps.has(rows)) stamps.set(rows, new WeakMap());
    const dyed = stamps.get(rows);
    if (!dyed.has(colours)) {
        const picture = (mirrored) => painted(Math.max(...rows.map((row) => row.length)), rows.length,
            (sheet) => paint(sheet, rows, 0, 0, colours, mirrored));
        dyed.set(colours, [picture(false), picture(true)]);
    }
    ctx.drawImage(dyed.get(colours)[flip ? 1 : 0](), x, y);
}

/** A speech bubble; (x, y) is its top left corner, `tail` where it points down, or null; so many `letters` are said. */
export function bubble(ctx, line, x, y, tail = null, letters = Infinity) {
    const text = spoken(line);
    ctx.save();
    ctx.font = '6px monospace';
    ctx.textAlign = 'left';
    const wide = textWidth(text, ctx.font) + 5;
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y, wide, 11);
    if (tail !== null) ctx.fillRect(tail - 1, y + 11, 3, 2);
    ctx.fillStyle = rgb([7, 7, 7]);
    ctx.fillRect(x + 1, y + 1, wide - 2, 9);
    if (tail !== null) ctx.fillRect(tail, y + 10, 1, 2);
    ctx.fillStyle = '#000000';
    drawText(ctx, letters < text.length ? text.slice(0, letters) : text, x + 3, y + 8);
    ctx.restore();
}
