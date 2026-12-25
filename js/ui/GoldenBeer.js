/**
 * The mugs on the painted table of the medal ceremony. The painting shows them in dull brown;
 * here the beer becomes liquid gold: bright and clear, with bubbles, a gleam that runs along
 * the table, and rays behind it, as befits a treasure.
 */
import { rgb } from '../render/palette.js';
import { drawSparkle } from './medals.js';

// The beer in each painted mug: left, top, width, height on the 320 x 200 screen
const BEER = [
    { x: 207, y: 102, w: 8, h: 14 },
    { x: 219, y: 100, w: 10, h: 18 },
    { x: 238, y: 97, w: 9, h: 2 },
    { x: 239, y: 104, w: 9, h: 15 },
    { x: 253, y: 105, w: 5, h: 10 },
    { x: 262, y: 99, w: 10, h: 14 }
];
const MUGS = { x: 202, y: 89, w: 76, h: 30 }; // all of them together
const SPARKLES = [[211, 98], [224, 98], [243, 92], [256, 105], [268, 96], [221, 112], [265, 109]];
const CENTRE = { x: 240, y: 104 };
const GLOW = { w: 48, up: 34, down: 12 };

const triplet = ([r, g, b]) => [r, g, b].map((v) => Math.round((v / 7) * 255));
const GOLD = { glint: triplet([7, 7, 4]), bright: triplet([7, 6, 1]), deep: triplet([7, 5, 0]), amber: triplet([7, 3, 0]) };
const FOAM = triplet([7, 7, 7]);
const CREAM = triplet([7, 7, 5]);

/** The colour of the beer at (i, j) in a glass of w x h: lit from the left, amber at the rim. */
function goldAt(i, j, w, h) {
    const across = (i + ((i + j) % 2) * 0.6) / w; // the bands are dithered into each other
    if (j >= h - 2) return GOLD.deep;
    if (across >= 0.15 && across < 0.3 && j > 2) return GOLD.glint;
    if (across < 0.62) return GOLD.bright;
    return across < 0.92 ? GOLD.deep : GOLD.amber;
}

export default class GoldenBeer {
    constructor() {
        this.pixels = []; // of the beer: [x, y]
        this.columns = []; // per mug, for the bubbles: [x, top, bottom]
        this.glow = null; // the halo, painted anew ten times a second
        this.glowStep = -1;
    }

    /** Repaints the mugs in the pixels of the stage (rgba, `width` wide). */
    gild(rgba, width) {
        this.pixels = [];
        this.columns = [];
        const put = (at, colour) => colour.forEach((v, c) => { rgba[at + c] = v; });
        const beer = new Set();

        for (const { x, y, w, h } of BEER) {
            for (let i = 0; i < w; i++) {
                let top = null;
                let bottom = null;
                for (let j = 0; j < h; j++) {
                    const at = ((y + j) * width + x + i) * 4;
                    // brown is beer; grey is glass, light is foam, black is an outline
                    if (rgba[at + 3] === 0 || rgba[at] - rgba[at + 2] < 18) continue;
                    put(at, goldAt(i, j, w, h));
                    this.pixels.push([x + i, y + j]);
                    beer.add(at);
                    top ??= y + j;
                    bottom = y + j;
                }
                if (bottom - top > 6) this.columns.push([x + i, top, bottom]);
            }
        }

        // whiter foam and clearer glass
        for (let y = MUGS.y; y < MUGS.y + MUGS.h; y++) {
            for (let x = MUGS.x; x < MUGS.x + MUGS.w; x++) {
                const at = (y * width + x) * 4;
                if (rgba[at + 3] === 0 || beer.has(at)) continue;
                const r = rgba[at];
                if (Math.abs(r - rgba[at + 2]) > 20) continue;
                if (r > 205) put(at, FOAM);
                else if (r > 170) put(at, CREAM);
            }
        }
    }

    /** Behind the stage: a halo and slowly turning rays. pulse (0..1) follows the music. */
    drawGlow(ctx, time, pulse = 0) {
        const step = Math.floor(time * 10);
        if (!this.glow) {
            this.glow = document.createElement('canvas');
            this.glow.width = 2 * GLOW.w + 1;
            this.glow.height = GLOW.up + GLOW.down + 1;
        }
        if (step !== this.glowStep) {
            this.glowStep = step;
            this.paintGlow(this.glow.getContext('2d'), time, pulse);
        }
        ctx.drawImage(this.glow, CENTRE.x - GLOW.w, CENTRE.y - GLOW.up);
    }

    paintGlow(ctx, time, pulse) {
        ctx.clearRect(0, 0, 2 * GLOW.w + 1, GLOW.up + GLOW.down + 1);
        const [halo, rays] = [rgb([6, 4, 0]), rgb([5, 3, 0])];
        const reach = 31 + Math.round(pulse * 3);
        for (let y = -GLOW.up; y <= GLOW.down; y++) {
            for (let x = -GLOW.w; x <= GLOW.w; x++) {
                if ((x + y) & 1) continue; // checkerboard, as the ST would do it
                const far = Math.hypot(x * 0.72, y);
                if (far > reach) continue;
                const ray = Math.sin(Math.atan2(y, x * 0.72) * 9 + time * 0.5) > 0.25;
                if (!ray && far > 21) continue;
                ctx.fillStyle = far < 21 ? halo : rays;
                ctx.fillRect(GLOW.w + x, GLOW.up + y, 1, 1);
            }
        }
    }

    /** In front of the stage: bubbles, the gleam, sparkles. */
    draw(ctx, time) {
        ctx.fillStyle = rgb([7, 7, 6]);
        this.columns.forEach(([x, top, bottom], n) => {
            if (n % 2) return;
            const height = bottom - top;
            const rise = (time * (5 + (n % 5)) + n * 7.3) % (height * 1.6); // with a pause in between
            if (rise < height) ctx.fillRect(x, Math.round(bottom - rise), 1, 1);
        });

        const gleam = MUGS.x - 12 + ((time * 60) % 210); // once every three and a half seconds
        ctx.fillStyle = '#FFFFFF';
        if (gleam < MUGS.x + MUGS.w + 16) {
            for (const [x, y] of this.pixels) {
                const from = x + (y - MUGS.y) * 0.5 - gleam;
                if (from >= 0 && from < 3) ctx.fillRect(x, y, 1, 1);
            }
        }

        const turn = time * 1.7;
        const [x, y] = SPARKLES[(Math.floor(turn) * 3) % SPARKLES.length];
        if (turn % 1 < 0.5) drawSparkle(ctx, x, y, 3, (turn % 1) * 2);
    }
}
