import { inLight } from '../../../render/light.js';
import { plate } from '../../../render/plate.js';
import { castShadow } from '../../../render/raster.js';
import { box, grain, grainAt } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { getLook } from '../../../shared/athlete/looks.js';
import { bubble } from '../../../shared/trickArt.js';
import { dithered } from '../../../shared/fair/backdrop.js';
import { drawRunner } from '../../../shared/fair/folk.js';
import { GROUND, disc, drawBirch, drawPost, lettering } from '../stalls.js';
import { drawAngelComes, drawThrone } from './heavenView.js';
import { PANEL, drawPanel } from './panel.js';
import { COVER, SPOTS } from './spots.js';

// The pit stop from close up: two kilometres over the meadow, a door with two eyes in it, and what one does then.

const { x: X, y: Y, w: W, h: H } = PANEL;
const flip = (time, pace) => Math.floor(time * pace) % 2;
const FLOOR = Y + 108;          // where one runs
const FAR = 760;                // px over the meadow
const HOUSE = { w: 54, h: 86 };
const POSTS = [90, 260, 430, 600]; // each of them says the same

const field = plate(W, H, (ctx) => {
    for (let y = 0; y < 72; y++) for (let x = 0; x < W; x++) box(ctx, dithered(x, y, y / 74) ? [3, 5, 7] : [2, 3, 6], x, y, 1, 1);
    for (let i = 0; i < 26; i++) ctx.lamp(() => box(ctx, i % 4 ? [5, 5, 7] : '#FFFFFF', Math.floor(grainAt(i, 3) * W), Math.floor(grainAt(i, 5) * 46), 1, 1));
    for (let x = 0; x < W; x++) { const h = 64 + Math.round(Math.sin(x * 0.03) * 5 + Math.sin(x * 0.011 + 2) * 6); box(ctx, [1, 3, 2], x, h, 1, 40); }
    for (let i = 0; i < 9; i++) ctx.lamp(() => box(ctx, [[7, 6, 1], [7, 2, 1], [2, 6, 2]][i % 3], 4 + i * 5, 58 - Math.round(Math.sin((i / 8) * Math.PI) * 5), 2, 2)); // that is where the fair is
    box(ctx, [2, 4, 1], 0, 84, W, H - 84);
    for (let y = 84; y < H; y += 1) for (let x = 0; x < W; x++) if (dithered(x, y, (y - 84) / 60)) box(ctx, [2, 5, 1], x, y, 1, 1);
    box(ctx, [5, 4, 2], 0, 104, W, 9); // a path; so somebody has been here before
    for (let i = 0; i < 50; i++) box(ctx, i % 2 ? [6, 5, 3] : [4, 3, 1], Math.floor(grainAt(i, 7) * W), 104 + Math.floor(grainAt(i, 9) * 9), 2, 1);
});
const house = plate(HOUSE.w + 12, HOUSE.h, (ctx) => {
    for (let i = 0; i < 12; i++) { box(ctx, '#000000', 5 - (i >> 1), 4 + i, HOUSE.w + 2 + (i >> 1) * 2, 1); if (i) box(ctx, i % 4 === 3 ? [4, 1, 0] : [6, 2, 1], 6 - (i >> 1), 4 + i, HOUSE.w + (i >> 1) * 2, 1); }
    box(ctx, '#000000', 6, 15, HOUSE.w, HOUSE.h - 15); box(ctx, [5, 3, 1], 7, 16, HOUSE.w - 2, HOUSE.h - 16);
    for (let x = 7; x < HOUSE.w + 5; x += 9) box(ctx, [3, 1, 0], x, 16, 1, HOUSE.h - 16);
    grain(ctx, 7, 18, HOUSE.w - 2, HOUSE.h - 20, [[6, 4, 2], [4, 2, 0]], 5);
    lettering(ctx, 'WC', 33, 25, [7, 7, 7], { font: 'bold 8px monospace' });
});
const door = plate(36, 58, (ctx) => {
    box(ctx, '#000000', 0, 0, 36, 58); box(ctx, [6, 4, 2], 1, 1, 34, 56); for (const x of [9, 18, 27]) box(ctx, [4, 2, 1], x, 1, 1, 56);
    for (const y of [28, 48]) { box(ctx, '#000000', 1, y, 34, 5); box(ctx, [5, 3, 1], 1, y + 1, 34, 3); }
    for (const [x, y, w] of [[9, 8, 7], [20, 8, 7], [8, 9, 20], [8, 10, 20], [8, 11, 20], [8, 12, 20], [9, 13, 18], [10, 14, 16], [11, 15, 14], [12, 16, 12], [13, 17, 10], [14, 18, 8], [15, 19, 6], [16, 20, 4], [17, 21, 2]]) ctx.lamp(() => box(ctx, '#000000', x, y, w, 1)); // the heart, and it is dark in there
    box(ctx, '#000000', 30, 31, 4, 5); box(ctx, [7, 6, 1], 31, 32, 2, 3);
});

/** The meadow; `at` px of it are behind the runner. */
function drawField(ctx, run, rules, at, time, light) {
    const mx = (x, slow = 1) => Math.round(X + 62 + (x - at) * slow);
    const shift = FLOOR - GROUND;
    const ahead = (x) => x > X - 60 && x < X + W + 60;
    disc(ctx, '#000000', X + 178, Y + 18, 12); disc(ctx, [7, 7, 5], X + 178, Y + 18, 11); for (const [dx, dy] of [[-4, -3], [3, 2], [-2, 5]]) disc(ctx, [6, 6, 4], X + 178 + dx, Y + 18 + dy, 2);
    ctx.save();
    ctx.translate(0, shift - 14);
    for (const x of [30, 190, 330, 520, 700]) if (ahead(mx(x, 0.6))) drawBirch(ctx, mx(x, 0.6), { light });
    ctx.translate(0, 12);
    for (const x of POSTS) if (ahead(mx(x))) drawPost(ctx, mx(x), 'WC 2 KM', { light });
    ctx.restore();
    const hedgehog = Math.round(mx(340 + time * 9)); // it is in no hurry
    if (ahead(hedgehog)) { box(ctx, '#000000', hedgehog - 5, FLOOR - 7, 11, 6); box(ctx, [3, 2, 1], hedgehog - 4, FLOOR - 6, 7, 4); for (let i = 0; i < 4; i++) box(ctx, [5, 4, 2], hedgehog - 4 + i * 2, FLOOR - 7, 1, 2); box(ctx, [6, 4, 3], hedgehog + 3, FLOOR - 4, 4, 2); box(ctx, '#000000', hedgehog + 6, FLOOR - 4, 1, 1); box(ctx, '#000000', hedgehog - 3 + flip(time, 6), FLOOR - 1, 2, 1); }
    const hx = mx(FAR + 54);
    if (ahead(hx - 20)) {
        const rattles = rules.phase === 'DOOR' && rules.age < 0.42 ? flip(time, 22) * 2 - 1 : 0;
        const [left, top] = [hx - 33, FLOOR - HOUSE.h + 1];
        ctx.drawImage(house(light), left, top);
        ctx.drawImage(door(light), left + 15 + rattles, top + 28);
        if (rules.phase === 'DOOR' && rules.age > 0.36) { // somebody has been in there since four
            const blinks = Math.floor(time * 6) % 9 === 0;
            for (const dx of [11, 20]) { box(ctx, '#FFFFFF', left + 15 + dx, top + 28 + 10 + (blinks ? 2 : 0), 5, blinks ? 1 : 5); if (!blinks) box(ctx, '#000000', left + 15 + dx, top + 28 + 12, 2, 2); }
        }
    }
}

function drawRunning(ctx, run, rules, time, light) {
    const door = rules.phase === 'DOOR';
    const at = door ? FAR : Math.round(rules.way * FAR);
    ctx.drawImage(field(light), X, Y);
    drawField(ctx, run, rules, at, time, light);
    const x = X + 62;
    const pose = door ? (rules.age < 0.42 ? `pinch_${Math.floor(time * 14) % 4}` : `squirm_${flip(time, 7)}`) : `pinch_${Math.floor(at / 13) % 4}`;
    const knocks = door && rules.age < 0.42 ? 8 : 0;
    castShadow(ctx, x + knocks, FLOOR - 1);
    inLight(ctx, light, () => drawRunner(ctx, run.player.look, pose, x + knocks, FLOOR));
    if (!door) for (let i = 0; i < 4; i++) { const a = (at / 46 + i / 4) % 1; box(ctx, [6, 5, 3], Math.round(x - 11 - a * 26), Math.round(FLOOR - 1 - a * 8 + (i % 2) * 2), 2 + (i % 2), 2); }
    for (let i = 0; i < 3; i++) { const a = (time * 2.4 + i / 3) % 1; box(ctx, [4, 6, 7], Math.round(x + knocks - 8 - a * 12), Math.round(FLOOR - 36 + (i - 1) * 4 - Math.sin(a * Math.PI) * 5 + a * 7), 2, 1); }
    if (door && rules.age > 0.36) bubble(ctx, 'OCCUPIED!', X + 100, Y + 4, 60, '#000000');
    if (door && rules.age > 0.8) { box(ctx, '#000000', x - 6, FLOOR - 66, 13, 14); box(ctx, [7, 6, 1], x - 5, FLOOR - 65, 11, 12); lettering(ctx, '!', x + 1, FLOOR - 55, '#000000'); }
}

/** The wheat beer, on its way back: how much of it is still in there. */
function drawRest(ctx, rules) {
    const [x, y] = [X + 8, Y + 14];
    const half = (i) => (i > 27 ? 5 : i > 19 ? 3 : 6 - Math.round(Math.abs(i - 8) * 0.12));
    for (let i = -1; i <= 30; i++) box(ctx, '#000000', x + 6 - half(i) - 1, y + i, half(i) * 2 + 3, 1);
    for (let i = 0; i < 30; i++) box(ctx, i >= 28 ? [6, 7, 7] : i / 28 >= 1 - rules.left * 0.95 ? [7, 6, 1] : [3, 4, 5], x + 6 - half(i), y + i, half(i) * 2 + 1, 1);
    for (let n = 0; n < 4; n++) { // it runs, and the longer it does the better
        const on = rules.rush * 4 > n;
        for (let d = 0; d < 3; d++) for (const side of [0, 1]) box(ctx, on ? [7, 6, 1] : [2, 2, 3], x - 4 + n * 6 + d, y + 35 + (side ? 4 - d : d), 2, 1);
    }
}

function drawHiding(ctx, run, rules, time, light) {
    const spot = SPOTS[rules.place];
    const { guard, stunned, flows, ends } = rules;
    const { cover = COVER } = spot;
    ctx.drawImage(spot.behind(light), X, Y);
    spot.guard(ctx, rules, time, light);
    // only the hat; and if somebody comes, not even that. Whoever is caught stands up, and so does whoever is done
    const look = getLook(run.player.look);
    const bare = look.hat ? 0 : look.style === 'bald' ? 8 : 2; // whoever has nothing on their head shows a little more of it
    const up = stunned > 0 ? 17 : ends !== null ? 14 : (flows ? flip(time, 5) : guard.does === 'away' ? 0 : -9) + bare;
    ctx.save();
    ctx.beginPath();
    ctx.rect(X, Y, W, cover + 7);
    ctx.clip();
    inLight(ctx, light, () => drawFrontFigure(ctx, look, X + spot.hatX, Y + cover + 68 - up, {
        time, level: 'mouth', eyes: stunned > 0 ? 'wide' : ends !== null ? 'mug' : 'chase', mouth: stunned > 0 ? 'oh' : ends !== null ? 'yodel' : 'flat', flush: stunned > 0 ? 3 : 0, sweat: stunned > 0, shadow: false
    }));
    ctx.restore();
    spot.front(ctx, rules, time, light);
    drawRest(ctx, rules);
    if (guard.does === 'comes') { box(ctx, '#000000', X + W - 17, Y + 5, 13, 14); box(ctx, '#FFFFFF', X + W - 16, Y + 6, 11, 12); lettering(ctx, '?', X + W - 10, Y + 16, '#000000'); }
    if (guard.does === 'looks' && !stunned) { box(ctx, '#000000', X + W - 17, Y + 5, 13, 14); box(ctx, [7, 1, 0], X + W - 16, Y + 6, 11, 12); lettering(ctx, '!', X + W - 10, Y + 16, '#FFFFFF'); }
}

/** Paints one of the pictures before it is needed; false if there is none left. */
export function prepareLoo(n, light) {
    const all = [field, house, door, ...Object.values(SPOTS).map(({ behind }) => behind)];
    all[n]?.(light);
    return n < all.length;
}

/** `run` is a FairRun with somebody who has turned off. */
export function drawLoo(ctx, run, { time, lamps, light }) {
    const { rules } = run.runner.station;
    const hides = rules.phase === 'SPOT';
    const { phase } = rules;
    if (phase === 'ANGEL' || phase === 'THRONE') {
        drawPanel(ctx, { picture: () => field(light), age: phase === 'ANGEL' ? rules.age : 1, time, lamps, clipped: () => (phase === 'ANGEL' ? drawAngelComes(ctx, run, rules, field, { time, light }) : drawThrone(ctx, run, rules, { time })) });
        return;
    }
    drawPanel(ctx, { picture: () => (hides ? SPOTS[rules.place].behind(light) : field(light)), age: rules.phase === 'SPRINT' ? rules.age : 1, time, lamps, clipped: () => (hides ? drawHiding : drawRunning)(ctx, run, rules, time, light) });
}
