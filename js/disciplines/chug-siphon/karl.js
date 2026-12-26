/**
 * Karl. He lives in the funnel, nobody knows since when. As long as there is beer he swims in it;
 * before the last mouthful he moves into the bowl beside the stage, and before the next turn
 * somebody carries him back up. No Karl has ever been swallowed.
 */
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { box } from '../../render/woodwork.js';
import { stamp } from '../../shared/tent/pixelMaps.js';

const KARL = [
    ['..kkkk...k', '.kooookkok', 'kowkooooo.', 'koooowooo.', '.kwwookkok', '..kkkk...k'],
    ['..kkkk..k.', '.kooookok.', 'kowkooook.', 'koooowook.', '.kwwookok.', '..kkkk..k.']
];
const COLOURS = { k: rgb([3, 0, 0]), o: rgb([7, 2, 0]), w: rgb([7, 7, 7]) };
const FUNNEL = { x: 160, top: 42, bottom: 82 };
export const BOWL = { x: 123, floor: 172 };
export const LEAVES_AT = 0.15; // of the beer: from then on it is only about speed
const LEAP = 0.75;             // s

/** In the beer: where he is `time` seconds into the evening, `fill` 0..1 of it left. */
export function karlAt(time, fill) {
    const high = FUNNEL.bottom - FUNNEL.top;
    const surface = FUNNEL.top + high * (1 - fill);
    const y = Math.round(surface + (FUNNEL.bottom - surface) * 0.42 + Math.sin(time * 1.7) * 2);
    const wall = Math.max(0, (36 * (FUNNEL.bottom - y)) / high - 7); // the glass gets narrow
    return { x: Math.round(FUNNEL.x + Math.sin(time * 0.9) * wall), y, left: Math.cos(time * 0.9) < 0 };
}

const draw = (ctx, x, y, left, time, pace = 5) =>
    stamp(ctx, KARL[Math.floor(time * pace) % 2], x - 5, y - 3, COLOURS, !left);

/** With the funnel, before whoever stands in front of it. */
export function drawKarl(ctx, run) {
    const { x, floor } = BOWL;
    const since = run.karlLeft === null ? null : run.time - run.karlLeft;
    const home = since !== null && since >= LEAP;

    // the stool, the bowl and his name
    box(ctx, '#000000', x - 9, floor - 8, 19, 3);
    box(ctx, [5, 3, 1], x - 8, floor - 7, 17, 1);
    for (const dx of [-7, 6]) box(ctx, [3, 1, 0], x + dx, floor - 5, 2, 5);
    box(ctx, '#000000', x - 8, floor - 21, 17, 13);
    box(ctx, [2, 4, 5], x - 7, floor - 20, 15, 12);
    box(ctx, [3, 6, 7], x - 7, floor - 17, 15, 9);
    box(ctx, [6, 7, 7], x - 7, floor - 17, 15, 1);
    box(ctx, [7, 7, 7], x - 6, floor - 15, 1, 4);
    if (home) draw(ctx, x + Math.round(Math.sin(run.time * 2) * 2), floor - 12, Math.cos(run.time * 2) < 0, run.time, 6);
    if (home && since < LEAP + 0.3) for (const [dx, dy] of [[-6, 24], [0, 28], [6, 25]]) box(ctx, [6, 7, 7], x + dx, floor - dy, 2, 2);
    if (since !== null) return;
    const scared = run.chokeTimer > 0 || run.bubbleWarnTimer > 0 || run.funnelShake > 0;
    const { x: kx, y: ky, left } = karlAt(run.time + (scared ? Math.sin(run.time * 23) * 0.4 : 0), run.displayLiquid / run.maxLiquid);
    draw(ctx, kx, ky, left, run.time, scared ? 16 : 5);
}

/** The leap goes over everybody's head. */
export function drawLeap(ctx, run) {
    if (run.karlLeft === null) return;
    const t = (run.time - run.karlLeft) / LEAP;
    if (t >= 1) return;
    const from = { x: FUNNEL.x, y: FUNNEL.bottom - 8 };
    const to = { x: BOWL.x, y: BOWL.floor - 14 };
    const x = Math.round(from.x + (to.x - from.x) * t);
    const y = Math.round(from.y + (to.y - from.y) * t * t - Math.sin(t * Math.PI) * 16);
    for (let i = 1; i < 4; i++) box(ctx, i % 2 ? [7, 6, 1] : [7, 7, 7], x + i * 3, y - i * 3, 2, 2);
    draw(ctx, x, y, true, run.time, 18);
    if (t > 0.15) {
        ctx.font = '6px monospace';
        ctx.textAlign = 'left';
        for (const [colour, d] of [['#000000', 1], [rgb([7, 7, 7]), 0]]) {
            ctx.fillStyle = colour;
            drawText(ctx, 'HUI!', x - 20 + d, y - 4 + d);
        }
    }
}
