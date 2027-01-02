import { drawText } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { drawActionButtons } from '../../shared/Hud.js';
import { CROSSED, DOES } from './Runner.js';
import { metres } from './course.js';
import { BARRIER, drawBarrier } from './ground.js';
import { ARRIVES, drawAward } from './hearts.js';
import { BAR, GULP, LOOK, STOPS, SURGES, TOWERS } from './stations/Ride.js';
import { GOLD, ROOM } from './stations/Wheat.js';

const MAP = { from: 66, to: 262, y: BARRIER + 8 };

/** What the stations are, five by five pixels each and in chalk. */
const ICONS = {
    wheat: ['#####', '.###.', '.###.', '..#..', '.###.'], candy: ['.###.', '#####', '.###.', '..#..', '..#..'], cans: ['..#..', '.###.', '.....', '##.##', '##.##'], sausages: ['....#', '...##', '..##.', '.##..', '##...'],
    lukas: ['..#..', '.###.', '..#..', '..#..', '#####'], carousel: ['..#..', '#####', '#.#.#', '#.#.#', '..#..']
};

/** On the barrier, in chalk: the time, the way with everybody on it, and how far it still is. */
const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'];

/** Where on the barrier a place of the way is. */
const along = (x, length) => Math.round(MAP.from + (MAP.to - MAP.from) * Math.max(0, Math.min(1, x / length)));

export function drawMap(ctx, run) {
    drawBarrier(ctx);
    const { runner, ghost } = run;
    const { length, stations } = runner.course;
    const hangs = (id) => runner.hearts.includes(id) && !(run.award?.id === id && run.time - run.award.at < ARRIVES);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    drawText(ctx, runner.time.toFixed(1), 8, BARRIER + 11);
    ctx.font = '7px monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = rgb([5, 5, 5]);
    drawText(ctx, `${metres(length - runner.x)} M`, 312, BARRIER + 10);
    ctx.textAlign = 'left';
    for (let x = MAP.from; x <= MAP.to; x += 3) box(ctx, x <= along(runner.x, length) ? [7, 6, 1] : [4, 4, 4], x, MAP.y, 2, 1);
    stations.forEach(({ id, at }, n) => {
        const done = runner.splits.length > n;
        if (!hangs(id)) ICONS[id].forEach((row, dy) => { for (let dx = 0; dx < 5; dx++) if (row[dx] === '#') box(ctx, done ? [7, 6, 1] : [6, 6, 6], along(at, length) - 2 + dx, MAP.y - 2 + dy, 1, 1); });
    });
    for (const id of runner.hearts) if (hangs(id)) { // a gingerbread heart, instead of the sign or where there was none
        const x = along(runner.heartAt[id], length) - 2;
        box(ctx, '#000000', x - 1, MAP.y - 3, 7, 7);
        HEART.forEach((row, dy) => { for (let dx = 0; dx < 5; dx++) if (row[dx] === '#') box(ctx, dx === 1 && dy === 1 ? '#FFFFFF' : [7, 1, 1], x + dx, MAP.y - 2 + dy, 1, 1); });
    }
    box(ctx, '#FFFFFF', MAP.to + 3, MAP.y - 4, 1, 9);
    for (const [dx, dy] of [[1, -4], [3, -4], [2, -3], [4, -3], [1, -2], [3, -2]]) box(ctx, '#FFFFFF', MAP.to + 3 + dx, MAP.y + dy, 1, 1);
    const shadow = run.ghostAt();
    if (ghost && shadow) box(ctx, [3, 4, 7], along(shadow.x, length) - 1, MAP.y - 5, 3, 3);
    const me = along(runner.x, length);
    const colour = run.player.sponsor?.ui_accent || rgb([7, 1, 1]);
    box(ctx, '#000000', me - 2, MAP.y - 6, 5, 8);
    box(ctx, colour, me - 1, MAP.y - 5, 3, 3);
    box(ctx, '#FFFFFF', me, MAP.y - 2, 1, 3);
}

/** The queue before the first stall, whatever it sells. */
const lineUp = (rules) => (rules.held ? ['DIETER!', '...'] : [rules.stunned > 0 ? 'SORRY!' : rules.guest.does === 'looks' ? 'WAIT!' : 'PUSH IN', '...']);
/** What each of the two buttons is good for just now, at every station. */
const AT = {
    candy: (rules) => (rules.phase === 'QUEUE' ? lineUp(rules) : [rules.ends !== null ? 'MMMH!' : rules.eats ? 'BITE BITE!' : rules.stunned > 0 ? 'ONLY AIR!' : rules.near ? 'NOW!' : 'WAIT...', '...']),
    wheat: (rules) => (rules.phase === 'QUEUE' ? lineUp(rules)
        : [rules.ends !== null ? 'AAAH!' : rules.stunned > 0 ? 'ACHOO!' : rules.tilt - rules.need > ROOM * 0.86 ? 'LET GO!' : rules.gushes ? 'GLUG GLUG!' : 'HOLD=TIP', '...']),
    cans: ({ balls, ends }) => [ends === null ? 'THROW' : '...', `${balls} ${balls === 1 ? 'BALL' : 'BALLS'}`],
    sausages: ({ kind, hot, busy, turbo }) => (kind && turbo ? ['SCHLURP!', '...'] : kind ? [busy ? 'OUCH!' : hot ? 'TOO HOT' : 'BITE', 'BLOW'] : ['SHORT', 'LONG']),
    loo: ({ phase, guard, stunned, ends, age }) => [
        phase === 'ANGEL' ? 'LOOK UP!' : phase === 'THRONE' ? 'AAAH!' : phase === 'SPRINT' ? 'HAMMER!' : phase === 'DOOR' ? (age < 0.42 ? 'KNOCK!' : 'OH NO!') : ends !== null ? 'AAAH!' : stunned > 0 ? 'SORRY!' : { away: 'HOLD', comes: 'STOP!', looks: 'WAIT!' }[guard.does], '...'
    ],
    carousel: ({ spits, tower, age, surge, bar, gulped, asleep }) => (asleep ? ['ZZZ...', 'SHHH!'] : [
        spits > 0 ? 'UMBRELLA!' : tower >= 0 && Math.abs(TOWERS[tower] * BAR - age) < LOOK.good ? 'LOOK!' : bar < STOPS ? 'CHURCH?' : '...',
        surge === null ? '...' : Math.abs(SURGES[gulped.indexOf(null)] * BAR - age) < GULP ? 'SWALLOW!' : 'WAIT...'
    ]),
    lukas: ({ does, ends, iron, now, raised, zone }) => [now || (does === 'RAISES' && raised > zone[1]) ? 'LET GO!' : ends !== null ? 'DING!' : iron ? 'HEAD ON!' : { READY: 'HOLD', RAISES: 'WAIT...' }[does] ?? 'HIT!', '...']
};

/** What the two thumbs should know, in a word each. */
export function wordsFor(run) {
    const { runner } = run;
    if (!run.started) return ['HOLD=RUN', 'JUMP'];
    if (runner.does === DOES.STOPS) return AT[runner.station.id](runner.station.rules);
    if (runner.does === DOES.LAPS) return [runner.speed > 84 ? 'RUN' : 'HOLD=RUN', '...'];
    if (runner.does === DOES.RIDES) return [runner.kissing === null ? 'GIDDY-UP!' : 'SMOOCH!', '...'];
    if (runner.does === DOES.ROCKET) return ['WHEEE!', '...'];
    if (runner.does === DOES.DREAMS) return ['ZZZ...', 'SHHH!'];
    if (runner.fuse !== null) return ['UH-OH!', '...'];
    const [runs, hot] = [runner.wasA, runner.pulse > 0.8]; // nobody is told to let go of what they do not hold
    const a = { [DOES.STITCH]: 'STITCH!', [DOES.DOWN]: 'OUCH!', [DOES.WAITS]: 'AFTER YOU', [DOES.REELS]: 'WHOA!', [DOES.DONE]: 'MADE IT!' }[runner.does] ?? (hot || (runner.trouble !== null && runner.speed > 70) ? (runs ? 'LET GO!' : hot ? 'BREATHE' : 'WAIT...') : runner.speed > 84 ? 'RUN' : 'HOLD=RUN');
    return [a, runner.sign ? 'TO THE WC' : runner.bladder >= CROSSED ? 'NO JUMP!' : 'JUMP'];
}

/** Whether now would be a good moment for A. */
function litAt({ id, rules }) {
    if (rules.ends > 0 || (rules.held && rules.phase === 'QUEUE') || rules.iron || rules.asleep || (rules.turbo && rules.kind)) return false;
    if (id === 'loo') return rules.phase === 'SPRINT' ? Math.floor(rules.age * 10) % 2 === 0 : rules.phase === 'SPOT' && rules.guard.does === 'away' && !rules.stunned;
    if (id === 'candy') return rules.phase === 'QUEUE' ? rules.guest.does === 'away' && !rules.stunned : rules.eats ? Math.floor(rules.age * 10) % 2 === 0 : rules.near;
    if (id === 'wheat') return rules.phase === 'QUEUE' ? rules.guest.does === 'away' && !rules.stunned : rules.tilt - rules.need < ROOM * (GOLD + 1) / 2;
    if (id === 'sausages') return !rules.kind || (!rules.hot && !rules.busy && !rules.chewing);
    if (id === 'carousel') return !rules.spits && rules.tower >= 0 && Math.abs(TOWERS[rules.tower] * BAR - rules.age) < LOOK.good;
    if (id === 'cans') return !rules.ball && !rules.waits;
    return rules.does === 'READY' || (rules.does === 'RAISES' && rules.raised < rules.zone[1]);
}

/** Now or never: a word for each barrel, or null. */
export function callsFor(station) {
    if (station?.id === 'lukas') return [station.rules.now ? 'NOW!' : null, null];
    if (station?.id === 'candy') return [station.rules.now ? 'NOW!' : null, null];
    if (station?.id === 'sausages') return [station.rules.prompt ? 'BITE!' : null, null];
    if (station?.id !== 'carousel' || station.rules.asleep || station.rules.spits > 0) return [null, null];
    const { tower, age, gulped, surge } = station.rules;
    return [tower >= 0 && Math.abs(TOWERS[tower] * BAR - age) < LOOK.good ? 'NOW!' : null, surge !== null && Math.abs(SURGES[gulped.indexOf(null)] * BAR - age) < GULP ? 'GULP!' : null];
}

/** The rim of the left barrel is the pulse, that of the right one is the bladder. On a narrow screen both hang in the sky, so that nothing hides behind them. */
export function drawHud(ctx, run) {
    drawMap(ctx, run);
    const { runner } = run;
    const words = wordsFor(run);
    const rules = runner.station?.rules;
    const swallows = runner.station?.id === 'carousel' && rules.surge !== null && Math.abs(SURGES[rules.gulped.indexOf(null)] * BAR - rules.age) < GULP;
    const lit = rules ? { a: litAt(runner.station), b: swallows || Boolean(rules.kind && rules.hot && !rules.turbo) || rules.kind === null } : { a: run.started && [DOES.RUNS, DOES.LAPS].includes(runner.does) && runner.pulse < 0.8 && runner.trouble === null, b: Boolean(runner.hop?.now || runner.sign) };
    drawActionButtons(ctx, {
        locked: false, flashA: 0, flashB: runner.flies && runner.does !== DOES.ROCKET ? 0.2 : 0, mobile: run.isMobile(), lit,
        calls: callsFor(runner.station), subs: words, waiting: { a: Math.min(1, runner.pulse), b: runner.station?.id === 'loo' ? runner.station.rules.left : runner.bladder }, ...(view.wing > 40 ? {} : { y: 68, places: { a: view.left + 24, b: view.right - 24 } })
    });
    if (run.award) drawAward(ctx, run.award.id, run.time - run.award.at, along(runner.heartAt[run.award.id], runner.course.length), MAP.y);
}
