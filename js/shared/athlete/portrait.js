import { rgb } from '../../render/palette.js';

// A 9 x 9 head for lists and tables: hat or hair on top, the face, then the
// clothing colour. Small as it is, it shows the two things that tell figures apart.

export const PORTRAIT_SIZE = 9;

/** What is left of the trademarks (quirks.js) at this size. */
const EXTRAS = {
    vroni: (put) => { put(rgb([7, 6, 1]), 0, 2); put(rgb([7, 6, 1]), 1, 3); },
    xaver: (put) => { put(rgb([7, 3, 0]), 0, 4); put(rgb([7, 3, 0]), 8, 4); put(rgb([7, 3, 0]), 1, 5, 7); },
    resi: (put) => { put(rgb([6, 6, 7]), 1, 0); put(rgb([5, 3, 1]), 7, 0); put(rgb([7, 6, 1]), 1, 6); put(rgb([7, 6, 1]), 7, 6); },
    flori: (put) => { put(rgb([6, 0, 1]), 0, 3, 2, 2); put(rgb([1, 5, 1]), 0, 5); },
    zenzi: (put) => { put(rgb([7, 5, 0]), 3, 0, 3); put(rgb([4, 2, 0]), 4, 0); },
    gretl: (put) => { put(rgb([7, 1, 2]), 2, 5); put(rgb([7, 1, 2]), 6, 5); },
    wastl: (put) => put(rgb([4, 1, 0]), 4, 7),
    korbi: (put) => { put(rgb([1, 1, 1]), 2, 7, 5); [2, 4, 6].forEach((dx) => put('#FFFFFF', dx, 7)); },
    mitzi: (put) => { put('#FFFFFF', 2, 0, 5); put('#FFFFFF', 1, 1, 7); put(rgb([7, 4, 0]), 2, 2, 5); put('#000000', 4, 2); },
    girgl: (put) => { put(rgb([2, 1, 1]), 2, 5, 2); put(rgb([1, 6, 1]), 5, 0); put(rgb([6, 0, 1]), 3, 7, 3); },
    liesl: (put) => put('#FFFFFF', 6, 0, 1, 2),
    alois: (put) => put('#FFFFFF', 3, 7, 3, 2),
    toni: (put) => put('#FFFFFF', 1, 5)
};

/** Draw the portrait of `look` with its top left corner at (x, y). */
export function drawPortrait(ctx, look, x, y) {
    const hair = rgb(look.hair[0]);
    const skin = rgb(look.skin.base);
    const top = rgb(look.top[0]);
    const hat = look.hatColor ? rgb(look.hatColor[0]) : null;
    const accent = rgb(look.accent);
    const put = (color, dx, dy, w = 1, h = 1) => {
        ctx.fillStyle = color;
        ctx.fillRect(x + dx, y + dy, w, h);
    };

    // face and clothing
    put(skin, 2, 2, 5, 5);
    put(top, 1, 7, 7, 2);
    put(top, 0, 8, 9, 1);

    // hair
    const sides = (from, height, inset = 1) => {
        put(hair, inset, from, 1, height);
        put(hair, 8 - inset, from, 1, height);
    };
    switch (look.style) {
    case 'short':
        put(hair, 2, 1, 5, 2); sides(2, 3);
        break;
    case 'bald':
        put(skin, 2, 1, 5, 1); put('#FFFFFF', 3, 1); sides(4, 2);
        break;
    case 'curls':
        put(hair, 1, 1, 7, 2); [2, 4, 6].forEach((dx) => put(hair, dx, 0)); sides(3, 2);
        break;
    case 'mohawk':
        put(hair, 4, 0, 1, 1); put(hair, 3, 0, 3, 3); put(hair, 2, 1, 5, 1);
        break;
    case 'long':
        put(hair, 2, 1, 5, 2); sides(2, 6);
        break;
    case 'loose':
        put(hair, 2, 1, 5, 2); sides(2, 7); sides(4, 5, 0);
        break;
    case 'braids':
        put(hair, 2, 1, 5, 2); sides(2, 3); sides(4, 4, 0); put(accent, 0, 8); put(accent, 8, 8);
        break;
    case 'bun':
        put(hair, 3, 0, 3, 2); put(hair, 2, 2, 5, 1); sides(2, 3);
        break;
    case 'palm':
        put(hair, 0, 0, 9, 1); put(hair, 0, 1); put(hair, 8, 1); put(hair, 4, 1); put(accent, 2, 2, 5, 1); sides(2, 3);
        break;
    case 'bob':
        put(hair, 2, 0, 5, 1); put(hair, 1, 1, 7, 2); sides(2, 5); sides(3, 4, 0);
        break;
    case 'afro':
        put(hair, 2, 0, 5, 1); put(hair, 0, 1, 9, 2); sides(3, 3, 0); sides(3, 2);
        break;
    case 'curlers':
        put(hair, 1, 2, 7, 1); put(accent, 1, 0, 2, 2); put(accent, 4, 0, 1, 2); put(accent, 6, 0, 2, 2); sides(3, 3); put(accent, 0, 3, 1, 2); put(accent, 8, 3, 1, 2);
        break;
    default: // tucked under a scarf
        sides(3, 3);
    }

    // eyes
    put('#000000', 3, 4);
    put('#000000', 5, 4);
    if (look.eyes === 'shut') {
        put('#000000', 2, 4, 2); put('#000000', 5, 4, 2);
    } else if (look.eyes === 'wink') {
        put('#000000', 2, 4, 2);
    }
    if (look.glasses === 'shades') {
        put('#000000', 1, 3, 7); put('#000000', 2, 4, 2); put('#000000', 5, 4, 2);
    } else if (look.glasses) {
        const frame = look.glasses === 'heart' ? rgb([7, 0, 3]) : rgb([3, 3, 4]);
        put(frame, 2, 4); put(frame, 4, 4); put(frame, 6, 4);
    }
    if (look.body === 'dirndl') put(rgb([6, 0, 1]), 4, 6);
    if (look.beard === 'full') put(hair, 2, 5, 5, 3);
    else if (look.beard === 'moustache') put(hair, 2, 5, 5, 1);
    if (look.beard) put('#000000', 4, 6);

    // headwear
    switch (look.hat) {
    case 'alpine':
        put(hat, 2, 0, 5, 2); put(rgb(look.hatColor[1]), 0, 2, 9, 1); put('#FFFFFF', 1, 0);
        break;
    case 'cabbage':
        put(hat, 2, 0, 5, 1); put(hat, 1, 1, 7, 1); put(hat, 0, 2, 9, 1);
        put(rgb([6, 7, 4]), 4, 0, 1, 2); put(rgb(look.hatColor[1]), 2, 2); put(rgb(look.hatColor[1]), 6, 2);
        break;
    case 'tall':
        put(hat, 2, 0, 5, 1); put(accent, 2, 1, 5, 1); put(hat, 0, 2, 9, 1);
        break;
    case 'headband':
        put(accent, 1, 2, 7, 1);
        break;
    case 'wreath':
        ['#FFFFFF', rgb([0, 4, 1]), accent, rgb([0, 4, 1]), '#FFFFFF', rgb([0, 4, 1]), accent]
            .forEach((color, i) => put(color, 1 + i, 1));
        break;
    case 'scarf':
        put(hat, 2, 0, 5, 1); put(hat, 1, 1, 7, 2); sides(3, 4); put(hat, 1, 3, 1, 4); put(hat, 7, 3, 1, 4);
        put(accent, 3, 1); put(accent, 6, 0);
        break;
    default:
        break;
    }
    EXTRAS[look.id]?.(put);
}
