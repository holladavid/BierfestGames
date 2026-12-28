import { box } from '../../../render/woodwork.js';
import { drawFrontFigure } from '../../../shared/athlete/front.js';
import { getLook } from '../../../shared/athlete/looks.js';
import { coloursOf } from '../../can-stab/can.js';
import { gingerbread, lettering } from '../stalls.js';
import { BALLS, CAN, KEY, PYRAMID } from './Alley.js';
import { FEET, PANEL, ball, drawPanel, inside, shelf, valance } from './panel.js';

// The tin can alley: canvas at the back, prizes that nobody has ever won, and the cans from behind the tent.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const MIDDLE = { x: PANEL.x + 124, y: PANEL.y + 97 };   // of the shelf, where the rules have (0, 0)
const FLIES = 0.3;              // s, as in the rules
const RAG = [6, 1, 1];          // what the balls are made of: grandpa's trousers
/** What one aims with: a ring with four gaps, and a dot in it. */
const RING = [[-4, -10, 9, 2], [-4, 9, 9, 2], [-10, -4, 2, 9], [9, -4, 2, 9], [-8, -7, 3, 2], [6, -7, 3, 2], [-8, 6, 3, 2], [6, 6, 3, 2], [0, 0, 1, 1]];
const onScreen = ({ x, y }) => [Math.round(MIDDLE.x + x), Math.round(MIDDLE.y - y)];

const PRIZES = [
    (ctx, x, y) => { // a bear with one eye
        for (const [dx, dy, r] of [[-4, -16, 2], [4, -16, 2], [0, -12, 5], [0, -5, 6]]) ball(ctx, [5, 3, 1], x + dx, y + dy, r);
        ball(ctx, [7, 5, 3], x, y - 4, 3, [6, 4, 2]);
        box(ctx, '#000000', x - 2, y - 13, 1, 2); box(ctx, '#000000', x + 2, y - 13, 1, 1); box(ctx, '#000000', x - 1, y - 10, 2, 1);
    },
    (ctx, x, y) => { // a paper rose
        box(ctx, [1, 4, 1], x, y - 12, 1, 12); box(ctx, [1, 5, 1], x + 1, y - 7, 3, 2);
        ball(ctx, [7, 2, 4], x, y - 14, 4); box(ctx, [7, 5, 6], x - 1, y - 15, 2, 2);
    },
    (ctx, x, y) => { // a mug with a crack in it
        box(ctx, '#000000', x - 5, y - 13, 11, 13); box(ctx, [6, 6, 5], x - 4, y - 12, 9, 12); box(ctx, [1, 3, 6], x - 4, y - 8, 9, 3);
        box(ctx, '#000000', x + 6, y - 10, 3, 7); box(ctx, [3, 2, 1], x + 6, y - 8, 1, 3); box(ctx, [2, 2, 2], x + 1, y - 12, 1, 4);
    },
    (ctx, x, y) => { // a gnome
        for (let i = 0; i < 8; i++) box(ctx, [6, 0, 1], x - (i >> 1), y - 20 + i, (i >> 1) * 2 + 1, 1);
        box(ctx, [7, 5, 3], x - 3, y - 12, 7, 4); box(ctx, '#000000', x - 2, y - 11, 1, 1); box(ctx, '#000000', x + 2, y - 11, 1, 1);
        box(ctx, '#FFFFFF', x - 3, y - 9, 7, 5); box(ctx, [1, 2, 6], x - 4, y - 5, 9, 5);
    }
];

const stall = inside((ctx) => {
    for (let y = 0; y < PANEL.h; y++) for (let x = 0; x < PANEL.w; x++) { // canvas, and the lamp is in the middle of it
        const far = Math.hypot((x - 124) / 96, (y - 46) / 84);
        const dark = far + (((x + y * 3) % 7) / 7) * 0.22 > 0.98;
        box(ctx, Math.floor((x + 4) / 16) % 2 ? (dark ? [4, 0, 1] : [6, 1, 1]) : (dark ? [5, 4, 3] : [7, 6, 5]), x, y, 1, 1);
    }
    shelf(ctx, 42, 25, (c, x, y, n) => PRIZES[n % 4](c, x, y), { from: 12, to: 66 });
    shelf(ctx, 38, 19, (c, x, y, n) => PRIZES[(n + 2) % 4](c, x, y), { from: 172, to: 192 });
    shelf(ctx, 74, 19, (c, x, y, n) => PRIZES[(n + 3) % 4](c, x, y), { from: 180, to: 192 });
    valance(ctx, [[6, 1, 1], [7, 6, 2]]);
    const [x, y] = [MIDDLE.x - PANEL.x, MIDDLE.y - PANEL.y];
    box(ctx, '#000000', x - 46, y, 92, 7); // the shelf
    box(ctx, [6, 4, 2], x - 45, y + 1, 90, 3);
    box(ctx, [4, 2, 1], x - 45, y + 4, 90, 2);
    for (const dx of [-36, 32]) { box(ctx, '#000000', x + dx - 1, y + 7, 7, 30); box(ctx, [4, 2, 1], x + dx, y + 7, 5, 30); }
    box(ctx, '#000000', 0, PANEL.h - 14, PANEL.w, 14);
    box(ctx, [6, 4, 2], 0, PANEL.h - 13, PANEL.w, 4);
    box(ctx, [4, 2, 1], 0, PANEL.h - 9, PANEL.w, 9);
    lettering(ctx, 'NOT RESPONSIBLE FOR HATS', 128, PANEL.h - 2, [7, 6, 3], { font: '7px monospace' });
});

/** One of the cans, made round again with a spoon. (x, y) is its middle; `turn` 0..3 quarters. */
function drawTin(ctx, { main, dark }, x, y, turn, n) {
    const [w, h] = turn % 2 ? [CAN.h, CAN.w] : [CAN.w, CAN.h];
    const [left, top] = [Math.round(x - w / 2), Math.round(y - h / 2)];
    const at = (colour, u, v, uw, vh) => { // u across and v down on the can as it stands
        if (turn % 2 === 0) box(ctx, colour, left + u, turn === 2 ? top + h - v - vh : top + v, uw, vh);
        else box(ctx, colour, turn === 1 ? left + w - v - vh : left + v, top + u, vh, uw);
    };
    at('#000000', 2, 0, CAN.w - 4, CAN.h);
    at('#000000', 1, 1, CAN.w - 2, CAN.h - 2);
    at('#000000', 0, 2, CAN.w, CAN.h - 4);
    at(main, 1, 2, CAN.w - 2, CAN.h - 4);
    at([7, 7, 7], 3, 1, CAN.w - 6, 1);
    at([5, 5, 6], 2, 2, CAN.w - 4, 1);
    at([5, 5, 6], 2, CAN.h - 3, CAN.w - 4, 1);
    at([4, 4, 5], 3, CAN.h - 2, CAN.w - 6, 1);
    at('#FFFFFF', 1, 7, CAN.w - 2, 6);
    at(dark, CAN.w - 5, 3, 4, CAN.h - 6);
    at([5, 5, 5], CAN.w - 5, 7, 4, 6);
    at('#FFFFFF', 3, 3, 1, CAN.h - 6);
    at([7, 5, 0], 5, 8, 4, 4);
    at(main, 4, 9, 6, 2);
    for (const [u, v] of [[[4, 4], [11, 13]], [[10, 5], [3, 14]], [[6, 14], [12, 4]]][n % 3]) { at(dark, u, v, 3, 1); at('#000000', u + 1, v + 1, 2, 1); } // the spoon has done what it could
}

/** `run` is a FairRun at this station. */
export function drawAlley(ctx, run, { time, lamps }) {
    const { rules } = run.runner.station;
    const look = getLook(run.player.look);
    const colours = coloursOf(run.player);
    drawPanel(ctx, { picture: stall, age: rules.age, time, lamps, clipped: () => {
        PYRAMID.forEach(([x, y], i) => {
            const [cx, cy] = onScreen({ x, y });
            if (rules.stands[i]) {
                const shaken = rules.fell.some(([, when]) => rules.age - when < 0.25) ? flip(time, 20) : 0;
                drawTin(ctx, colours, cx + shaken, cy, 0, i);
                if (i === KEY && rules.left === PYRAMID.length) gingerbread(ctx, cx, cy + 1, 4, time % 0.8 < 0.4 ? [7, 1, 1] : [6, 0, 1]); // somebody has painted a heart on it
            }
        });
        for (const [i, when, dx] of rules.fell) { // tumbling, and off the shelf
            const t = rules.age - when;
            const [cx, cy] = onScreen({ x: PYRAMID[i][0] + dx * t * (46 + i * 9), y: PYRAMID[i][1] + t * 70 - t * t * 330 });
            if (cy < PANEL.y + PANEL.h + 16) drawTin(ctx, colours, cx, cy, Math.floor(t * 11 + i) % 4, i);
        }
        const flying = rules.ball ? Math.min(1, rules.ball.age / FLIES) : 0;
        const throws = rules.ball && flying < 0.5;
        const holds = !rules.ball && rules.balls > 0;
        const at = drawFrontFigure(ctx, look, PANEL.x + 36, FEET - 6, {
            time, right: throws ? { x: 27, y: 2 } : holds ? { x: 21, y: -13 + flip(time, 2 + rules.pulse * 6) } : { x: 14, y: 20 }, free: { x: -13, y: 21 }, bob: throws ? 1 : 0,
            eyes: 'mug', mouth: throws ? 'grit' : 'flat', flush: Math.round(rules.pulse * 3), sweat: rules.pulse > 0.55
        });
        const hand = at.right ?? { x: PANEL.x + 57, y: PANEL.y + 50 };
        if (holds) ball(ctx, RAG, hand.x + 1, hand.y - 6, 5);
        // where it would go to, or where it has been
        const [ax, ay] = onScreen(rules.ball ?? rules.aim);
        if (rules.ball || holds) {
            const ring = rules.ball ? [7, 7, 7] : rules.waits > 0 ? [4, 4, 4] : [7, 7, 1];
            for (const [grow, colour] of [[1, '#000000'], [0, ring]]) {
                for (const [dx, dy, w, h] of RING) box(ctx, colour, ax + dx - grow, ay + dy - grow, w + grow * 2, h + grow * 2);
            }
        }
        if (rules.ball) {
            const [x, y] = [hand.x + (ax - hand.x) * flying, hand.y + (ay - hand.y) * flying - Math.sin(flying * Math.PI) * 18];
            ball(ctx, RAG, x, y, 6 - Math.round(flying * 2));
            box(ctx, [7, 5, 4], Math.round(x) - 2, Math.round(y) - 2 + flip(time, 22) * 3, 3, 1);
        }
        for (let i = 0; i < BALLS; i++) { // the others lie on the counter
            const [x, y] = [PANEL.x + 62 + i * 10, PANEL.y + PANEL.h - 18];
            if (i < rules.balls - (holds ? 1 : 0)) ball(ctx, RAG, x, y, 4);
        }
    } });
}
