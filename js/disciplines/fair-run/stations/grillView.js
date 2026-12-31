import { box } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { getLook } from '../../../shared/athlete/looks.js';
import { COOK } from '../../../shared/fair/folk.js';
import { lettering } from '../stalls.js';
import { TRICKS } from '../tricks.js';
import { HOT } from './Grill.js';
import { FEET, PANEL, ball, boards, drawPanel, inside, shelf, valance } from './panel.js';

// The sausage stand: the fire behind, the cook at the other end of half a metre, and a thermometer that nobody asked for.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const COUNTER = PANEL.y + PANEL.h - 16;
const LONG = { short: 46, long: 92 };   // px
const MEAT = { fat: [7, 4, 2], skin: [5, 2, 1], dark: [3, 1, 0] };

const booth = inside((ctx) => {
    boards(ctx, [[3, 1, 0], [5, 3, 1]], 12);
    shelf(ctx, 36, 12, (c, x, y, n) => { // mustard, and the other mustard
        box(c, '#000000', x - 4, y - 13, 9, 13);
        box(c, [[7, 6, 1], [6, 1, 0], [7, 5, 0]][n % 3], x - 3, y - 11, 7, 11);
        box(c, '#FFFFFF', x - 3, y - 7, 7, 3);
        box(c, [4, 4, 4], x - 1, y - 14, 3, 3);
    }, { from: 14, to: 120 });
    for (let i = 0; i < 6; i++) { // what hangs from the ceiling
        const x = 132 + i * 11;
        box(ctx, [6, 6, 6], x, 8, 1, 12);
        for (let k = 0; k < 14; k++) { const half = k < 2 || k > 11 ? 1 : 2; box(ctx, '#000000', x - half - 1, 19 + k, half * 2 + 3, 1); box(ctx, k % 5 ? [5, 1, 1] : [6, 3, 2], x - half, 19 + k, half * 2 + 1, 1); }
    }
    valance(ctx, [[6, 1, 1], [7, 7, 7]]);
    // the grate: embers below, iron on top
    box(ctx, '#000000', 60, 84, 128, 26);
    box(ctx, [2, 2, 2], 61, 85, 126, 24);
    for (let x = 62; x < 186; x++) for (let y = 88; y < 98; y++) if ((x * 7 + y * 13 + ((x * y) % 5)) % 6 < 4) box(ctx, [[7, 3, 0], [6, 1, 0], [7, 5, 1], [4, 0, 0]][(x * 3 + y * 5) % 4], x, y, 1, 1);
    for (let x = 62; x < 186; x += 4) box(ctx, [4, 4, 4], x, 85, 2, 2);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 14; k++) { const x = 68 + i * 20 + k; box(ctx, '#000000', x, 79 + (k < 2 || k > 11 ? 1 : 0), 1, 6); box(ctx, k % 4 === 1 ? MEAT.dark : MEAT.skin, x, 80 + (k < 2 || k > 11 ? 1 : 0), 1, 4); }
    box(ctx, '#000000', 0, PANEL.h - 16, PANEL.w, 16);
    box(ctx, [6, 4, 2], 0, PANEL.h - 15, PANEL.w, 4);
    for (let y = PANEL.h - 11; y < PANEL.h; y++) for (let x = 0; x < PANEL.w; x++) box(ctx, ((x >> 3) + ((y + 2) >> 3)) % 2 ? [6, 1, 1] : '#FFFFFF', x, y, 1, 1);
});

/** A sausage from (x, y) to the right, `long` px of what were `whole`; `bitten`: the left end has teeth marks. */
function drawSausage(ctx, x, y, long, { heat = 0, bitten = false, time = 0, bread = 26 } = {}) {
    if (long <= 0) return;
    const half = 5;
    const end = x + long;
    const bends = (px) => Math.round(Math.sin(((px - x) / 92) * Math.PI) * -3);
    const skin = heat > HOT && flip(time + 0.1, 6) ? [6, 2, 0] : MEAT.skin;
    for (let px = x; px < end; px++) {
        const from = px - x, to = end - 1 - px;
        const h = Math.min(half, to < 4 ? [2, 3, 4, 5][to] : half, bitten ? (from < 3 ? [2, 5, 4][from] : half) : from < 4 ? [2, 3, 4, 5][from] : half);
        const cy = y + bends(px);
        box(ctx, '#000000', px, cy - h - 1, 1, h * 2 + 3);
        box(ctx, bitten && from < 2 ? [7, 5, 4] : skin, px, cy - h, 1, h * 2 + 1);
        if (from > 2 || !bitten) { box(ctx, MEAT.fat, px, cy - h + 1, 1, 2); box(ctx, MEAT.dark, px, cy + h - 1, 1, 2); if ((px - x) % 13 > 9) box(ctx, MEAT.dark, px, cy - 2, 1, 4); }
    }
    box(ctx, '#000000', end, y + bends(end) - 1, 2, 2);
    const roll = Math.min(bread, long - 8); // the roll has never been long enough
    if (roll < 6) return;
    for (let i = 0; i < roll; i++) {
        const px = x + 6 + i;
        const h = Math.round(Math.sqrt(Math.max(0, 1 - ((i - roll / 2) / (roll / 2 + 0.5)) ** 2)) * 6);
        box(ctx, '#000000', px, y + bends(px), 1, 5 + h);
        box(ctx, [7, 5, 2], px, y + bends(px) + 1, 1, 3 + h);
        box(ctx, [5, 3, 0], px, y + bends(px) + 3 + h, 1, 1);
        if (i % 5 < 3) box(ctx, [7, 6, 0], px, y + bends(px) - 1 - (i % 5 === 1 ? 1 : 0), 1, 2); // mustard, sweet
    }
}

/** What comes off it: more and faster the hotter it is; `blown` to the right. */
function drawSteam(ctx, x, y, long, heat, time, blown) {
    const n = Math.round(heat * 9);
    for (let i = 0; i < n; i++) {
        const a = (time * (0.7 + heat * 0.5) + i * 0.382) % 1;
        const px = x + 6 + ((i * 29) % Math.max(8, long - 8)) + Math.sin(a * 7 + i) * 3 + (blown ? a * 26 : 0);
        const r = 1 + Math.round(a * 3);
        ball(ctx, a < 0.55 ? '#FFFFFF' : [6, 6, 6], px, y - 8 - a * (20 + heat * 14), r, a < 0.55 ? [6, 6, 6] : [5, 5, 5]);
    }
}

/** A thermometer from the pharmacy: it stands in the sausage. */
function drawDial(ctx, x, y, heat, time) {
    box(ctx, '#000000', x - 1, y + 8, 3, 13);
    box(ctx, [6, 6, 7], x, y + 8, 1, 13);
    ball(ctx, [7, 7, 6], x, y, 10);
    for (let i = 0; i <= 20; i++) {
        const v = i / 20;
        const a = Math.PI * (1 + v);
        box(ctx, v > HOT ? [7, 1, 0] : [1, 5, 1], Math.round(x + Math.cos(a) * 7.4) - 1, Math.round(y + 2 + Math.sin(a) * 7.4) - 1, 3, 3);
    }
    const a = Math.PI * (1 + Math.min(1, heat) + (heat > HOT ? Math.sin(time * 30) * 0.015 : 0));
    for (let i = 0; i < 7; i++) box(ctx, '#000000', Math.round(x + Math.cos(a) * i), Math.round(y + 2 + Math.sin(a) * i), i < 4 ? 2 : 1, i < 4 ? 2 : 1);
    ball(ctx, '#000000', x, y + 3, 1);
}

/** Both of them on a board, and which button brings which. */
function drawChoice(ctx, rules, time) {
    [['short', 'A', PANEL.y + 27, '1 WIENER'], ['long', 'B', PANEL.y + 59, 'HALF A METRE']].forEach(([kind, key, y, text], i) => {
        const x = PANEL.x + 80;
        const up = flip(time + i * 0.25, 2);
        const wide = (text.length * 5) + 6;
        const [tx, ty] = i ? [x + 6, y - 19] : [x + 58, y - 5];
        box(ctx, '#000000', x - 9, y + 5, 114, 6);
        box(ctx, [7, 5, 3], x - 8, y + 6, 112, 3);
        drawSausage(ctx, x + 6, y - up, LONG[kind], { bread: kind === 'short' ? 22 : 26 });
        ball(ctx, i ? [0, 5, 2] : [6, 0, 0], x - 5, y - 1, 6);
        lettering(ctx, key, x - 4, y + 2, '#FFFFFF');
        box(ctx, '#000000', tx, ty, wide, 9);
        lettering(ctx, text, tx + wide / 2, ty + 7, i ? [2, 7, 2] : [7, 5, 4], { font: 'bold 7px monospace' });
    });
}

/** `run` is a FairRun at this station. */
export function drawGrill(ctx, run, { time, lamps }) {
    const { rules } = run.runner.station;
    const look = getLook(run.player.look);
    drawPanel(ctx, { picture: booth, age: rules.age, time, lamps, clipped: () => {
        for (let i = 0; i < 9; i++) { // it crackles
            const a = (time * 0.9 + i * 0.37) % 1;
            box(ctx, a < 0.5 ? [7, 6, 1] : [7, 2, 0], PANEL.x + 66 + ((i * 47) % 116) + Math.round(Math.sin(a * 9 + i) * 2), PANEL.y + 86 - Math.round(a * 30), 1, 1);
        }
        const { kind, burnt, choking, chewing, blowing, heat } = rules;
        const long = kind ? Math.round(LONG[kind] * rules.left) : 0;
        const [ex, ey] = [PANEL.x + 37, FEET - 6];
        const pulls = rules.turbo && kind ? Math.max(0, Math.min(1, (rules.chosen - TRICKS.turbo.waits) / TRICKS.turbo.takes)) : 0; // everything that is not tied down
        const sucks = pulls > 0 && pulls < 1;
        const gone = pulls >= 1;
        const cookX = PANEL.x + 168 - Math.round(Math.sin(pulls * Math.PI * 0.85) * 22);
        // the cook holds the other end up with his fork
        ctx.save();
        ctx.beginPath();
        ctx.rect(PANEL.x, PANEL.y, PANEL.w, COUNTER - PANEL.y); // the rest of him is behind the counter
        ctx.clip();
        const cook = drawFrontFigure(ctx, COOK, cookX, FEET - 8, { time: time + 3, right: kind ? null : { x: 17, y: -15 }, free: kind ? { x: -23, y: 4 } : { x: -19, y: -15 }, eyes: burnt || choking || pulls > 0 ? 'wide' : 'mug', mouth: burnt || choking || pulls > 0 ? 'oh' : 'flat', bob: chewing > 0 || burnt > 0 ? flip(time, 9) : 0 });
        ctx.restore();
        const mood = choking > 0 ? 'choking' : 'normal';
        const face = sucks ? { eyes: 'strain', mouth: 'blow', puff: 5, gulp: { at: (time * 5) % 1 }, bob: flip(time, 16) } : gone ? { eyes: 'wide', mouth: 'flat', puff: 5 - Math.min(5, Math.round((rules.chosen - TRICKS.turbo.waits - TRICKS.turbo.takes) * 14)), bob: 0 } : {};
        const at = drawFrontFigure(ctx, look, ex, ey, {
            time, mood, bob: burnt > 0 ? flip(time, 14) * 3 : chewing > 0 ? flip(time, 10) : 0, puff: chewing > 0 ? 3 : blowing > 0 ? 2 : 0,
            right: kind ? { x: 21, y: 0 } : { x: 17, y: 12 }, free: burnt > 0 ? { x: -19, y: -4 - flip(time, 12) * 4 } : { x: -13, y: 21 }, sweat: burnt > 0 || choking > 0,
            eyes: burnt > 0 ? 'strain' : choking > 0 ? 'dizzy' : 'mug', mouth: burnt > 0 ? 'wail' : blowing > 0 || !kind ? 'blow' : chewing > 0 ? 'flat' : 'oh', belly: Math.round((1 - rules.left) * (kind === 'long' ? 6 : 2)), flush: burnt > 0 || choking > 0 ? 3 : 0, ...face
        });
        if (!kind) {
            drawChoice(ctx, rules, time);
            return;
        }
        const [mx, my] = [Math.round(at.mouth.x), Math.round(at.mouth.y)];
        const away = burnt > 0 || choking > 0 ? 13 : chewing > 0 ? 7 : 6;
        const [sx, sy] = [mx + away, my + 2];
        if (sucks) for (let i = 0; i < 22; i++) { // mustard, napkins, and somebody's hat
            const t = (time * 2.4 + i / 22) % 1;
            const [fx, fy] = [mx + 128 - (i % 6) * 8, PANEL.y + 8 + ((i * 31) % 96)];
            box(ctx, [[7, 6, 1], '#FFFFFF', [6, 1, 1], [5, 6, 7]][i % 4], Math.round(fx + (mx + 5 - fx) * t), Math.round(fy + (my + 1 - fy) * t * t), i % 4 === 3 ? 12 : 3, i % 4 === 3 ? 1 : 2);
        }
        drawSausage(ctx, sx, sy, long, { heat, bitten: rules.eaten > 0, time });
        const tip = cook.hand ?? { x: cookX - 23, y: PANEL.y + 70 };
        if (sx + long > tip.x - 46 && long > 0) { // his fork
            const [fx, fy] = [Math.min(sx + long - 5, tip.x), sy + 2];
            for (let i = 0; i <= 12; i++) box(ctx, i < 4 ? [6, 6, 7] : [4, 2, 1], Math.round(fx + ((tip.x - fx) * i) / 12), Math.round(fy + ((tip.y - fy) * i) / 12), 2, 2);
        }
        if (at.right && long > 14 && !sucks) { // four fingers round the roll
            const [hx, hy] = [Math.min(sx + 14, sx + long - 6), sy + 5];
            box(ctx, '#000000', hx - 5, hy - 1, 12, 7);
            box(ctx, look.skin.base, hx - 4, hy, 10, 5);
            for (const d of [-1, 2]) box(ctx, look.skin.shade, hx + d, hy, 1, 4);
        }
        if (long > 0) {
            drawSteam(ctx, sx, sy, long, heat, time, blowing > 0);
            drawDial(ctx, sx + Math.max(18, Math.min(36, long - 12)), sy - 25, heat, time);
            if (rules.prompt) for (const [dx, dy, w, h] of [[-2, -8, 14, 2], [-2, 7, 14, 2], [-3, -7, 2, 15], [11, -7, 2, 15]]) box(ctx, flip(time, 16) ? '#FFFFFF' : [7, 6, 1], sx + dx, sy + dy, w, h); // this piece, and now
        }
        if (blowing > 0) for (let i = 0; i < 4; i++) { const a = (1 - blowing / 0.16) * 0.7 + i * 0.12; box(ctx, i % 2 ? '#FFFFFF' : [5, 6, 7], Math.round(mx + 5 + a * 34), my - 8 + i * 4, 7, 1); }
        if (rules.row > 1 && !rules.busy) { // getting into it
            const [tx, ty] = [PANEL.x + 78, PANEL.y + 34];
            box(ctx, '#000000', tx - 27, ty - 9, 55, 13);
            box(ctx, [2, 1, 0], tx - 26, ty - 8, 53, 11);
            lettering(ctx, `MJAM x${rules.row}`, tx + 1, ty, chewing > 0 && rules.chews - chewing < 0.06 ? '#FFFFFF' : [7, 6, 1]);
        }
        if (burnt > 0) { // tongue out, and steam where it can get out
            box(ctx, '#000000', mx - 2, my + 1, 6, 9); box(ctx, [7, 1, 2], mx - 1, my + 1, 4, 8);
            for (const dir of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (time * 3 + i / 4) % 1; ball(ctx, '#FFFFFF', mx + dir * (12 + a * 18), my - 12 - a * 5, 1 + Math.round(a * 2), [6, 6, 6]); }
        }
        if (chewing > 0) for (let i = 0; i < 4; i++) { const a = 1 - chewing / rules.chews; box(ctx, i % 2 ? MEAT.skin : [7, 5, 2], Math.round(mx + 5 + (i - 1) * 5 * a), Math.round(my + 3 + a * a * 18 - a * 6), 2, 2); }
    } });
}
