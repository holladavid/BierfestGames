import { rgb } from '../render/palette.js';
import Picture from '../render/Picture.js';
import { CRESTS, FLAG, flagPicture, MINI, miniPicture } from './flagArt.js';
import { clothPhases, PHASES, RATE, SWING } from './flagCloth.js';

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

const cache = new Map(); // crest name or colours -> { phases, mini }, each painted once

function canvasesOf(sponsor) {
    const flag = sponsor?.flag;
    const key = CRESTS[flag?.logo_symbol] ? flag.logo_symbol : JSON.stringify(flag ?? null);
    if (!cache.has(key)) {
        const crest = CRESTS[flag?.logo_symbol] ?? plainCrest(flag);
        cache.set(key, {
            phases: clothPhases(flagPicture(crest)).map((picture) => picture.toCanvas()),
            mini: (crest.small ? crest.small() : miniPicture(crest)).toCanvas()
        });
    }
    return cache.get(key);
}

export function drawMiniFlag(ctx, sponsor, x, y) {
    ctx.drawImage(canvasesOf(sponsor).mini, x, y);
}

/** 48 x 24 times `scale`, waving, crest and all; (fx, fy) is the corner at the mast. */
export function drawWavingFlag(ctx, sponsor, fx, fy, time, scale = 1) {
    const { phases } = canvasesOf(sponsor);
    const phase = Math.floor(Math.max(0, time) * RATE) % PHASES;
    const height = FLAG.h * scale;
    ctx.drawImage(phases[phase], fx, fy - SWING * scale, FLAG.w * scale, height + 2 * SWING * scale);
    ctx.fillStyle = rgb([5, 5, 5]); // two rings hold it at the mast
    ctx.fillRect(fx - 1, fy + 3, 2, 2);
    ctx.fillRect(fx - 1, fy + height - 5, 2, 2);
}
