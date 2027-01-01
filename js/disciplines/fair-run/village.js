import { inLight, litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { FEET } from '../../shared/athlete/frontPixels.js';
import { CLARA_LOOK, GRANDPA_LOOK, HOST_LOOK, WAITRESS_LOOK } from '../../shared/athlete/looks.js';
import { bus } from '../../shared/athlete/rituals/props.js';
import { GUESTS, drawFolk, idlePose } from '../../shared/fair/folk.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { GROUND, lettering } from './stalls.js';
import { QUEUE } from './stations/Wheat.js';
import { LANE } from './things.js';

// What the village has put up for whoever runs, besides the fair itself: words of comfort over the way, a stop at which nothing stops, a tape at
// the line, and those who have got up for it. Nothing of this is in anybody's way, and no time depends on it.

// --- Who is where -----------------------------------------------------------------------------------------------------------

const FARMER = GUESTS.find(({ id }) => id === 'g_farmer'); // he has to stay with his tractor: the light is on
const STROLLS = GUESTS.filter((look) => look !== FARMER);
const PLACES = { table: 2, drunks: 2, sleeper: 1 };
const casts = new WeakMap();

/**
 * Everybody of the first row gets a place along the way, one after the other: so that nobody is at a barrel and asleep in the dust a few steps further on.
 * @returns {{at: Map<object, object[]>, queue: object[], crowd: object[]}} looks: for a prop or an obstacle, before the wheat beer, and behind the line
 */
export function castOf(course, way) {
    if (!casts.has(way)) {
        const wheat = { x: course.station('wheat').x, needs: QUEUE };
        const crowd = { x: course.length, needs: CROWD.filter((one) => one === null).length };
        const all = [...course.props.map((one) => ({ one, x: one.x, needs: PLACES[one.what] })), ...way.map((one) => ({ one, x: one.x, needs: PLACES[one.kind] })), wheat, crowd];
        let n = 0;
        for (const place of all.filter(({ needs }) => needs).sort((a, b) => a.x - b.x)) place.who = Array.from({ length: place.needs }, () => STROLLS[n++ % STROLLS.length]);
        casts.set(way, { at: new Map(all.filter(({ one, who }) => one && who).map(({ one, who }) => [one, who])), queue: wheat.who, crowd: crowd.who });
    }
    return casts.get(way);
}

const flip = (time, pace) => Math.floor(time * pace) % 2;
const chest = LANE - 21;        // y of the tape: chest-high for whoever is of average height

// --- Over the way -------------------------------------------------------------------------------------------------------

/** How far it is, as the village sees it: [of the whole way, what it says]. */
const COMFORT = [[0.5, 'HALFWAY'], [0.7, 'NOT YET'], [0.88, 'STILL 2 KM']];
/** In the middle between two poles, for there the string of lamps hangs lowest: [{ x, text }], x on the way. */
export const bannersOf = ({ poles, length }) => COMFORT.map(([part, text]) => {
    const middles = poles.slice(0, -1).map((x, i) => (x + poles[i + 1]) / 2).filter((x) => x > 0 && x < length - 200);
    return { text, x: Math.round(middles.reduce((best, x) => (Math.abs(x - length * part) < Math.abs(best - length * part) ? x : best))) };
});
export function drawBanner(ctx, x, text, { light, time }) {
    const c = (tone) => litStyle(rgb(tone), light);
    const w = text.length * 6 + 10;
    const [left, top] = [x - (w >> 1), GROUND - 71 + flip(time + x, 1)];
    for (const dx of [4, w - 5]) box(ctx, c([5, 4, 3]), left + dx, top - 7, 1, 8);
    box(ctx, '#000000', left - 1, top - 1, w + 2, 15);
    box(ctx, c([7, 7, 6]), left, top, w, 13);
    for (let i = 0; i < w; i += 6) box(ctx, c([1, 3, 6]), left + i, top + 11, 3, 2);
    lettering(ctx, text, x + 1, top + 9, c([1, 1, 3]));
}

// --- The stop -------------------------------------------------------------------------------------------------------------------

/** As wide as a birch, and in the place of one: the way has not become any longer. `near`: px that the runner is past it, below 0 before. */
export function drawStop(ctx, x, { light, time, past = -Infinity, alois = false }) {
    const c = (tone) => litStyle(rgb(tone), light);
    if (past > -170 && past < 210) { // it comes from behind, and it is faster than anybody
        ctx.save();
        ctx.translate(0, GROUND - 1 - FEET);
        inLight(ctx, light, () => bus(ctx, Math.round(x - 250 + (past + 170) * 2.1), time));
        ctx.restore();
    }
    box(ctx, '#000000', x + 13, GROUND - 62, 5, 62); box(ctx, c([5, 5, 6]), x + 14, GROUND - 61, 3, 61);
    box(ctx, '#000000', x + 1, GROUND - 74, 29, 30); box(ctx, c([7, 6, 1]), x + 2, GROUND - 73, 27, 28);
    box(ctx, c([1, 4, 1]), x + 4, GROUND - 71, 23, 24);
    for (const [text, dy, tone] of [['NEXT', 8, [7, 7, 6]], ['BUS', 15, [7, 7, 6]], ['1962', 22, [7, 6, 1]]]) lettering(ctx, text, x + 16, GROUND - 72 + dy, c(tone), { font: '6px monospace' });
    if (alois && Math.abs(past) < 110) bubble(ctx, past < 0 ? 'IS IT COMING?' : 'NEXT TIME.', x - 14, GROUND - 90, x + 15);
}

// --- The line ----------------------------------------------------------------------------------------------------------------------

const CROWD = [null, null, HOST_LOOK, null, WAITRESS_LOOK, null, null, GRANDPA_LOOK, null]; // null: whoever of the first row has not been met for the longest time
const FENCE = { from: 62, apart: 27 };   // px behind the line

/** Those who have got up, behind a fence; `cheers`: somebody is coming. Grandpa has got up as well, but only as far as his feet are concerned. */
export function drawWelcome(ctx, line, { light, time, cheers, crowd }) {
    const rest = [...crowd];
    inLight(ctx, light, () => CROWD.map((look) => look ?? rest.shift()).forEach((look, i) => {
        const asleep = look === GRANDPA_LOOK;
        const up = cheers && !asleep ? flip(time + i * 0.23, 5) * 2 : 0;
        drawFolk(ctx, look, asleep ? 'stand_1' : idlePose(i, time, cheers ? 'cheers' : 'waits'), line + FENCE.from + 14 + i * FENCE.apart, GROUND + 1 - up, { flip: true });
    }));
    const c = (tone) => litStyle(rgb(tone), light);
    const [x, w] = [line + FENCE.from, FENCE.apart * CROWD.length];
    for (let dx = 0; dx <= w; dx += FENCE.apart * 1.5) { box(ctx, '#000000', x + Math.round(dx) - 1, GROUND - 14, 5, 18); box(ctx, c([5, 3, 1]), x + Math.round(dx), GROUND - 13, 3, 16); }
    box(ctx, '#000000', x - 2, GROUND - 12, w + 6, 10); box(ctx, c([2, 2, 2]), x - 1, GROUND - 11, w + 4, 8); box(ctx, c([5, 3, 1]), x - 1, GROUND - 11, w + 4, 1);
    lettering(ctx, 'BREAKFAST IS BEER', x + 176, GROUND - 4, c([6, 6, 6]), { font: '6px monospace' });
}

/** Clara has the time. She has it from everybody, and to a hundredth, and nobody has ever asked her for it. */
export function drawClock(ctx, line, { light, time, arrived }) {
    inLight(ctx, light, () => drawFolk(ctx, CLARA_LOOK, arrived ? `hold_${flip(time, 2)}` : 'stand_0', line + 37, GROUND + 3, { flip: true }));
    const c = (tone) => litStyle(rgb(tone), light);
    const [x, y] = arrived ? [line + 26, GROUND - 17] : [line + 33, GROUND - 13];
    box(ctx, '#000000', x - 3, y - 4, 7, 8); box(ctx, c([7, 6, 1]), x - 2, y - 3, 5, 6); box(ctx, c([7, 7, 7]), x - 1, y - 2, 3, 4); box(ctx, '#000000', x + (arrived ? 0 : flip(time, 4)), y - 1, 1, 2);
}

/** She has come down from the church tower for this. `since`: s that somebody has been over the line, or null. */
export function drawArchHen(ctx, line, { light, time, since }) {
    const excited = since !== null && since < 1.6;
    const up = excited ? Math.round(Math.abs(Math.sin(since * 7)) * 7) : 0;
    inLight(ctx, light, () => drawTheHen(ctx, line - 2, GROUND - 109 - up, { kind: excited ? 'flutters' : flip(time, 0.6) ? 'stands' : 'sits', left: true }));
}

/** At either end of the line, so that the tape is at the chest of whoever is on it: [px beside the line, y of the ground]. */
const POSTS = [[20, GROUND + 5], [6, 184]];
const drawPostOf = (ctx, x, y, c) => { box(ctx, '#000000', x - 2, y - 26, 5, 27); box(ctx, c([7, 7, 7]), x - 1, y - 25, 3, 25); for (let i = 0; i < 25; i += 8) box(ctx, c([1, 3, 6]), x - 1, y - 25 + i, 3, 4); };
const ribbon = (ctx, x, y, i, c) => { box(ctx, '#000000', x, y - 1, 2, 6); box(ctx, c(Math.floor(i / 5) % 2 ? [7, 7, 7] : [7, 0, 1]), x, y, 2, 4); };

/**
 * The tape across the line: [[y, draw]], those in front come later. It holds until somebody runs into it, goes along with them for a moment, and lies in the dust after that.
 * `since`: s since that, or null; `x`: where the runner is by then.
 */
export function tapeParts(ctx, line, { light, time, since, x }) {
    const c = (tone) => litStyle(rgb(tone), light);
    const [[bx, by], [fx, fy]] = POSTS.map(([dx, y]) => [line + dx, y]);
    const parts = [[by, () => drawPostOf(ctx, bx, by, c)], [fy, () => drawPostOf(ctx, fx, fy, c)]];
    const from = [bx, by - 22];
    const to = [fx, fy - 22];
    const steps = Math.abs(to[1] - from[1]);
    if (since === null) {
        const at = (i) => Math.round(from[0] + ((to[0] - from[0]) * i) / steps - Math.sin((i / steps) * Math.PI) * (2 + flip(time, 5)));
        parts.push([LANE - 1, () => { // first the edge of all of it, then the stripes: it comes towards us
            for (let i = 0; i <= steps; i++) box(ctx, '#000000', at(i) - 1, from[1] + i - 1, 6, 3);
            for (let i = 0; i <= steps; i++) box(ctx, c(Math.floor(i / 4) % 2 ? [7, 7, 7] : [7, 0, 1]), at(i), from[1] + i, 4, 1);
        }]);
        return parts;
    }
    const falls = Math.max(0, Math.min(1, (since - 0.5) / 0.4));
    if (falls < 1) parts.push([LANE + 1, () => { // round the chest, and two ends that would like to stay where they were
        const y = Math.round(chest + falls * falls * 19);
        box(ctx, '#000000', x - 5, y - 1, 11, 6); for (let i = 0; i < 9; i++) box(ctx, c(i % 6 < 3 ? [7, 0, 1] : [7, 7, 7]), x - 4 + i, y, 1, 4);
        for (const side of [-1, 1]) for (let i = 0; i < 24; i++) ribbon(ctx, x - 6 - i, y + Math.round(Math.sin(since * 14 - i * 0.45 + side) * (1 + i * 0.16) + side * i * 0.22 * (1 - falls)), i, c);
    }]);
    else parts.push([LANE - 6, () => { for (let i = 0; i < 38; i++) box(ctx, c(Math.floor(i / 5) % 2 ? [7, 7, 7] : [7, 0, 1]), x - 34 + i, LANE + 1 + Math.round(Math.sin(i * 0.5) * 2), 1, 2); }]);
    for (const [px, py] of [from, to]) parts.push([py + 26, () => { for (let i = 0; i < 9; i++) ribbon(ctx, px + 1 + i, py + i + flip(time + i * 0.1, 6), i, c); }]); // what is left of it at either end
    return parts;
}
