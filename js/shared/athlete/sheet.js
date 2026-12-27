import { lightNow, lit } from '../../render/light.js';
import { composeSheet, SHEET_DATA } from './sideSheet.js';

// The side view sheets as canvases, built on first use and kept.

const cache = new Map();
const channel = (value) => Math.round((value / 7) * 255);

/** { image, data }: the sheet of this figure and its frames; `job`: other poses. In the light of the moment. */
export function athleteSheet(look, job = null) {
    const light = lightNow();
    const key = `${look.id} ${light}`;
    let sheet = cache.get(key);
    if (!sheet) {
        const { width, height, pixels, palette } = composeSheet(look, job?.poses, job?.draw);
        const image = document.createElement('canvas');
        image.width = width;
        image.height = height;
        const ctx = image.getContext('2d');
        const data = ctx.createImageData(width, height);
        const colours = palette.map((colour) => colour && lit(colour, light).map(channel));
        pixels.forEach((slot, i) => {
            if (!slot) return;
            data.data.set([...colours[slot], 255], i * 4);
        });
        ctx.putImageData(data, 0, 0);
        sheet = { image, data: job?.data ?? SHEET_DATA };
        cache.set(key, sheet);
    }
    return sheet;
}
