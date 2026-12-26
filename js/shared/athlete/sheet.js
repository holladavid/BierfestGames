import { composeSheet, SHEET_DATA } from './sideSheet.js';

// The side view sheets as canvases, built on first use and kept.

const cache = new Map();
const channel = (value) => Math.round((value / 7) * 255);

/** { image, data } for AthleteAnimator: the sheet of this figure and its frames; `job`: other poses. */
export function athleteSheet(look, job = null) {
    let sheet = cache.get(look.id);
    if (!sheet) {
        const { width, height, pixels, palette } = composeSheet(look, job?.poses);
        const image = document.createElement('canvas');
        image.width = width;
        image.height = height;
        const ctx = image.getContext('2d');
        const data = ctx.createImageData(width, height);
        pixels.forEach((slot, i) => {
            if (!slot) return;
            data.data.set([...palette[slot].map(channel), 255], i * 4);
        });
        ctx.putImageData(data, 0, 0);
        sheet = { image, data: job?.data ?? SHEET_DATA };
        cache.set(look.id, sheet);
    }
    return sheet;
}
