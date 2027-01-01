import { inLight, litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { painted } from '../../render/painted.js';
import { drawText, textWidth } from '../../render/PixelFont.js';
import { inRaster } from '../../render/raster.js';
import { MAX_WING, view } from '../../render/view.js';
import { box, grain, grainAt } from '../../render/woodwork.js';
import { BRIGADE, LIES_HIGHER, drawFolk, drawRunner } from '../../shared/fair/folk.js';
import { drawBarrow, drawCape, drawCloth } from '../../shared/fair/tablecloths.js';
import { drawCowFront } from '../../shared/tent/cow.js';
import { bubble, stamp } from '../../shared/tent/pixelMaps.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { drawBandstand, drawFairground, drawTable } from '../ceremonyStage.js';
import { BEDS, BOOM, MEADOW, cowHasHat, henAt, lightAt, masterAt, mistAt, sleeperAt, wordsAt } from './script.js';

// The first picture of the prize-giving: the grass in front of the bandstand, early. script.js says what happens.

const CLOTHS = [[6, 0, 1], [1, 3, 6], [1, 4, 1]];
const flip = (time, pace) => Math.floor(time * pace) % 2;

/** Blades, clover and a few daisies, for the whole width of the widest screen. */
const GRASS = { y: 133, h: 67, w: 540 };
const grass = (light) => painted(GRASS.w, GRASS.h, (ctx) => {
    const c = (tone) => litStyle(rgb(tone), light);
    for (let y = 0; y < GRASS.h; y++) { // the nearer, the darker and the longer
        const near = y / GRASS.h;
        for (let i = 0; i < 26 + near * 22; i++) {
            const x = Math.floor(grainAt(i * 3 + y * 7, y) * GRASS.w);
            const tone = grainAt(i, y * 5);
            const high = 1 + Math.floor(near * 3 * grainAt(y, i));
            box(ctx, c(tone < 0.4 ? [1, 3, 1] : tone < 0.75 ? [3, 5, 2] : [2, 5, 1]), x, y - high, 1, high + 1);
            if (tone < 0.2) box(ctx, c([1, 3, 1]), x + 1, y - high - 1, 1, high);
        }
    }
    for (let i = 0; i < 46; i++) { // daisies
        const [x, y] = [Math.floor(grainAt(i, 91) * GRASS.w), 8 + Math.floor(grainAt(i, 17) * (GRASS.h - 12))];
        box(ctx, c([7, 7, 7]), x - 1, y, 3, 1);
        box(ctx, c([7, 7, 7]), x, y - 1, 1, 3);
        box(ctx, c([7, 6, 0]), x, y, 1, 1);
    }
});
const lawns = new Map();
function drawGrass(ctx, light) {
    if (!lawns.has(light)) lawns.set(light, grass(light));
    ctx.drawImage(lawns.get(light)(), -MAX_WING, GRASS.y);
}

/** It lies in the hollows, in dots, and it moves. */
const mist = painted(200, 14, (ctx) => {
    for (let y = 0; y < 14; y++) for (let x = 0; x < 200; x++) {
        const thick = Math.sin((x / 200) * Math.PI) * (1 - Math.abs(y - 8) / 7);
        if (thick > 0.72 ? inRaster(x, y) : thick > 0.2 && inRaster(x, y + (x >> 5), 4)) box(ctx, [6, 6, 7], x, y, 1, 1);
    }
});
function drawMist(ctx, much, time) {
    const banks = [[-60, 122, 3], [90, 128, -2], [230, 121, 4], [380, 127, -3], [10, 134, 2]];
    banks.slice(0, Math.ceil(much * banks.length)).forEach(([x, y, drift]) => {
        const at = (((x + Math.floor(time * drift) + 200) % 620) + 620) % 620 - 310;
        ctx.drawImage(mist(), Math.round(at), y + Math.round((1 - much) * -6));
    });
}

const KEG = { w: 26, h: 27 };
/** From last night. It rings like a bell, because there is nothing left in it. */
const keg = (light) => painted(KEG.w + 2, KEG.h + 2, (ctx) => {
    const c = (tone) => litStyle(rgb(tone), light);
    for (let y = 0; y < KEG.h; y++) {
        const half = Math.round(10 + Math.sin(((y + 1) / KEG.h) * Math.PI) * 3);
        box(ctx, '#000000', 14 - half - 1, y + 1, half * 2 + 2, 1);
        if (!y || y === KEG.h - 1) continue;
        for (let dx = -half; dx < half; dx++) box(ctx, c((dx + 40) % 5 === 0 ? [2, 1, 0] : dx < -half * 0.4 ? [6, 4, 1] : dx > half * 0.5 ? [3, 1, 0] : [5, 2, 0]), 14 + dx, y + 1, 1, 1);
        if ([4, 5, 20, 21].includes(y)) box(ctx, c([5, 5, 6]), 14 - half, y + 1, half * 2, 1);
        if ([6, 22].includes(y)) box(ctx, c([2, 2, 3]), 14 - half, y + 1, half * 2, 1);
    }
    box(ctx, '#000000', 4, 1, 20, 3);
    box(ctx, c([6, 4, 1]), 5, 2, 18, 1);
    grain(ctx, 6, 2, 16, 1, [[7, 5, 2], [4, 2, 0]], 1);
    box(ctx, '#000000', 11, 12, 6, 6);
    box(ctx, c([7, 5, 0]), 12, 13, 4, 4); // the hole of the tap
    box(ctx, '#000000', 13, 14, 2, 2);
});
const kegs = new Map();
function drawKeg(ctx, light, since) {
    if (!kegs.has(light)) kegs.set(light, keg(light));
    const jumps = since > 0 && since < 0.5 ? Math.round(Math.sin((since / 0.5) * Math.PI) * 5) : 0;
    ctx.drawImage(kegs.get(light)(), MEADOW.keg - 14, MEADOW.path + 14 - KEG.h - jumps);
    if (since < 0 || since > 0.45) return;
    for (let i = 0; i < 12; i++) { // it can be seen as far as it can be heard
        const angle = (i / 12) * Math.PI * 2;
        const r = 14 + Math.floor(since * 12) * 7;
        box(ctx, i % 2 ? [7, 7, 7] : [7, 6, 1], Math.round(MEADOW.keg + Math.cos(angle) * r * 1.2), Math.round(MEADOW.path - 12 + Math.sin(angle) * r), 3, 2);
    }
}

const HAT = [
    '..w.w.w.........', '.wwtwtw.........', '..wtttw.........', '..kttk..........', '...kttkkkkkk....', '...kkgggggggk...', '....kgggggggk...', '....kgggggggk...', '....kyyyyyyyk...',
    '....kaaaaaaak...', '.kkkGGGGGGGGGkkk', 'kGGGGGGGGGGGGGGk', '.kkkkkkkkkkkkkk.'
];
const HAT_COLOURS = { k: '#000000', w: rgb([7, 7, 5]), t: rgb([5, 3, 1]), g: rgb([0, 4, 1]), G: rgb([0, 2, 0]), y: rgb([7, 6, 1]), a: rgb([7, 4, 0]) };

function drawZ(ctx, x, y, time, n) {
    const age = (time * 0.4 + n * 0.37) % 1;
    ctx.font = age < 0.4 ? '6px monospace' : 'bold 8px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = rgb(age < 0.8 ? [7, 7, 7] : [5, 5, 6]);
    drawText(ctx, 'Z', Math.round(x + age * 8), Math.round(y - age * 15));
}

/** Somebody below a tablecloth, and then no longer. */
function drawSleeper(ctx, look, i, time, light) {
    const { x, y } = BEDS[i];
    const { pose, up, awake } = sleeperAt(time, i);
    if (!awake) {
        const breath = flip(time * 0.5 + i * 0.37, 1.4);
        const high = LIES_HIGHER[look] ?? 0;
        inLight(ctx, light, () => drawRunner(ctx, look, `back_${breath}`, x, y));
        drawCloth(ctx, x, y - 1 - high, light, { colour: CLOTHS[i % 3], breath });
        if (i % 3 !== 1) drawZ(ctx, x + 18, y - 12 - high, time, i);
        return;
    }
    if (up) drawCloth(ctx, x + 2, y - 26 - up, light, { colour: CLOTHS[i % 3] }); // it goes higher than they do
    else drawCape(ctx, x, y, light, time + i * 0.3);
    inLight(ctx, light, () => drawRunner(ctx, look, pose === 'dizzy' ? `dizzy_${flip(time + i * 0.4, 5)}` : pose, x, y - up));
}

/** What somebody says who is at (x, y), above their head. */
function drawWords(ctx, text, x, y) {
    const wide = textWidth(text, '6px monospace') + 5;
    bubble(ctx, text, Math.max(view.left + 4, Math.min(view.right - wide - 4, x - (wide >> 1))), y - 13, x);
}

/**
 * @param {object} scene time; looks: who has slept here; band: BrassBand; beer: GoldenBeer; he: the Actor of the master
 */
export function drawMeadow(ctx, { time, looks, band, beer, he, beat }) {
    const light = lightAt(time);
    const master = masterAt(time);
    const since = time - BOOM;

    drawFairground(ctx, time, () => drawGrass(ctx, light));
    drawMist(ctx, mistAt(time), time);
    inLight(ctx, light, () => {
        drawBandstand(ctx, () => band.draw(ctx, { beat: since > 0 ? beat : null }));
        drawCowFront(ctx, MEADOW.cow, MEADOW.path - 3, time, { mood: since > 0 && since < 1 ? 'moos' : 'chews', swing: since > 0 ? Math.sin(time * 14) : 0 });
        if (cowHasHat(time)) stamp(ctx, HAT, MEADOW.cow + 18, MEADOW.path - 3 - 77 + flip(time, 0.8), HAT_COLOURS);
        if (view.wing > 34) drawResting(ctx, time, light);
    });
    drawKeg(ctx, light, since);
    inLight(ctx, light, () => he.draw(ctx, master.x, MEADOW.path + (master.x > MEADOW.cow ? Math.min(12, Math.round((master.x - MEADOW.cow) / 5)) : 0)));
    if (since < 0) for (const [x, y, n] of [[270, 76, 1], [231, 78, 4], [300, 77, 7]]) drawZ(ctx, x, y, time, n); // the band
    drawTable(ctx, time);
    beer.draw(ctx, time);

    const order = BEDS.map((bed, i) => i).slice(0, looks.length).sort((a, b) => BEDS[a].y - BEDS[b].y);
    order.forEach((i) => drawSleeper(ctx, looks[i], i, time, light));

    const hen = henAt(time);
    const bed = BEDS[0];
    const lies = sleeperAt(time, 0).awake ? 0 : 15 + (LIES_HIGHER[looks[0]] ?? 0);
    const [hx, hy] = [bed.x - 10 + (since > 0 ? Math.round(since * 20) : 0), bed.y - lies - hen.up];
    drawTheHen(ctx, hx, hy, { kind: hen.kind });
    if (hen.says) drawWords(ctx, hen.says, hx + 6, hy - 13);
    const words = wordsAt(time);
    if (words) drawWords(ctx, words[3], master.x + 6, MEADOW.path - 38);
}

/** The fire brigade has carried them all here. One of the two has made it as far as the barrow. */
function drawResting(ctx, time, light) {
    const x = view.left + 30;
    drawBarrow(ctx, x + 22, 170, light, 0, 2);
    drawFolk(ctx, BRIGADE, `sleep_${flip(time, 0.8)}`, x - 6, 171);
    if (time < BOOM) drawZ(ctx, x + 14, 158, time, 2);
}
