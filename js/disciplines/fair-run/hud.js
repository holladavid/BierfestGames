import { drawText } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { drawActionButtons } from '../../shared/Hud.js';
import { DOES } from './Runner.js';
import { LENGTH, STATIONS, metres } from './course.js';
import { BARRIER, drawBarrier } from './ground.js';

const MAP = { from: 66, to: 262, y: BARRIER + 8 };
const along = (x) => Math.round(MAP.from + (MAP.to - MAP.from) * Math.max(0, Math.min(1, x / LENGTH)));

/** What the stations are, five by five pixels each and in chalk. */
const ICONS = {
    wheat: ['#####', '.###.', '.###.', '..#..', '.###.'], cans: ['..#..', '.###.', '.....', '##.##', '##.##'], sausages: ['....#', '...##', '..##.', '.##..', '##...'],
    lukas: ['..#..', '.###.', '..#..', '..#..', '#####'], carousel: ['..#..', '#####', '#.#.#', '#.#.#', '..#..']
};

/** On the barrier, in chalk: the time, the way with everybody on it, and how far it still is. */
export function drawMap(ctx, run) {
    drawBarrier(ctx);
    const { runner, ghost } = run;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    drawText(ctx, runner.time.toFixed(1), 8, BARRIER + 11);
    ctx.font = '7px monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = rgb([5, 5, 5]);
    drawText(ctx, `${metres(LENGTH - runner.x)} M`, 312, BARRIER + 10);
    ctx.textAlign = 'left';
    for (let x = MAP.from; x <= MAP.to; x += 3) box(ctx, x <= along(runner.x) ? [7, 6, 1] : [4, 4, 4], x, MAP.y, 2, 1);
    STATIONS.forEach(({ id, at }, n) => {
        const done = runner.splits.length > n;
        ICONS[id].forEach((row, dy) => { for (let dx = 0; dx < 5; dx++) if (row[dx] === '#') box(ctx, done ? [7, 6, 1] : [6, 6, 6], along(at) - 2 + dx, MAP.y - 2 + dy, 1, 1); });
    });
    box(ctx, '#FFFFFF', MAP.to + 3, MAP.y - 4, 1, 9);
    for (const [dx, dy] of [[1, -4], [3, -4], [2, -3], [4, -3], [1, -2], [3, -2]]) box(ctx, '#FFFFFF', MAP.to + 3 + dx, MAP.y + dy, 1, 1);
    const shadow = run.ghostAt();
    if (ghost && shadow) box(ctx, [3, 4, 7], along(shadow.x) - 1, MAP.y - 5, 3, 3);
    const me = along(runner.x);
    const colour = run.player.sponsor?.ui_accent || rgb([7, 1, 1]);
    box(ctx, '#000000', me - 2, MAP.y - 6, 5, 8);
    box(ctx, colour, me - 1, MAP.y - 5, 3, 3);
    box(ctx, '#FFFFFF', me, MAP.y - 2, 1, 3);
}

/** What the two thumbs should know, in a word each. */
export function wordsFor(run) {
    const { runner } = run;
    if (!run.started) return ['HOLD=RUN', 'JUMP'];
    const a = { [DOES.STITCH]: 'STITCH!', [DOES.DOWN]: 'OUCH!', [DOES.WAITS]: 'AFTER YOU', [DOES.DONE]: 'MADE IT!' }[runner.does] ?? (runner.pulse > 0.8 ? 'LET GO!' : runner.speed > 84 ? 'RUN' : 'HOLD=RUN');
    return [a, 'JUMP'];
}

/** The rim of the left barrel is the pulse. On a narrow screen both hang in the sky, so that nothing hides behind them. */
export function drawHud(ctx, run) {
    drawMap(ctx, run);
    const { runner } = run;
    const words = wordsFor(run);
    const low = runner.does === DOES.RUNS && !runner.flies && runner.nearest('low', 62) !== null;
    drawActionButtons(ctx, {
        locked: false, flashA: 0, flashB: runner.flies ? 0.2 : 0, mobile: run.isMobile(),
        lit: { a: run.started && runner.does === DOES.RUNS && runner.pulse < 0.8, b: low },
        subs: words, waiting: { a: Math.min(1, runner.pulse), b: 0 }, ...(view.wing > 40 ? {} : { y: 68, places: { a: view.left + 24, b: view.right - 24 } })
    });
}
