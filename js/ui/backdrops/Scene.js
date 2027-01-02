import { spoken } from '../../render/occasion.js';
import Picture from '../../render/Picture.js';
import { SMALL, LARGE } from '../../render/glyphs.js';

/** The box in the figure picker. The figure stands in the middle of it, feet at GROUND. */
export const SIZE = { w: 84, h: 118 };
export const GROUND = 110;
export const PHASES = 4; // of every animation; then it begins again

/** What the drawings are made of, one letter each. */
export const P = {
    k: [0, 0, 0], K: [1, 1, 1], E: [2, 2, 2], e: [3, 3, 3], a: [4, 4, 4], A: [5, 5, 5], v: [6, 6, 6], w: [7, 7, 7],
    r: [6, 0, 0], R: [4, 0, 0], p: [7, 3, 4], P: [5, 1, 3], o: [7, 4, 0], O: [5, 2, 0], y: [7, 6, 1], Y: [6, 5, 0], c: [7, 7, 5], C: [6, 5, 3],
    f: [7, 5, 3], F: [5, 3, 2], t: [4, 2, 1], T: [3, 1, 0], D: [2, 1, 0],
    g: [2, 5, 1], G: [1, 3, 0], l: [4, 6, 2], b: [1, 3, 6], B: [0, 1, 3], s: [3, 5, 7], S: [2, 4, 6], i: [5, 6, 7], u: [3, 1, 4], U: [2, 0, 3]
};

/** A Picture with what a stage painter needs on top. Every method returns the scene. */
export default class Scene extends Picture {
    constructor(colour) {
        super(SIZE.w, SIZE.h, colour);
    }

    /** Every other pixel, the only way to mix two colours. `sparse`: one in eight, for a grain. */
    dither(x, y, w, h, colour, sparse = false) {
        for (let py = y; py < y + h; py++) {
            for (let px = x; px < x + w; px++) {
                if (sparse ? py % 2 === 0 && (px + py) % 4 === 0 : (px + py) % 2 === 0) this.set(px, py, colour);
            }
        }
        return this;
    }

    /** Bands of colour from top to bottom, each dithered into the next. `stops`: [y, colour]. */
    sky(stops) {
        stops.forEach(([y, colour], i) => {
            const end = stops[i + 1]?.[0] ?? SIZE.h;
            this.rect(0, y, SIZE.w, end - y, colour);
            if (stops[i + 1]) this.dither(0, end - 3, SIZE.w, 3, stops[i + 1][1]);
        });
        return this;
    }

    /** A box with a rim one pixel wide. */
    frame(x, y, w, h, fill, rim = P.k) {
        return this.rect(x, y, w, h, rim).rect(x + 1, y + 1, w - 2, h - 2, fill);
    }

    /** A mountain, or a roof: from the tip down to `base`, `slope` pixels wider to each side per row. */
    peak(x, y, base, slope, colour, shade = null) {
        for (let row = y; row <= base; row++) {
            const half = Math.round((row - y) * slope);
            this.rect(x - half, row, half * 2 + 1, 1, colour);
            if (shade) this.rect(x + 1, row, half, 1, shade);
        }
        return this;
    }

    #letters(glyphs, text, x, y, colour) {
        let left = x;
        for (const char of spoken(text)) {
            const rows = glyphs[char].split(' ');
            rows.forEach((row, dy) => [...row].forEach((dot, dx) => { if (dot === '#') this.set(left + dx, y + dy, colour); }));
            left += rows[0].length + 1;
        }
        return this;
    }

    /** Lettering 3 x 5; (x, y) is its top left corner. */
    small(text, x, y, colour) {
        return this.#letters(SMALL, text, x, y, colour);
    }

    /** Lettering 5 x 7. */
    large(text, x, y, colour) {
        return this.#letters(LARGE, text, x, y, colour);
    }

    /** A board with one or more lines of small lettering. */
    sign(lines, x, y, w, paper, ink, rim = P.k) {
        this.frame(x, y, w, lines.length * 6 + 3, paper, rim);
        lines.forEach((line, i) => this.small(line, x + Math.ceil((w - widthOf(line)) / 2), y + 2 + i * 6, ink));
        return this;
    }

    heart(x, y, colour) {
        return this.stamp(['x.x', 'xxx', '.x.'], x, y, { x: colour });
    }
}

const widthOf = (text) => [...spoken(text)].reduce((sum, char) => sum + SMALL[char].split(' ')[0].length + 1, -1);
