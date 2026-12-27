import { rgb } from '../../render/palette.js';
import { STAGE, view } from '../../render/view.js';
import { bayShifts, HALL } from '../../shared/tent/bays.js';
import { swayOffset } from '../../shared/tent/sway.js';

// The painted tent of the opening ceremony in other light. It has fifteen colours, and light on
// an ST is a change of palette: every colour has a warm, a bright and a dark sister, and
// where one light ends and the next begins the two are dithered into each other.

/** The colours of the painting (as in the file), and their sisters in 9-bit. */
const COLOURS = [
    // painted            warm       bright     dark
    [[7, 3, 3], [0, 0, 0], [1, 0, 0], [0, 0, 0]],
    [[54, 18, 1], [2, 1, 0], [3, 1, 0], [1, 0, 0]],
    [[42, 16, 5], [2, 1, 0], [2, 1, 0], [1, 0, 0]],
    [[43, 42, 42], [2, 1, 1], [3, 2, 1], [1, 1, 1]],
    [[20, 25, 33], [1, 1, 1], [2, 1, 1], [0, 0, 1]],
    [[113, 54, 16], [5, 2, 0], [6, 3, 1], [2, 1, 0]],
    [[83, 39, 14], [3, 2, 0], [5, 2, 0], [2, 1, 0]],
    [[142, 117, 83], [6, 5, 3], [7, 6, 4], [3, 2, 2]],
    [[140, 65, 25], [6, 3, 1], [7, 4, 1], [3, 1, 0]],
    [[109, 98, 75], [5, 4, 3], [6, 5, 3], [2, 2, 2]],
    [[137, 68, 24], [6, 3, 0], [7, 4, 1], [3, 1, 0]],
    [[73, 132, 192], [3, 5, 6], [4, 6, 7], [1, 2, 3]],
    [[107, 76, 45], [5, 3, 1], [6, 4, 2], [2, 1, 1]],
    [[37, 55, 79], [2, 2, 2], [3, 3, 3], [1, 1, 2]],
    [[187, 206, 223], [7, 7, 6], [7, 7, 7], [3, 4, 4]]
];
const LIGHTS = { plain: 0, warm: 1, bright: 2, dark: 3 };
const LAMPS = [[36, 62], [88, 58]];     // under the wrought-iron rings
const STAGE_FLOOR = [222, 128];         // where the eye has to go
const KEG = [286, 104];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
/** 1 in the middle of a circle, 0 at its rim and outside. */
const glow = (x, y, [cx, cy], r) => Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 1.15) / r);

/** Lighter than the threshold of that pixel? So lights fade into each other in dots. */
const inGlow = (x, y, from, r, strength) => glow(x, y, from, r) * strength > dither(x, y);
/** The corners of the hall, further from the stage than from any lamp. */
const corner = (x, y) => Math.max(0, (64 - x) / 150) + Math.max(0, (54 - y) / 70) + Math.max(0, (y - 168) / 90);

/**
 * What light falls on (x, y) in each mood; `f` makes the lamps a little smaller, for a flicker. As in a theatre:
 * the stage is always the brightest place, the hall has what is left over.
 */
const MOODS = {
    // before it begins: two lamps over the hall, the stage in warm light, dusk in the corners
    calm: (x, y, f) => {
        if (inGlow(x, y, STAGE_FLOOR, 92, 1.7) || inGlow(x, y, KEG, 50, 1.4) || LAMPS.some((lamp) => inGlow(x, y, lamp, 38 - f, 1.4))) return 'warm';
        return corner(x, y) > dither(x, y) + 0.12 ? 'dark' : 'plain';
    },
    // the drum rolls: night, but for the keg
    hush: (x, y, f) => (LAMPS.some((lamp) => inGlow(x, y, lamp, 26 - f, 1.1)) || inGlow(x, y, KEG, 46 + f, 1.5) ? 'plain' : 'dark'),
    // everything they have, and that is a lot
    party: (x, y, f) => {
        if (LAMPS.some((lamp) => glow(x, y, lamp, 50 - f) * 1.6 > dither(x, y) + 0.1) || inGlow(x, y, STAGE_FLOOR, 74, 1.5)) return 'bright';
        return inGlow(x, y, [56, 96], 150, 2.4) || inGlow(x, y, STAGE_FLOOR, 150, 2) ? 'warm' : 'plain';
    },
    warm: () => 'warm',
    bright: () => 'bright',
    dark: () => 'dark',
    plain: () => 'plain'
};
const FLICKER = 3;

/** Rows of the painted crowd that lean against each other: [top, height, amplitude, phase]. */
const ROWS = [[76, 9, 1, 0], [85, 8, 1, Math.PI], [93, 9, 1, 0], [102, 11, 1, Math.PI]];

export default class Painting {
    constructor() {
        this.source = null;
        this.sheets = {};
    }

    /** All lights at once, so that nothing has to be painted when they go on. */
    prepare(image) {
        if (!image || image === this.source || typeof document === 'undefined') return;
        this.source = image;
        const { width, height } = STAGE;
        const canvas = () => Object.assign(document.createElement('canvas'), { width, height });
        const first = canvas();
        const ctx = first.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);
        const known = new Map(COLOURS.map(([[r, g, b]], i) => [(r << 16) | (g << 8) | b, i]));
        const index = new Uint8Array(width * height);
        for (let i = 0; i < index.length; i++) index[i] = known.get((data[i * 4] << 16) | (data[i * 4 + 1] << 8) | data[i * 4 + 2]) ?? 0;
        const tones = COLOURS.map(([painted, ...sisters]) => [painted, ...sisters.map((c) => c.map((v) => Math.round((v / 7) * 255)))]);

        for (const [mood, light] of Object.entries(MOODS)) {
            this.sheets[mood] = [0, FLICKER].map((f) => {
                if (f && light.length < 3) return null;
                const sheet = canvas();
                const target = sheet.getContext('2d');
                const picture = target.createImageData(width, height);
                for (let y = 0, i = 0; y < height; y++) {
                    for (let x = 0; x < width; x++, i++) {
                        picture.data.set(tones[index[i]][LIGHTS[light(x, y, f)]], i * 4);
                        picture.data[i * 4 + 3] = 255;
                    }
                }
                target.putImageData(picture, 0, 0);
                return sheet;
            });
        }
    }

    sheet(mood, flicker = false) {
        const sheets = this.sheets[mood];
        return sheets?.[flicker ? 1 : 0] ?? sheets?.[0] ?? null;
    }

    /**
     * mood 'calm' | 'hush' | 'party'; beat: the waltz, once the painted guests sway to it as well.
     * Returns false if there is no picture.
     */
    draw(ctx, { mood, time, beat = null }) {
        const flicker = Math.sin(time * 5) + Math.sin(time * 7.3) > 1.2;
        const sheet = this.sheet(mood, flicker);
        if (!sheet) return false;
        ctx.drawImage(sheet, 0, 0);
        if (beat === null) return true;
        for (const [top, h, amplitude, phase] of ROWS) {
            const dx = swayOffset(beat, amplitude, phase);
            if (dx) ctx.drawImage(sheet, 0, top, HALL, h, dx, top, HALL, h);
        }
        return true;
    }

    /** Rows of the painting in another light: rows is [[x, y, width], ...]. */
    relight(ctx, light, rows) {
        const sheet = this.sheet(light);
        if (!sheet) return;
        for (const [left, y, wide, high = 1] of rows) {
            const x = Math.max(0, left);
            const w = Math.min(STAGE.width, left + wide) - x;
            if (w > 0) ctx.drawImage(sheet, x, y, w, high, x, y, w, high);
        }
    }

    /**
     * A spotlight from under the roof onto the floor at (x, y), `wide` there: the painting in warm light between two slanted
     * edges, and a pool of bright light round the feet.
     */
    spot(ctx, topX, x, y, wide, { core = true } = {}) {
        const rows = [];
        for (let row = 23; row < y - 2; row += 2) {
            const p = (row - 23) / (y - 25);
            const half = 4 + (wide / 2 - 4) * p;
            const middle = topX + (x - topX) * p;
            rows.push([Math.round(middle - half), row, Math.round(half * 2), 2]);
        }
        this.relight(ctx, 'warm', rows);
        this.relight(ctx, core ? 'bright' : 'warm', oval(x, y, wide / 2, 5));
        if (core) this.relight(ctx, 'warm', rim(x, y, wide / 2 + 3, 7, wide / 2, 5));
    }

    /** Where light does not get to: under somebody's feet, a little to the side that is away from the lamp. */
    shadow(ctx, x, y, wide = 22, away = 0) {
        this.relight(ctx, 'dark', oval(x + away, y, wide / 2, 2));
    }
}

/** The rows of an oval in whole pixels: [x, y, width]. */
export const oval = (cx, cy, rx, ry) => Array.from({ length: ry * 2 + 1 }, (_, i) => {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((i - ry) / (ry + 0.4)) ** 2)));
    return [Math.round(cx) - half, Math.round(cy) - ry + i, half * 2];
});
/** Draws only what is inside an oval, as if a lamp were pointed at it. */
export function inOval(ctx, cx, cy, rx, ry, draw) {
    ctx.save();
    ctx.beginPath();
    for (const [x, y, wide] of oval(cx, cy, rx, ry)) ctx.rect(x, y, wide, 1);
    ctx.clip();
    draw();
    ctx.restore();
}
/** What is in the larger oval and not in the smaller one, every other pixel of it. */
const rim = (cx, cy, rx, ry, ix, iy) => oval(cx, cy, rx, ry).flatMap(([x, y, w]) => {
    const inner = oval(cx, cy, ix, iy).find(([, row]) => row === y);
    const dots = [];
    for (let px = x; px < x + w; px++) if ((px + y) % 2 && !(inner && px >= inner[0] && px < inner[0] + inner[2])) dots.push([px, y, 1]);
    return dots;
});

/** Smoke of grilled chicken under the roof: loose dots that drift, in the hall and in its bays. */
export function drawSmoke(ctx, time, party) {
    const colour = rgb(party ? [6, 5, 3] : [4, 4, 3]);
    const step = Math.floor(time * 6) / 6;
    ctx.fillStyle = colour;
    for (const shift of [0, ...bayShifts()]) {
        for (let i = 0; i < 5; i++) {
            const x0 = Math.floor((i * 31 + step * (3 + (i % 3))) % 120) - 24;
            const y0 = 61 + ((i * 7) % 13);
            for (let y = 0; y < 5; y++) {
                const from = [6, 2, 0, 3, 9][y];
                for (let x = from; x < 34 - from; x++) {
                    const [px, py] = [x0 + x, y0 + y];
                    if (px < 0 || px >= HALL || (px + py * 2) % 5) continue;
                    if (px + shift >= view.left && px + shift < view.right) ctx.fillRect(px + shift, py, 1, 1);
                }
            }
        }
    }
}
