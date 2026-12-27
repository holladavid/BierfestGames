/**
 * The place of the medal ceremony: the fairground on the morning after, the podium, the bandstand with the
 * table of golden beer, and the people in front. VictoryPodium.js decides what happens there.
 */
import { rgb } from '../render/palette.js';
import { painted, paintedWide } from '../render/painted.js';
import { STEPS } from '../render/light.js';
import { STAGE, view } from '../render/view.js';
import { drawText } from '../render/PixelFont.js';
import { drawFar, drawSky } from '../shared/fair/backdrop.js';
import { drawWaldi } from '../shared/Waldi.js';
import { drawTheHen } from '../shared/tent/tableLife.js';
import { boxOn, stageFloor, tableCloth } from '../shared/tent/scenery.js';
import { stamp } from '../shared/tent/pixelMaps.js';
import { drawBeerTent, drawFerrisWheel, drawSwings } from './fairground.js';
import { TABLE } from './GoldenBeer.js';
import { placesFor } from './wings.js';

const HORIZON = 132;
const FLOOR = 150;  // the boards begin
const FOOT = 166;   // the podium stands here

/** Where they stand: first, second, third. Everybody has 64 pixels, for Vroni needs them. */
export const SPOTS = [{ x: 104, y: 118 }, { x: 40, y: 131 }, { x: 168, y: 136 }];
export const BLOCK_W = 62;
export const MAST = { x: 211, top: 26, foot: 114 };
const BANDSTAND = { x: 205, y: 113, w: 114, h: 42 };
/** Those of the band who have come along; the riser of the back row ends at `backY`. */
export const BAND = {
    backY: 98,
    players: [
        { part: 'drums', x: 222, y: 98, head: 'short', h: [2, 1, 0] },
        { part: 'tuba', x: 262, y: 98, head: 'hat', h: [3, 1, 0] },
        { part: 'trombone', x: 290, y: 98, head: 'bald', h: [6, 6, 6] },
        { part: 'accordion', x: 219, y: 115, head: 'hat', h: [5, 5, 5] },
        { part: 'clarinet', x: 240, y: 115, head: 'braids', h: [7, 5, 1], H: [7, 7, 3] },
        { part: 'trumpet', x: 262, y: 115, head: 'hat', h: [3, 1, 0] },
        { part: 'horn', x: 290, y: 115, head: 'hat', h: [5, 2, 0] }
    ]
};

// --- Far away -----------------------------------------------------------------

/** The same sky, the same Alps and the same village as behind the finish of the Fair Run, a little later: the sun is up, and somebody has forgotten to switch the bulbs off. */
const MORNING = { step: STEPS, p: 1, cam: 2240 };

const meadow = paintedWide(200 - HORIZON, (ctx, from, to) => {
    const box = boxOn(ctx);
    box([2, 4, 1], from, 0, to - from, 200 - HORIZON);
    for (let i = 0; i < (to - from) * 2; i++) box(i % 3 ? [1, 3, 1] : [4, 5, 2], from + ((i * 37) % (to - from)), (i * 7) % 20, 2, 1);
});

const sag = (x) => { // of the string of lights, tied up every 60 pixels from the mast on
    const t = (((MAST.x - x) % 60) + 60) % 60 / 60;
    return 28 + Math.round(24 * t * (1 - t));
};

/** Bulbs on the line from the mast into the evening; every third takes its turn. */
function drawLights(ctx, time) {
    const colours = [[7, 1, 1], [7, 6, 1], [1, 5, 7], [7, 7, 7]];
    const step = Math.floor(time * 3);
    for (let i = 0; ; i++) {
        const x = MAST.x - 6 - i * 9;
        if (x < view.left) break;
        ctx.fillStyle = rgb((i + step) % 3 ? colours[i % 4].map((c) => Math.ceil(c * 0.6)) : colours[i % 4]);
        ctx.fillRect(x, sag(x) + 1, 2, 3);
    }
}

export function drawFairground(ctx, time) {
    drawSky(ctx, { ...MORNING, time });
    drawFar(ctx, { ...MORNING, time });
    meadow(ctx, HORIZON);
    ctx.fillStyle = rgb([2, 1, 3]); // the string of lights
    for (let x = view.left; x < MAST.x; x++) ctx.fillRect(x, sag(x), 1, 1);
    drawFerrisWheel(ctx, SPOTS[0].x, HORIZON + 8, time);
    placesFor(54).forEach(({ x, side }) => (side < 0 ? drawSwings : drawBeerTent)(ctx, x, FLOOR, time));
    drawLights(ctx, time);
}

// --- The podium ------------------------------------------------------------------

const METALS = [ // light, front, shade, lettering
    { l: [7, 7, 3], m: [7, 5, 0], d: [5, 3, 0] }, { l: [7, 7, 7], m: [5, 5, 6], d: [3, 3, 4] }, { l: [7, 5, 2], m: [5, 3, 1], d: [3, 1, 0] }
];

const boards = paintedWide(200 - FLOOR, (ctx, from, to) => {
    ctx.translate(0, -FLOOR);
    stageFloor(boxOn(ctx), FLOOR, from, to);
});

const blocks = painted(STAGE.width, STAGE.height, (ctx) => {
    const box = boxOn(ctx);
    [1, 2, 0].forEach((rank) => { // the winner's in front
        const { x, y } = SPOTS[rank];
        const { l, m, d } = METALS[rank];
        const left = x - BLOCK_W / 2;
        box([0, 0, 0], left - 1, y - 1, BLOCK_W + 2, FOOT - y + 2);
        box(m, left, y, BLOCK_W, FOOT - y);
        box(l, left, y, BLOCK_W, 3);
        box(d, left, y + 3, BLOCK_W, 1);
        box(l, left, y + 4, 1, FOOT - y - 4);
        for (let j = y + 4; j < FOOT; j++) for (let i = 0; i < 4; i++) if (i > 1 || (i + j) % 2) box(d, left + BLOCK_W - 4 + i, j, 1, 1);
        for (let j = FOOT - 5; j < FOOT; j++) { // lozenges along the foot, where there is room
            if (FOOT - y < 32) break;
            for (let i = 0; i < BLOCK_W; i++) box(Math.abs((i % 8) - 4) + Math.abs(j - FOOT + 3) * 1.4 < 3.2 ? [6, 6, 7] : [1, 3, 6], left + i, j, 1, 1);
        }
    });
});

export const drawBoards = (ctx) => boards(ctx, FLOOR);

/** The blocks with numbers and names. `places`: [{ name, note, title? }] from first to third. */
export function drawPodium(ctx, places) {
    ctx.drawImage(blocks(), 0, 0);
    ctx.save();
    places.forEach(({ name, note, title }, rank) => {
        const { x, y } = SPOTS[rank];
        ctx.textAlign = 'left';
        ctx.font = 'bold 12px monospace';
        ctx.fillStyle = rgb(METALS[rank].d);
        drawText(ctx, String(rank + 1), x - 21, y + 18);
        ctx.fillStyle = '#000000';
        drawText(ctx, String(rank + 1), x - 22, y + 17);
        ctx.font = '7px monospace';
        drawText(ctx, note, x - 9, y + 14);
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, name, x, y + 27, BLOCK_W - 2);
        if (!title) return;
        ctx.font = '7px monospace';
        ctx.fillStyle = rgb([4, 2, 0]);
        drawText(ctx, title, x, y + 38, BLOCK_W - 6);
    });
    ctx.restore();
}

// --- The band and its beer ------------------------------------------------------------

const cloth = painted(BANDSTAND.w, BANDSTAND.h + 1, (ctx) => {
    const box = boxOn(ctx);
    tableCloth(box, 0, 0, BANDSTAND.w, BANDSTAND.h);
    box([0, 0, 0], 0, BANDSTAND.h, BANDSTAND.w, 1);
});

/** The band on its bandstand; `draw` gets called between the riser and the cloth. */
export function drawBandstand(ctx, draw) {
    const { x, y, w } = BANDSTAND;
    ctx.fillStyle = rgb([1, 0, 0]);
    ctx.fillRect(x, BAND.backY, w, y - BAND.backY);
    ctx.fillStyle = rgb([4, 2, 0]);
    ctx.fillRect(x, BAND.backY, w, 1);
    draw();
    ctx.drawImage(cloth(), x, y);
}

const table = painted(TABLE.w, 24, (ctx) => {
    const box = boxOn(ctx);
    box([0, 0, 0], 0, 0, TABLE.w, 8);
    box([6, 4, 1], 1, 1, TABLE.w - 2, 2);
    box([4, 2, 0], 1, 3, TABLE.w - 2, 4);
    for (let x = 9; x < TABLE.w - 4; x += 17) box([3, 1, 0], x, 4, 9, 1);
    for (const x of [8, TABLE.w - 18]) {
        box([0, 0, 0], x, 8, 10, 14);
        box([4, 2, 0], x + 1, 7, 8, 14);
        box([3, 1, 0], x + 6, 7, 3, 14);
    }
});

/** The table with the beer, and below it somebody who sees to what drips from it. */
export function drawTable(ctx, time) {
    const [drops, ground] = [TABLE.x + 32, FOOT + 5];
    const licks = Math.floor(time * 5) % 4;
    drawWaldi(ctx, drops + 17, ground, { down: 6 + (licks === 1 ? 1 : 0), eager: time });
    ctx.fillStyle = rgb([7, 6, 1]);
    ctx.fillRect(drops - 4, ground - 1, 9, 1);
    ctx.fillRect(drops - 3, ground - 2, 7, 1);
    if (licks > 1) { ctx.fillStyle = rgb([7, 2, 3]); ctx.fillRect(drops + 5, ground - 4, 2, 3); }
    const falls = (time * 0.9) % 1; // drip
    if (falls < 0.5) { ctx.fillStyle = rgb([7, 6, 1]); ctx.fillRect(drops, Math.round(TABLE.y + 7 + falls * 2 * 12), 2, 2); }
    ctx.drawImage(table(), TABLE.x, TABLE.y);
}

export function drawMast(ctx) {
    const { x, top, foot } = MAST;
    const box = (colour, dx, y, w, h) => {
        ctx.fillStyle = colour;
        ctx.fillRect(x + dx, y, w, h);
    };
    box('#000000', -1, top + 4, 4, foot - top - 4);
    box(rgb([5, 5, 6]), 0, top + 4, 2, foot - top - 4);
    box('#FFFFFF', 0, top + 4, 1, foot - top - 4);
    box('#000000', -3, top - 1, 8, 7);
    box(rgb([7, 6, 1]), -2, top, 6, 5);
    box('#FFFFFF', -1, top + 1, 2, 2);
}

// --- In front ------------------------------------------------------------------------

const HEADS = [ // from behind: with a hat, with a bun, with short hair, with braids
    ['....tt....', '...tttt...', '..TTTTTT..', '.tttttttt.', '..hhhhhh..', '..hhhhhh..', '...ffff...', '.ssssssss.', 'ssssssssss', 'ssssssssss', 'ssssssssss'],
    ['....hh....', '...hhhh...', '...hhhh...', '..hhhhhh..', '..hhhhhh..', '..hhhhhh..', '...ffff...', '.wwwwwwww.', 'wwssssssww', 'wwssssssww', 'wwssssssww'],
    ['..........', '...hhhh...', '..hhhhhh..', '..hhhhhh..', '..hhhhhh..', '..fhhhhf..', '...ffff...', '.ssssssss.', 'ssssssssss', 'ssssssssss', 'ssssssssss'],
    ['..........', '...hhhh...', '..hhhhhh..', '..hhhhhh..', '..hhhhhh..', '.hhhhhhhh.', '.h.ffff.h.', '.hwwwwwwh.', 'whssssssh.', 'wwssssssww', 'wwssssssww']
];
const RAISED = ['www..', 'yyyww', 'yyy.w', 'yyyww', '.ff..', '.ss..', '.ss..', 'sss..', 'ss...'];
const PEOPLE = [ // hair, shirt, hat and its ribbon
    [[2, 1, 0], [1, 1, 3], [0, 2, 1], [4, 0, 1]], [[4, 3, 0], [3, 0, 1]], [[1, 0, 0], [0, 2, 1]], [[6, 4, 0], [2, 1, 3]], [[3, 3, 3], [2, 1, 0], [1, 1, 2], [4, 3, 0]],
    [[1, 1, 1], [0, 2, 3]], [[3, 2, 1], [3, 2, 1]], [[4, 2, 0], [1, 2, 1]], [[2, 1, 0], [3, 1, 1], [2, 1, 0], [1, 3, 1]]
].map(([h, s, t = [1, 1, 1], T = [2, 2, 2]]) => Object.fromEntries(Object.entries({ h, s, t, T, f: [5, 3, 2], w: [5, 5, 6], y: [7, 5, 0] }).map(([key, colour]) => [key, rgb(colour.map((c) => ('hstT'.includes(key) && c ? Math.min(7, c + 1) : c)))])));

const HEN_ON = 15;              // whose head: between the podium and the beer

/** The first row. `party`: they hop on the beat, and some have a mug to raise. */
export function drawOnlookers(ctx, beat, party) {
    const step = 13;
    for (let n = Math.ceil((view.left - 2) / step); n * step + 12 <= view.right + 2; n++) {
        const who = ((n * 5) % 36 + 36) % 36;
        const up = party ? (Math.floor(beat) + n) % 2 : 0;
        const x = n * step + (n === HEN_ON ? 4 : 1);
        const y = 168 + (who % 3) - up;
        const colours = PEOPLE[who % PEOPLE.length];
        if (party && who % 4 === 1 && (x < 6 || x > 200)) stamp(ctx, RAISED, x + 9, y - 2 - up, colours);
        stamp(ctx, HEADS[who % 4], x, y, colours);
        if (n === HEN_ON) drawTheHen(ctx, x + 5, y + 1, { kind: party && up ? 'flutters' : 'stands', left: true }); // the best seat there is
    }
}
