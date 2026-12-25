import { rgb } from '../render/palette.js';
import Picture from '../render/Picture.js';
import { CRESTS, FLAG, flagPicture, MINI, miniPicture } from './flagArt.js';

// The sponsors' parody flags: small for tables and menus, waving for lobby, jukebox and ceremony.

/** "#740" in the data file means [7, 4, 0]. */
const colourOf = (hex, fallback) => (/^#[0-7]{3}$/.test(hex ?? '') ? [...hex.slice(1)].map(Number) : fallback);

/** For a sponsor whose crest nobody has drawn yet: a field with a square on it. */
function plainCrest(flag = {}) {
    const [field, mark, border] = [
        colourOf(flag.primary_color, [2, 2, 2]), colourOf(flag.secondary_color, [7, 6, 1]), colourOf(flag.border_color, [7, 7, 7])
    ];
    const square = (w, h) => new Picture(w, h, field).rect((w >> 1) - (h >> 2), h >> 2, h >> 1, h >> 1, mark);
    return { border, big: () => square(FLAG.w, FLAG.h), small: () => square(MINI.w, MINI.h) };
}

const cache = new Map(); // crest name or colours -> { big, mini }, each painted once

function canvasesOf(sponsor) {
    const flag = sponsor?.flag;
    const key = CRESTS[flag?.logo_symbol] ? flag.logo_symbol : JSON.stringify(flag ?? null);
    if (!cache.has(key)) {
        const crest = CRESTS[flag?.logo_symbol] ?? plainCrest(flag);
        cache.set(key, {
            big: flagPicture(crest).toCanvas(),
            mini: (crest.small ? crest.small() : miniPicture(crest)).toCanvas()
        });
    }
    return cache.get(key);
}

export function drawMiniFlag(ctx, sponsor, x, y) {
    ctx.drawImage(canvasesOf(sponsor).mini, x, y);
}

/** Where a column of the cloth is, and how much light it gets: the waves run away from the mast. */
export function ripple(column, time, scale = 1) {
    const phase = time * 4.6 - column * 0.17;
    const reach = (0.1 + (column / FLAG.w) * 1.7) * scale;
    return { dy: Math.round(Math.sin(phase) * reach), light: Math.round(Math.cos(phase) * 2 * Math.min(1, column / 12)) };
}

const LIGHT = { '-2': 'rgba(0, 0, 0, 0.30)', '-1': 'rgba(0, 0, 0, 0.14)', 1: 'rgba(255, 255, 255, 0.10)', 2: 'rgba(255, 255, 255, 0.22)' };

/** 48 x 24 times `scale`, waving, crest and all; (fx, fy) is the corner at the mast. */
export function drawWavingFlag(ctx, sponsor, fx, fy, time, scale = 1) {
    const { big } = canvasesOf(sponsor);
    const height = FLAG.h * scale;
    for (let sx = 0; sx < FLAG.w * scale; sx++) { // a big flag ripples in finer steps
        const { dy, light } = ripple(sx / scale, time, scale);
        ctx.drawImage(big, Math.floor(sx / scale), 0, 1, FLAG.h, fx + sx, fy + dy, 1, height);
        if (!light) continue;
        ctx.fillStyle = LIGHT[light];
        ctx.fillRect(fx + sx, fy + dy, 1, height);
    }
    ctx.fillStyle = rgb([5, 5, 5]); // two rings hold it at the mast
    ctx.fillRect(fx - 1, fy + 3, 2, 2);
    ctx.fillRect(fx - 1, fy + height - 5, 2, 2);
}
