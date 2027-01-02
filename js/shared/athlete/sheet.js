import { lightNow, lit } from '../../render/light.js';
import { occasion, poured } from '../../render/occasion.js';
import { composeSheet, S, SHEET_DATA } from './sideSheet.js';

// The side view sheets as canvases, built on first use and kept.

const cache = new Map();
const composed = new Map(); // the figures themselves: another light is only another palette
const channel = (value) => Math.round((value / 7) * 255);

/** { image, data }: the sheet of this figure and its frames; `job`: other poses, with a `key` if the figure has several jobs. In the light of the moment. */
export function athleteSheet(look, job = null) {
    const light = lightNow();
    const key = `${look.id} ${job?.key ?? ''} ${light} ${occasion.kids}`;
    let sheet = cache.get(key);
    if (!sheet) {
        const drawing = `${look.id} ${job?.key ?? ''}`;
        if (!composed.has(drawing)) composed.set(drawing, composeSheet(look, job?.poses, job?.draw));
        const { width, height, pixels, palette } = composed.get(drawing);
        const image = document.createElement('canvas');
        image.width = width;
        image.height = height;
        const ctx = image.getContext('2d');
        const data = ctx.createImageData(width, height);
        const colours = palette.map((colour, slot) => colour && lit([S.DRINK, S.DRINK_DEEP].includes(slot) ? poured(colour) : colour, light).map(channel));
        for (let i = 0; i < pixels.length; i++) {
            if (!pixels[i]) continue;
            const [r, g, b] = colours[pixels[i]];
            data.data[i * 4] = r;
            data.data[i * 4 + 1] = g;
            data.data[i * 4 + 2] = b;
            data.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(data, 0, 0);
        sheet = { image, data: job?.data ?? SHEET_DATA };
        cache.set(key, sheet);
    }
    return sheet;
}
