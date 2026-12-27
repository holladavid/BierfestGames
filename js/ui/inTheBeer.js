/** What swims in the beer of the title screen. Nobody has complained so far. */
import { rgb } from '../render/palette.js';
import { box, grainAt } from '../render/woodwork.js';
import { stamp } from '../shared/tent/pixelMaps.js';
import { STAGE, view } from '../render/view.js';

const TEETH = [
    '..kkkkkkkkkkkk..', '.kppppppppppppk.', 'kppppppppppppppk', 'kpwkwwkwwkwwkwpk', 'kpwkwwkwwkwwkwpk', '.kwkwwkwwkwwkwk.', '..kkkkkkkkkkkk..'
];
const LOWER = ['..kkkkkkkkkkkk..', '.kwkwwkwwkwwkwk.', 'kpwkwwkwwkwwkwpk', 'kppppppppppppppk', '.kppppppppppppk.', '..kkkkkkkkkkkk..'];
const HEADER = 24;
const TOOTH_COLOURS = { k: '#000000', p: rgb([7, 3, 3]), w: rgb([7, 7, 7]) };

/** Somebody's third teeth. They sink, and they talk to themselves. */
function drawTeeth(ctx, time, top, bottom) {
    const age = (time % 26) / 18;
    if (age > 1) return;
    const x = Math.round((view.wing > 30 ? -14 : 14) + Math.sin(time * 0.8) * 5);
    const y = Math.round(top + (bottom - top) * age);
    const open = Math.floor(time * 5) % 4 === 0 ? 3 : 0;
    stamp(ctx, TEETH, x, y - open, TOOTH_COLOURS);
    stamp(ctx, LOWER, x, y + 6, TOOTH_COLOURS);
}

/** A fly on the foam. It has brought a swimming ring, and a very small towel. */
function drawSwimmer(ctx, time, surface) {
    const wide = STAGE.width + 2 * Math.min(view.wing, 40);
    const x = Math.round(160 + Math.sin(time * 0.13) * (wide / 2 - 30));
    const y = Math.max(HEADER + 7, surface(x) - 3 + Math.round(Math.sin(time * 2.2))); // he does not want to hit his head
    const left = Math.cos(time * 0.13) < 0;
    box(ctx, '#000000', x - 1, y, 13, 5);
    for (let i = 0; i < 11; i++) box(ctx, Math.floor(i / 3) % 2 ? [7, 7, 7] : [7, 1, 1], x + i, y + 1, 1, 3);
    const flap = Math.floor(time * 14) % 2;
    box(ctx, [5, 6, 7], x + 2, y - 5 + flap, 3, 3);
    box(ctx, [5, 6, 7], x + 6, y - 5 - flap, 3, 3);
    box(ctx, '#000000', x + 2, y - 3, 7, 4);
    box(ctx, '#000000', left ? x - 1 : x + 8, y - 5, 4, 4);
    box(ctx, [7, 1, 1], left ? x - 1 : x + 10, y - 5, 2, 2); // an eye as large as it needs
}

const PRETZEL = [
    '..bbbb...bbbb..', '.bBwbBb.bBbBwb.', 'bB...bBbBb...Bb', 'bb....bBb....bb', 'bB...bB.Bb...Bb', '.bb.bb...bb.bb.', '..wBb.....bBb..', '..bBbbBwBbbBb..', '....bbbbbbb....'
];
const PRETZEL_COLOURS = { b: rgb([5, 2, 0]), B: rgb([6, 3, 0]), w: rgb([7, 7, 7]) };

/** Lost by table four. It turns over now and then. */
function drawPretzel(ctx, time, bottom) {
    const age = (time * 0.035 + 0.3) % 1;
    const x = Math.round((view.wing > 30 ? 316 : 290) + Math.sin(time * 0.6) * 4);
    stamp(ctx, PRETZEL, x, Math.round(bottom - 44 - Math.sin(age * Math.PI) * 26), PRETZEL_COLOURS, Math.floor(time / 4) % 2 === 0);
}

/** Behind the logo. `surface(x)` is the lower edge of the foam. */
export function drawFlotsam(ctx, time, { top, bottom, surface }) {
    drawTeeth(ctx, time + 5, top, bottom);
    drawPretzel(ctx, time, bottom);
    drawSwimmer(ctx, time + grainAt(1, 1), surface);
}
