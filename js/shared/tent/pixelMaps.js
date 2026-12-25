import { rgb } from '../../render/palette.js';

/** Common colours of the little people plus an outfit's own, darker by `dim` further away. */
export function coloursOf(look, dim = 0) {
    const shade = (c) => rgb(c.map((v) => Math.max(0, v - dim)));
    const colours = {
        k: '#000000',
        f: shade([6, 4, 2]), F: shade([5, 3, 1]), e: shade([1, 0, 0]), m: shade([4, 1, 1]),
        w: shade([7, 7, 6]), c: shade([6, 0, 1]), p: shade([7, 7, 7]),
        y: shade([7, 6, 1]), Y: shade([7, 4, 0]), g: shade([5, 5, 6])
    };
    for (const [key, value] of Object.entries(look)) {
        if (Array.isArray(value)) colours[key] = shade(value);
    }
    colours.s ??= colours.b; // a Dirndl has blouse sleeves
    return colours;
}

/** Draws a pixel map with its top left corner at (x, y); '.' is transparent. */
export function stamp(ctx, rows, x, y, colours, flip = false) {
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
