import { rgb } from '../../render/palette.js';

// The front view: a figure standing on the ground, about 80 px tall, as the
// disciplines and the lobby show it.
//
// All coordinates were laid out for feet at y = 172 and the middle at x = 158;
// drawFrontFigure() moves that picture wherever it is wanted.

const CX = 158;
const FEET = 172;

const BLACK = '#000000';
const WHITE = rgb([7, 7, 7]);

const shift = (color, by) => color.map((v) => Math.max(0, Math.min(7, v + by)));
const isPale = ([r, g, b]) => r + g + b >= 15;

function rect(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

/** A filled rectangle with a black rim. */
function box(ctx, color, x, y, w, h) {
    rect(ctx, BLACK, x - 1, y - 1, w + 2, h + 2);
    rect(ctx, color, x, y, w, h);
}

/** A filled circle with a black rim. */
function ball(ctx, color, cx, cy, r) {
    for (let dy = -r - 1; dy <= r + 1; dy++) {
        const rim = Math.floor(Math.sqrt(Math.max(0, (r + 1.4) ** 2 - dy * dy)));
        rect(ctx, BLACK, cx - rim, cy + dy, rim * 2 + 1, 1);
    }
    for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt((r + 0.4) ** 2 - dy * dy));
        rect(ctx, color, cx - half, cy + dy, half * 2 + 1, 1);
    }
}

// --- Legs and clothes --------------------------------------------------------

function drawTrachtenLegs(ctx, look) {
    // Leather boots
    rect(ctx, BLACK, CX - 12, 166, 9, 6);
    rect(ctx, BLACK, CX - 13, 168, 2, 4);
    rect(ctx, BLACK, CX + 4, 166, 10, 6);
    rect(ctx, BLACK, CX + 13, 168, 2, 4);
    rect(ctx, rgb([4, 2, 0]), CX - 10, 167, 5, 2);
    rect(ctx, rgb([4, 2, 0]), CX + 6, 167, 5, 2);

    // Loferl socks & bare knees
    [CX - 9, CX + 5].forEach((x) => {
        rect(ctx, BLACK, x - 1, 149, 7, 17);
        rect(ctx, rgb(look.skin.base), x, 149, 5, 5);
        rect(ctx, rgb(look.skin.shade), x + 4, 149, 1, 5);
        rect(ctx, rgb(look.socks), x, 154, 5, 12);
        [156, 159, 162].forEach((y) => rect(ctx, rgb(shift(look.socks, -1)), x, y, 5, 1));
        rect(ctx, rgb(shift(look.socks, 1)), x + 1, 154, 1, 12);
    });
}

function drawLederhosen(ctx, look, waist) {
    const [main, dark] = look.legwear.map(rgb);
    rect(ctx, BLACK, CX - 12 - waist, 138, 25 + waist * 2, 13);
    rect(ctx, main, CX - 11 - waist, 139, 23 + waist * 2, 11);
    rect(ctx, dark, CX - 11 - waist, 139, 3, 11);
    rect(ctx, dark, CX - 11 - waist, 139, 23 + waist * 2, 2);
    rect(ctx, dark, CX - 6, 142, 12, 1);
    rect(ctx, dark, CX - 1, 147, 3, 4);
    rect(ctx, rgb([7, 6, 1]), CX - 1, 139, 3, 2);
    rect(ctx, rgb([7, 6, 1]), CX - 5, 141, 1, 1);
    rect(ctx, rgb([7, 6, 1]), CX + 5, 141, 1, 1);
}

/** Shirt or jacket, curving rounder around the bottom as the belly fills. */
function drawShirt(ctx, look, ty, belly, waist) {
    const [main, dark] = look.top.map(rgb);
    for (let dy = 0; dy < 14; dy++) {
        const curve = dy < 4 ? 0 : Math.round(Math.sin(((dy - 3) / 11) * Math.PI * 0.72) * belly);
        const half = 11 + curve;
        const x = CX - half;
        const w = half * 2 + 1;

        rect(ctx, BLACK, x - 1, ty + dy, w + 2, 1);
        if (look.shirt === 'check') {
            for (let dx = 0; dx < w; dx++) {
                const even = (Math.floor((dx - curve) / 2) + Math.floor(dy / 2)) % 2 === 0;
                rect(ctx, even ? WHITE : main, x + dx, ty + dy, 1, 1);
            }
        } else {
            rect(ctx, main, x, ty + dy, w, 1);
            rect(ctx, dark, x, ty + dy, 3, 1);
        }
    }
    rect(ctx, BLACK, CX - 12, ty - 1, 25, 1);
    rect(ctx, BLACK, CX - 12 - waist, ty + 14, 25 + waist * 2, 1);
}

function drawSuspenders(ctx, look, ty, belly) {
    if (belly >= 3) rect(ctx, rgb([2, 1, 0]), CX - 8, 139, 17, 1); // the belly overhangs
    if (look.shirt === 'jacket') { // open over a white shirt, horn buttons
        for (let dy = 0; dy < 9; dy++) rect(ctx, WHITE, CX - 4 + Math.ceil(dy / 2), ty + dy, 9 - Math.ceil(dy / 2) * 2, 1);
        [6, 10].forEach((dy) => rect(ctx, rgb([7, 6, 1]), CX - 1, ty + dy, 3, 2));
        return;
    }
    const out = belly >= 3 ? 1 : 0;
    const strap = rgb(look.strap);
    rect(ctx, strap, CX - 7 - out, ty, 3, 14);
    rect(ctx, strap, CX + 5 + out, ty, 3, 14);
    rect(ctx, strap, CX - 7 - out, ty + 5, 15 + out * 2, 3);
    rect(ctx, rgb([7, 6, 1]), CX - 1, ty + 5, 3, 3);
    rect(ctx, rgb([4, 2, 0]), CX, ty + 6, 1, 1);
}

function drawDirndlLegs(ctx, look) {
    const stocking = rgb(look.socks);
    [CX - 8, CX + 4].forEach((x) => {
        box(ctx, stocking, x, 156, 5, 11);
        rect(ctx, rgb(shift(look.socks, -2)), x + 4, 156, 1, 11);
    });
    box(ctx, BLACK, CX - 10, 167, 8, 4);
    box(ctx, BLACK, CX + 3, 167, 8, 4);
    rect(ctx, rgb([3, 1, 0]), CX - 8, 168, 4, 1);
    rect(ctx, rgb([3, 1, 0]), CX + 5, 168, 4, 1);
}

function drawDirndlSkirt(ctx, look, waist) {
    const [main, dark] = look.top.map(rgb);
    const [apron, apronDark] = look.apron.map(rgb);
    for (let y = 138; y <= 158; y++) {
        const half = 11 + waist + Math.round((y - 138) * 0.34);
        rect(ctx, BLACK, CX - half - 1, y, half * 2 + 3, 1);
        rect(ctx, y >= 157 ? dark : main, CX - half, y, half * 2 + 1, 1);
        rect(ctx, dark, CX - half, y, 3, 1);
        if (y > 146) [-half + 8, half - 6].forEach((dx) => rect(ctx, dark, CX + dx, y, 1, 1)); // folds
        if (y <= 154) {
            const bib = 6 + Math.round((y - 138) * 0.2) + Math.floor(waist / 2);
            rect(ctx, y >= 153 ? WHITE : apron, CX - bib, y, bib * 2 + 1, 1);
            rect(ctx, apronDark, CX - bib, y, 1, 1);
        }
    }
    rect(ctx, BLACK, CX - 17 - waist, 159, 35 + waist * 2, 1);
}

function drawDirndlTop(ctx, look, ty, belly, waist) {
    const [main, dark] = look.top.map(rgb);
    for (let dy = 0; dy < 14; dy++) {
        const curve = dy < 4 ? 0 : Math.round(Math.sin(((dy - 3) / 11) * Math.PI * 0.72) * belly);
        const half = (dy < 4 ? 11 : 10) + curve;
        rect(ctx, BLACK, CX - half - 1, ty + dy, half * 2 + 3, 1);
        rect(ctx, dy < 4 ? WHITE : main, CX - half, ty + dy, half * 2 + 1, 1); // blouse above bodice
        if (dy >= 4) rect(ctx, dark, CX - half, ty + dy, 3, 1);
    }
    rect(ctx, BLACK, CX - 12, ty - 1, 25, 1);
    rect(ctx, rgb(look.skin.base), CX - 5, ty, 11, 3); // neckline
    rect(ctx, rgb(look.skin.base), CX - 3, ty + 3, 7, 1);
    for (let dy = 5; dy < 13; dy++) { // lacing
        rect(ctx, rgb([7, 6, 1]), CX + (dy % 4 < 2 ? -2 + (dy % 2) * 2 : 2 - (dy % 2) * 2), ty + dy, 1, 1);
    }
    const [apron, apronDark] = look.apron.map(rgb);
    rect(ctx, BLACK, CX - 12 - waist, ty + 13, 25 + waist * 2, 3);
    rect(ctx, apronDark, CX - 11 - waist, ty + 14, 23 + waist * 2, 2); // waist ribbon and bow
    rect(ctx, apron, CX + 5, ty + 14, 4, 5);
    rect(ctx, apronDark, CX + 7, ty + 15, 1, 4);
}

function drawPuffSleeves(ctx, ty) {
    box(ctx, WHITE, CX - 15, ty, 5, 6);
    box(ctx, WHITE, CX + 11, ty, 5, 6);
}

// --- Arms --------------------------------------------------------------------

function drawArms(ctx, look, pose, ty) {
    const { mood, belly, time, bob } = pose;
    const dirndl = look.body === 'dirndl';
    const sleeve = dirndl || look.shirt === 'check' ? WHITE : rgb(look.top[0]);
    const skin = rgb(look.skin.base);
    const left = CX - 11 - belly;
    const width = 23 + belly * 2;

    if (mood === 'choking') {
        const wave = Math.floor(Math.sin(time * 35) * 4);
        rect(ctx, BLACK, CX - 21, ty - 4 + wave, 11, 7);
        rect(ctx, BLACK, CX + 11, ty - 4 - wave, 11, 7);
        rect(ctx, sleeve, CX - 15, ty - 2 + wave, 5, 4);
        rect(ctx, sleeve, CX + 11, ty - 2 - wave, 5, 4);
        rect(ctx, skin, CX - 20, ty - 3 + wave, 5, 5);
        rect(ctx, skin, CX + 16, ty - 3 - wave, 5, 5);
    } else if (mood === 'burpSwell') { // hands clutching the swollen belly
        rect(ctx, BLACK, left - 5, ty + 2, 6, 8);
        rect(ctx, BLACK, left + width - 1, ty + 2, 6, 8);
        rect(ctx, skin, left - 2, ty + 9, 7, 4);
        rect(ctx, skin, left + width - 5, ty + 9, 7, 4);
    } else if (mood === 'done' || mood === 'burpBlast') { // arms up
        rect(ctx, BLACK, CX - 19, ty - 14, 7, 17);
        rect(ctx, BLACK, CX + 13, ty - 14, 7, 17);
        rect(ctx, sleeve, CX - 17, ty - 1, 5, 4);
        rect(ctx, sleeve, CX + 13, ty - 1, 5, 4);
        rect(ctx, skin, CX - 18, ty - 13, 5, 12);
        rect(ctx, skin, CX + 14, ty - 13, 5, 12);
        rect(ctx, skin, CX - 19, ty - 15, 6, 4);
        rect(ctx, skin, CX + 14, ty - 15, 6, 4);
    } else {
        const out = Math.floor(belly * 0.6);
        const onHip = (side) => { // side -1: left of the picture, +1: right
            const at = (x, w) => (side < 0 ? CX + x - out : CX + 1 - x - w + out);
            rect(ctx, BLACK, at(-17, 6), ty + 1, 6, 7);
            rect(ctx, BLACK, at(-18, 6), ty + 6, 6, 10);
            rect(ctx, sleeve, at(-16, 5), ty + 2, 5, 5);
            rect(ctx, skin, at(-17, 4), ty + 7, 4, 5);
            rect(ctx, skin, at(-15, 4), ty + 12, 4, 3);
        };
        onHip(-1);
        if (pose.arms === 'hold') { // the right hand reaches up to what is at the mouth
            rect(ctx, BLACK, CX + 12, ty, 6, 7);
            rect(ctx, BLACK, CX + 15, 112 + bob, 6, ty - (112 + bob) + 5);
            rect(ctx, sleeve, CX + 12, ty + 1, 5, 5);
            rect(ctx, skin, CX + 16, 113 + bob, 4, ty - (113 + bob) + 4);
        } else {
            onHip(1);
        }
    }
}

// --- Hair and hats -------------------------------------------------------------
// hx, hy: top left corner of the face (15 x 12).

const HAIR_BEHIND = {
    long(ctx, hair, hx, hy) {
        box(ctx, hair, hx - 3, hy, 5, 19);
        box(ctx, hair, hx + 13, hy, 5, 19);
    },
    loose(ctx, hair, hx, hy) {
        [[-3, 0, 6, 11], [-5, 9, 7, 9], [-6, 16, 6, 5], [-4, 20, 3, 4],
            [12, 0, 6, 11], [13, 9, 7, 9], [15, 16, 6, 5], [16, 20, 3, 4]]
            .forEach(([dx, dy, w, h]) => box(ctx, hair, hx + dx, hy + dy, w, h));
    },
    bob(ctx, hair, hx, hy) {
        box(ctx, hair, hx - 3, hy - 1, 6, 14);
        box(ctx, hair, hx + 12, hy - 1, 6, 14);
    },
    afro(ctx, hair, hx, hy, shade) {
        const r = 13;
        for (let dy = -r; dy <= r - 3; dy++) {
            const half = Math.round(Math.sqrt(r * r - dy * dy));
            rect(ctx, BLACK, hx + 6 - half, hy + 3 + dy, half * 2 + 3, 1);
            rect(ctx, hair, hx + 7 - half, hy + 3 + dy, half * 2 + 1, 1);
        }
        for (let i = 0; i < 14; i++) rect(ctx, shade, hx - 4 + ((i * 11) % 23), hy - 7 + ((i * 7) % 17), 1, 1);
    },
    ponytail(ctx, hair, hx, hy) {
        box(ctx, hair, hx + 14, hy - 1, 5, 6);
        box(ctx, hair, hx + 17, hy + 3, 4, 9);
        box(ctx, hair, hx + 16, hy + 11, 3, 6);
    }
};

/** Over the face: the hair on top of the head. */
const HAIR_TOP = {
    short(ctx, hair, hx, hy) {
        rect(ctx, hair, hx, hy, 2, 5);
        rect(ctx, hair, hx + 13, hy, 2, 5);
        rect(ctx, hair, hx + 2, hy, 11, 1);
    },
    bald(ctx, hair, hx, hy) {
        rect(ctx, WHITE, hx + 4, hy + 1, 2, 1); // the shine
        rect(ctx, hair, hx, hy + 4, 1, 5);
        rect(ctx, hair, hx + 14, hy + 4, 1, 5);
    },
    curls(ctx, hair, hx, hy, shade) {
        box(ctx, hair, hx, hy - 4, 15, 6);
        [[1, -6], [5, -7], [9, -6], [13, -4], [-3, -2], [-3, 3], [15, -2], [15, 3]]
            .forEach(([dx, dy]) => box(ctx, hair, hx + dx, hy + dy, 3, 3));
        [[3, -3], [7, -5], [11, -2], [-2, 4], [16, 0]].forEach(([dx, dy]) => rect(ctx, shade, hx + dx, hy + dy, 2, 1));
    },
    long(ctx, hair, hx, hy) {
        box(ctx, hair, hx, hy - 2, 15, 4);
        rect(ctx, hair, hx, hy + 2, 2, 5);
        rect(ctx, hair, hx + 13, hy + 2, 2, 5);
    },
    mohawk(ctx, hair, hx, hy, shade) {
        rect(ctx, shade, hx + 1, hy, 13, 1);
        box(ctx, hair, hx + 5, hy - 5, 5, 7);
        [[5, -8], [7, -10], [9, -8]].forEach(([dx, dy]) => box(ctx, hair, hx + dx, hy + dy, 1, 3));
    },
    braids(ctx, hair, hx, hy, shade, accent) {
        box(ctx, hair, hx, hy - 2, 15, 4);
        rect(ctx, shade, hx + 7, hy - 2, 1, 3); // parting
        [hx - 3, hx + 14].forEach((x) => {
            for (let i = 0; i < 7; i++) box(ctx, i % 2 ? shade : hair, x + (i % 2 ? 0 : 1), hy + 3 + i * 3, 3, 3);
            box(ctx, accent, x, hy + 24, 4, 3);
        });
    },
    bun(ctx, hair, hx, hy, shade, accent) {
        ball(ctx, hair, hx + 7, hy - 7, 5);
        rect(ctx, shade, hx + 4, hy - 7, 1, 3);
        rect(ctx, shade, hx + 5, hy - 9, 3, 1);
        box(ctx, hair, hx + 1, hy - 2, 13, 3);
        rect(ctx, hair, hx, hy, 15, 2);
        rect(ctx, accent, hx + 4, hy - 3, 7, 1);
        rect(ctx, hair, hx, hy + 2, 2, 4);
        rect(ctx, hair, hx + 13, hy + 2, 2, 4);
    },
    loose(ctx, hair, hx, hy) {
        box(ctx, hair, hx, hy - 3, 15, 5);
        rect(ctx, hair, hx, hy + 2, 2, 4);
        rect(ctx, hair, hx + 13, hy + 2, 2, 4);
    },
    ponytail(ctx, hair, hx, hy, shade, accent) {
        box(ctx, hair, hx, hy - 3, 15, 5);
        rect(ctx, hair, hx, hy + 2, 2, 3);
        rect(ctx, shade, hx + 4, hy - 1, 7, 1);
        box(ctx, accent, hx + 13, hy - 2, 3, 4);
    },
    bob(ctx, hair, hx, hy, shade) {
        box(ctx, hair, hx + 1, hy - 4, 13, 3);
        rect(ctx, hair, hx - 2, hy - 2, 19, 5);
        rect(ctx, BLACK, hx - 3, hy - 1, 1, 4);
        rect(ctx, BLACK, hx + 17, hy - 1, 1, 4);
        rect(ctx, shade, hx + 3, hy - 1, 1, 4);
        rect(ctx, shade, hx + 9, hy - 1, 1, 4);
        rect(ctx, hair, hx - 1, hy + 11, 4, 2); // the ends curl inwards
        rect(ctx, hair, hx + 12, hy + 11, 4, 2);
    },
    afro(ctx, hair, hx, hy) {
        rect(ctx, hair, hx, hy - 1, 15, 3);
        rect(ctx, hair, hx, hy + 2, 2, 2);
        rect(ctx, hair, hx + 13, hy + 2, 2, 2);
    },
    tucked(ctx, hair, hx, hy) {
        rect(ctx, hair, hx, hy + 2, 2, 5);
        rect(ctx, hair, hx + 13, hy + 2, 2, 5);
    },
    granny(ctx, hair, hx, hy, shade) {
        box(ctx, hair, hx + 4, hy - 6, 7, 5);
        box(ctx, hair, hx, hy - 2, 15, 4);
        rect(ctx, shade, hx + 6, hy - 4, 3, 1);
        rect(ctx, hair, hx, hy + 2, 2, 4);
        rect(ctx, hair, hx + 13, hy + 2, 2, 4);
    }
};

const HATS = {
    alpine(ctx, look, x, y) {
        const [main, dark] = look.hatColor.map(rgb);
        rect(ctx, BLACK, x - 2, y - 3, 19, 4);
        rect(ctx, BLACK, x + 2, y - 8, 11, 5);
        rect(ctx, dark, x - 1, y - 2, 17, 2);
        rect(ctx, main, x + 3, y - 7, 9, 4);
        rect(ctx, main, x + 4, y - 8, 7, 1);
        rect(ctx, '#FFFFFF', x + 1, y - 10, 2, 4);
        rect(ctx, '#FFFFFF', x, y - 11, 1, 2);
    },
    cap(ctx, look, x, y) {
        const [main, dark] = look.hatColor.map(rgb);
        box(ctx, main, x - 1, y - 4, 17, 5);
        rect(ctx, main, x + 3, y - 6, 9, 2);
        rect(ctx, BLACK, x + 3, y - 7, 9, 1);
        box(ctx, dark, x + 2, y, 11, 2);
        rect(ctx, dark, x + 7, y - 6, 2, 1);
    },
    tall(ctx, look, x, y) {
        const [main, dark] = look.hatColor.map(rgb);
        box(ctx, main, x + 2, y - 12, 11, 11);
        box(ctx, dark, x - 3, y - 1, 21, 2);
        rect(ctx, rgb(look.accent), x + 2, y - 5, 11, 3);
        rect(ctx, rgb([4, 4, 4]), x + 3, y - 11, 1, 5);
    },
    headband(ctx, look, x, y) {
        box(ctx, rgb(look.accent), x, y + 1, 15, 2);
        box(ctx, rgb(look.accent), x - 2, y + 3, 2, 6);
    },
    wreath(ctx, look, x, y) {
        const flowers = [[7, 7, 7], [6, 0, 1], look.accent, [6, 0, 1], [7, 7, 7]].map(rgb);
        rect(ctx, BLACK, x - 2, y - 4, 19, 6);
        rect(ctx, rgb([0, 4, 1]), x - 1, y - 2, 17, 3);
        flowers.forEach((color, i) => {
            rect(ctx, color, x + i * 4 - 1, y - 3, 3, 3);
            rect(ctx, rgb([7, 6, 0]), x + i * 4, y - 2, 1, 1);
        });
    },
    scarf(ctx, look, x, y) {
        const [main, dark] = look.hatColor.map(rgb);
        box(ctx, main, x - 1, y - 4, 17, 6);
        rect(ctx, main, x + 2, y - 6, 11, 2);
        rect(ctx, BLACK, x + 2, y - 7, 11, 1);
        box(ctx, main, x - 3, y + 1, 3, 11);
        box(ctx, main, x + 15, y + 1, 3, 11);
        box(ctx, dark, x + 16, y + 11, 5, 4); // the knot
        [[2, -3], [7, -5], [11, -2], [-2, 5], [16, 7]].forEach(([dx, dy]) => rect(ctx, rgb(look.accent), x + dx, y + dy, 2, 2));
    }
};

// --- Head ----------------------------------------------------------------------

function drawHead(ctx, look, pose, hx, hy, puff) {
    const { mood } = pose;
    const hair = rgb(look.hair[0]);
    const shade = rgb(look.hair[1]);
    const skin = {
        choking: look.skin.choke,
        burpSwell: look.skin.hot
    }[mood] || (pose.swallowing ? look.skin.flush : look.skin.base);

    HAIR_BEHIND[look.style]?.(ctx, hair, hx, hy, shade);

    rect(ctx, BLACK, hx - 1 - puff, hy, 17 + puff * 2, 12);
    rect(ctx, BLACK, hx + 1, hy - 1, 13, 14);
    rect(ctx, BLACK, hx - 3, hy + 4, 3, 4);
    rect(ctx, BLACK, hx + 15, hy + 4, 3, 4);

    const fill = rgb(skin);
    rect(ctx, fill, hx - puff, hy + 1, 15 + puff * 2, 10);
    rect(ctx, fill, hx + 2, hy, 11, 12);
    rect(ctx, fill, hx - 2, hy + 5, 2, 2);
    rect(ctx, fill, hx + 15, hy + 5, 2, 2);

    HAIR_TOP[look.style](ctx, hair, hx, hy, shade, rgb(look.accent));
}

function drawBeard(ctx, look, hx, hy) {
    const hair = rgb(look.hair[0]);
    if (look.beard === 'full') {
        box(ctx, hair, hx + 1, hy + 9, 13, 5);
        rect(ctx, hair, hx - 1, hy + 6, 4, 4);
        rect(ctx, hair, hx + 12, hy + 6, 4, 4);
        box(ctx, hair, hx + 3, hy + 13, 9, 3);
        rect(ctx, rgb(look.hair[1]), hx + 4, hy + 13, 1, 2);
    }
}

function drawMoustache(ctx, look, hx, hy) {
    const hair = rgb(look.hair[0]);
    rect(ctx, BLACK, hx + 3, hy + 6, 10, 3);
    rect(ctx, hair, hx + 4, hy + 7, 8, 2);
    rect(ctx, hair, hx + 2, hy + 8, 3, 2);
    rect(ctx, hair, hx + 11, hy + 8, 3, 2);
}

function drawGlasses(ctx, hx, hy) {
    const frame = rgb([2, 2, 3]);
    [hx + 2, hx + 8].forEach((x) => {
        rect(ctx, frame, x, hy + 2, 5, 1);
        rect(ctx, frame, x, hy + 6, 5, 1);
        rect(ctx, frame, x, hy + 3, 1, 3);
        rect(ctx, frame, x + 4, hy + 3, 1, 3);
    });
    rect(ctx, frame, hx + 7, hy + 3, 1, 1);
}

function drawFace(ctx, look, pose, hx, hy, puff) {
    const { mood } = pose;
    const dirndl = look.body === 'dirndl';
    const brow = rgb(isPale(look.hair[0]) ? look.hair[1] : look.hair[0]);
    const lips = rgb([6, 0, 1]);

    drawBeard(ctx, look, hx, hy);

    if (mood === 'choking') {
        rect(ctx, BLACK, hx + 3, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 4, hy + 3, 1, 3);
        rect(ctx, BLACK, hx + 9, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 10, hy + 3, 1, 3);
        rect(ctx, BLACK, hx + 5, hy + 8, 6, 3);
        rect(ctx, rgb([7, 6, 1]), hx + 8, hy + 8, 4, 2);
    } else if (mood === 'burpSwell') {
        rect(ctx, '#FFFFFF', hx + 3, hy + 3, 3, 3);
        rect(ctx, '#FFFFFF', hx + 9, hy + 3, 3, 3);
        rect(ctx, BLACK, hx + 4, hy + 4, 1, 1);
        rect(ctx, BLACK, hx + 10, hy + 4, 1, 1);
        rect(ctx, BLACK, hx + 5, hy + 8, 5, 1);
    } else if (mood === 'burpBlast') {
        rect(ctx, BLACK, hx + 3, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 9, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 4, hy + 6, 8, 6);
        rect(ctx, rgb([6, 0, 1]), hx + 5, hy + 8, 6, 3);
        rect(ctx, rgb([5, 7, 3]), hx + 9, hy + 7, 4, 3);
    } else if (mood === 'asleep') { // eyes shut, still on the hose
        rect(ctx, BLACK, hx + 3, hy + 5, 3, 1);
        rect(ctx, BLACK, hx + 9, hy + 5, 3, 1);
        rect(ctx, rgb(look.skin.cheek), hx + 1, hy + 7, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 12, hy + 7, 2, 2);
        rect(ctx, BLACK, hx + 8, hy + 8, 6, 4);
        rect(ctx, rgb(look.skin.shade), hx + 8, hy + 9, 4, 2);
        rect(ctx, rgb([7, 6, 1]), hx + 12, hy + 9, 2, 3);
    } else if (mood === 'done') {
        rect(ctx, BLACK, hx + 4, hy + 4, 2, 2);
        rect(ctx, BLACK, hx + 9, hy + 4, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 2, hy + 6, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 11, hy + 6, 2, 2);
        rect(ctx, BLACK, hx + 4, hy + 8, 7, 3);
        rect(ctx, '#FFFFFF', hx + 5, hy + 8, 5, 1);
    } else {
        rect(ctx, brow, hx + 3, hy + 2, 3, 1);
        rect(ctx, brow, hx + 9, hy + 2, 3, 1);
        rect(ctx, '#FFFFFF', hx + 3, hy + 4, 3, 2);
        rect(ctx, '#FFFFFF', hx + 9, hy + 4, 3, 2);
        rect(ctx, BLACK, hx + 5, hy + 4, 1, 2);
        rect(ctx, BLACK, hx + 11, hy + 4, 1, 2);
        if (dirndl) { // lashes
            rect(ctx, BLACK, hx + 3, hy + 3, 3, 1);
            rect(ctx, BLACK, hx + 9, hy + 3, 3, 1);
        }

        rect(ctx, rgb(look.skin.shade), hx + 7, hy + 6, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 1 - puff, hy + 7, 2 + puff, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 12, hy + 7, 2 + puff, 2);

        if (pose.arms === 'hold') { // round mouth on the hose
            rect(ctx, BLACK, hx + 8, hy + 8, 6, 4);
            rect(ctx, rgb(look.skin.shade), hx + 8, hy + 9, 4, 2);
            rect(ctx, rgb([7, 6, 1]), hx + 12, hy + 9, 2, 2);
        } else { // a smile
            rect(ctx, dirndl ? lips : BLACK, hx + 5, hy + 9, 5, 1);
            rect(ctx, dirndl ? lips : BLACK, hx + 4, hy + 8, 1, 1);
            rect(ctx, dirndl ? lips : BLACK, hx + 10, hy + 8, 1, 1);
        }
    }
    if (look.beard === 'moustache') drawMoustache(ctx, look, hx, hy);
    if (look.glasses) drawGlasses(ctx, hx, hy);
}

// --- The whole figure ------------------------------------------------------------

const STANDING = {
    mood: 'normal', arms: 'rest', bob: 0, belly: 0, lift: 0, tilt: 0,
    time: 0, swallowing: false, puff: 0, gulp: null, sweat: false
};

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} look one of looks.js
 * @param {number} x middle of the figure
 * @param {number} y the ground under the feet
 * @param {object} [state] what the figure is doing:
 *   mood 'normal' | 'asleep' | 'choking' | 'burpSwell' | 'burpBlast' | 'done'
 *   arms 'rest' | 'hold' (right hand raised to x+18, y-61, mouth at x+4, y-56: a hose, a mug)
 *   bob (px), belly (px on each side), puff (cheeks), swallowing,
 *   gulp {at: 0..1, hold: true}, lift and tilt (the hat leaving the head),
 *   time (s, for trembling), sweat
 */
export function drawFrontFigure(ctx, look, x, y, state = {}) {
    const pose = { ...STANDING, ...state };
    const { mood, bob, belly, puff } = pose;
    const waist = Math.round(belly * 0.85);
    const dirndl = look.body === 'dirndl';
    const ty = 124 + bob;

    ctx.save();
    ctx.translate(Math.round(x) - CX, Math.round(y) - FEET);

    // Ground shadow widens subtly with the belly
    rect(ctx, rgb([2, 1, 0]), CX - 14 - Math.floor(belly / 2), 171, 30 + belly, 3);
    rect(ctx, rgb([2, 1, 0]), CX - 10, 170, 22, 1);

    if (dirndl) {
        drawDirndlLegs(ctx, look);
        drawDirndlSkirt(ctx, look, waist);
        drawDirndlTop(ctx, look, ty, belly, waist);
        drawPuffSleeves(ctx, ty);
    } else {
        drawTrachtenLegs(ctx, look);
        drawLederhosen(ctx, look, waist);
        drawShirt(ctx, look, ty, belly, waist);
        drawSuspenders(ctx, look, ty, belly);
    }

    // Neck and the travelling gulp
    const gulpY = pose.gulp ? Math.round(118 + pose.gulp.at * 6) + bob : 121 + bob;
    rect(ctx, BLACK, CX - 4, 118 + bob, 9, 7);
    rect(ctx, rgb(look.skin.shade), CX - 3, 118 + bob, 7, 6);
    rect(ctx, pose.gulp?.hold ? rgb([0, 7, 2]) : rgb(look.skin.base), CX - 2, gulpY, 5, 2);

    drawArms(ctx, look, pose, ty);

    const hx = CX - 7;
    const hy = 106 + bob - (mood === 'burpBlast' ? 2 : 0);
    drawHead(ctx, look, pose, hx, hy, puff);
    if (look.hat) HATS[look.hat](ctx, look, hx + pose.tilt, hy + pose.lift);
    drawFace(ctx, look, pose, hx, hy, puff);

    if ((mood === 'normal' || mood === 'asleep') && pose.arms === 'hold') { // the hand round the hose
        rect(ctx, BLACK, CX + 15, 108 + bob, 6, 6);
        rect(ctx, rgb(look.skin.base), CX + 16, 109 + bob, 4, 4);
    }
    if (pose.sweat) rect(ctx, rgb([3, 6, 7]), hx - 4, hy + 1, 2, 2);

    ctx.restore();
}
