import { STEPS, inLight, litStyle } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { castShadow } from '../../render/raster.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { poured } from '../../render/occasion.js';
import { getLook } from '../../shared/athlete/looks.js';
import { drawFar, drawSky } from '../../shared/fair/backdrop.js';
import { CROSSED, DOES, SAFE, WORTH } from './Runner.js';
import { KINDS, LONG, START, roundOf } from './course.js';
import { drawBrigade, drawField, finishPose } from './finish.js';
import { drawCape } from '../../shared/fair/tablecloths.js';
import { drawRunner, faceOf } from '../../shared/fair/folk.js';
import { drawWay } from './ground.js';
import { drawRides } from './rides.js';
import { drawArch, drawCarousel, drawCowFence, drawCowShow, drawEngine, drawHarvester, drawHay, drawKiddyRide, drawPhotoWall, drawPool, drawStriker, drawTractorShow } from './sights.js';
import { GROUND, WIDTHS, disc, lettering, drawBirch, drawDung, drawLamps, drawPost, drawStall, drawTable, drawVan } from './stalls.js';
import { HOPE, drawHope } from './hearts.js';
import { drawChase, isBehind, lapPose, queueParts, stationPose, strikerParts } from './stations/outside.js';
import { OPENS } from './stations/panel.js';
import { prepareLoo } from './stations/looView.js';
import { prepareRide } from './stations/rideView.js';
import { closeUp } from './stations/views.js';
import { prepareWheat } from './stations/wheatView.js';
import { LANE, partsOf } from './things.js';
import { bannersOf, castOf, drawArchHen, drawBanner, drawClock, drawStop, drawWelcome, tapeParts } from './village.js';
import { cowParts, dieterParts, drawDreamer, drawFlight, drawForehead, drawShadowCow, drawSpareMallet, drawTrail, drawYodel, fleeAt, prepareTrick, rideAt } from './trickViews.js';
import { TRICKS } from './tricks.js';

// The whole picture, from the stars to the runner. The night goes by with the way: at the start it is midnight, at
// the finish the sun is up.

const ANCHOR = 92;              // where on the stage somebody runs
const EARLY = 0.62;             // of the way: until then it stays night
const FRAME = { x: 122, y: 46, w: 160, h: 124 }; // for the ritual
const flip = (time, pace) => Math.floor(time * pace) % 2;

/** The left edge of the stage on the way; on a wide screen one sees further ahead. */
export const cameraOf = (x) => x - ANCHOR + Math.round(view.wing * 0.35);
/** 0 (midnight) to 1 (sunrise) at that place. */
export const hourOf = (x, length = LONG.length) => { const p = Math.max(0, Math.min(1.024, x / (length - 260))); return p < EARLY ? p * 0.62 : EARLY * 0.62 + ((p - EARLY) / (1 - EARLY)) * (1 - EARLY * 0.62); };

const SIGHTS = {
    birch: (ctx, x, o) => drawBirch(ctx, x + 14, o),
    table: (ctx, x, o) => drawTable(ctx, x + 30, o),
    loo: (ctx, x, o) => drawPost(ctx, x + 24, 'WC 2 KM', o),
    photos: drawPhotoWall, kiddy: drawKiddyRide, show: drawCowShow, cows: drawCowFence, dung: drawDung, hay: drawHay,
    stop: (ctx, x, o) => drawStop(ctx, x, o),
    engine: drawEngine, tractors: drawTractorShow, harvester: drawHarvester, van: drawVan
};
const STATION = { lukas: drawStriker, carousel: drawCarousel };

/**
 * What the runner looks like just now: which pose, how high, and what is on top of that. At a station and on the
 * laps also `dx` (px from where they are on the way), `lift` (px further back) and `flip` (they look to the left).
 */
export function poseOf(runner, time) {
    const { does, age, mishap } = runner;
    const at = (pose, more = {}) => ({ pose, up: Math.round(runner.z), dx: 0, lift: 0, flip: false, ...more });
    if (does === DOES.STOPS) return at('', stationPose(runner.station, time));
    if (does === DOES.LAPS) return at('', lapPose(runner));
    if (does === DOES.READY) return at('set_0');
    if (does === DOES.DONE) return at(`win_${flip(time, 5)}`);
    if (does === DOES.RIDES) return runner.kissing === null ? at('', rideAt(runner)) : at(`dizzy_${flip(time, 4)}`, { kissed: true });
    if (does === DOES.ROCKET) return at(`fly_${flip(time, 11)}`);
    if (does === DOES.DREAMS) return at(`dream_${Math.floor(runner.x / 11) % 4}`, { dreams: true });
    if (does === DOES.REELS) return at(`dizzy_${flip(time, 5)}`, { stars: true, lift: Math.round((1 + Math.sin(age * 5)) * 3) });
    if (does === DOES.STITCH) return at(`stitch_${flip(time, 4)}`);
    if (does === DOES.WAITS) return at('jog_1', { polite: true });
    if (does === DOES.DOWN) {
        const { how } = mishap;
        if (how === 'fall' || how === 'slide') return at(age < 0.12 ? 'trip_0' : age < 0.3 ? 'trip_1' : age < 1.25 ? 'flat_0' : 'land_0', { stars: how === 'fall' && age > 0.35, splash: how === 'slide' && age < 1.25 });
        if (how === 'sticks') return at(`stitch_${flip(time, 5)}`, { sticky: true });
        if (how === 'hug') return at(`dizzy_${flip(time, 3)}`, { up: 0 });
        return at(age < 0.25 ? 'up_1' : `dizzy_${flip(time, 5)}`, { up: age < 0.25 ? 5 : 0, stars: how === 'bounce', foam: how === 'foam' });
    }
    if (runner.flies) return at(runner.rise > 0 ? 'up_0' : 'up_1');
    const step = Math.floor(runner.x / (runner.speed > 84 ? 13 : 10)) % 4; // the legs go with the way, not with the clock
    if (runner.sings > 0) return at(`yodel_${step}`);
    if (does === DOES.RUNS && runner.tricks.fart && runner.safe > SAFE - 0.22) return at('land_0'); // what goes up
    const hop = hicOf(runner);
    if (hop !== null) return at(`up_${hop < 0.5 ? 0 : 1}`, { up: Math.round(Math.sin(hop * Math.PI) * 7), hics: true });
    if (runner.ducks) return at(`duck_${step}`);
    if (runner.presses) return at(`pinch_${step}`);
    return at(`${runner.speed > 84 ? 'run' : 'jog'}_${step}`);
}

/** 0 to 1 during a hiccup, or null. */
export function hicOf({ hics }) {
    const { hiccups, hic } = TRICKS.turbo;
    const at = hics === null ? undefined : hiccups.find((when) => hics >= when && hics < when + hic * 0.5);
    return at === undefined ? null : (hics - at) / (hic * 0.5);
}

function drawContestant(ctx, run, x, light) {
    const { runner, time } = run;
    const { pose, up, dx, lift, flip: left, stars, splash, sticky, foam, polite, lies, dreams, hics, cape } = { ...poseOf(runner, time), ...(run.over ? finishPose(run.since, time) : {}) };
    x += dx;
    const ground = LANE - lift;
    const flat = Boolean(lies) || pose === 'flat_0' || pose.startsWith('fly');
    const c = (colour) => litStyle(Array.isArray(colour) ? rgb(colour) : colour, light);
    const iron = runner.station?.id === 'lukas' && runner.station.rules.iron ? runner.station.rules : null;
    if (iron) drawSpareMallet(ctx, x, c);
    if (runner.does === DOES.ROCKET) drawTrail(ctx, runner, x, time);
    if (runner.does !== DOES.RIDES) castShadow(ctx, x, ground - 1);
    if (cape) drawCape(ctx, x, ground - up, light, time);
    inLight(ctx, light, () => drawRunner(ctx, run.player.look, pose, x, ground + (flat ? 1 : 0) - up, { flip: left }));
    const face = faceOf(pose);
    const [fx, fy] = [x + (left ? -face.x : face.x), ground - up + face.y];
    if (iron) drawForehead(ctx, iron, x, { x: fx, y: fy }, c);
    if (dreams) drawDreamer(ctx, x, { x: fx, y: fy }, time, c, light !== `fair${STEPS}`);
    if (runner.does === DOES.ROCKET) drawFlight(ctx, runner, x, time);
    if (hics) { box(ctx, '#000000', x + 8, fy - 24, 27, 13); box(ctx, '#FFFFFF', x + 9, fy - 23, 25, 11); box(ctx, '#000000', x + 10, fy - 11, 4, 2); lettering(ctx, 'HIC!', x + 22, fy - 14, '#000000'); }
    if (!flat && !dreams && runner.pulse > 0.55) box(ctx, runner.pulse > 0.8 ? [7, 1, 1] : [7, 3, 2], fx, fy + 1, 2, 2); // red cheeks
    if (!flat && !dreams && runner.pulse > 0.72) for (let i = 0; i < 3; i++) { // and what flies off
        const a = (time * 2.2 + i / 3) % 1;
        box(ctx, [4, 6, 7], Math.round(fx - 6 - a * 16), Math.round(fy - 6 + (i - 1) * 4 - Math.sin(a * Math.PI) * 5 + a * 6), 2, 1);
    }
    if (runner.does === DOES.RUNS && runner.speed > 84 && !up) for (let i = 0; i < 3; i++) { // dust
        const a = (runner.x / 40 + i / 3) % 1;
        box(ctx, light === null ? [7, 6, 4] : [4, 3, 3], Math.round(x - 12 - a * 20), Math.round(LANE - 1 - a * 7 + (i % 2) * 2), 2 + (i % 2), 2);
    }
    if (stars) for (let i = 0; i < 4; i++) {
        const a = time * 5 + (i * Math.PI) / 2;
        const [sx, sy] = [Math.round(fx + Math.cos(a) * 11), Math.round(fy - 9 + Math.sin(a) * 3)];
        box(ctx, [7, 6, 1], sx - 1, sy, 3, 1); box(ctx, [7, 6, 1], sx, sy - 1, 1, 3);
    }
    if (splash) for (let i = 0; i < 12; i++) {
        const a = Math.min(1, runner.age * 1.4 + (i % 4) * 0.12);
        box(ctx, i % 3 ? poured([7, 5, 0]) : '#FFFFFF', Math.round(x + (i - 4) * 5 * a + 6), Math.round(LANE - 4 - Math.sin(a * Math.PI) * (10 + (i * 5) % 13)), 2, 2);
    }
    if (foam) { // what was in the mugs
        for (const [dx, dy, r] of [[-4, -7, 4], [2, -9, 5], [6, -5, 4]]) { disc(ctx, '#000000', fx + dx, fy + dy, r + 1); disc(ctx, '#FFFFFF', fx + dx, fy + dy, r); }
        for (let i = 0; i < 5; i++) { const a = Math.min(1, runner.age * 1.1); const [mx, my] = [Math.round(x + 8 + (i - 1) * 13 * a), Math.round(LANE - 38 - Math.sin(a * Math.PI) * (16 + i * 4) + a * 34)]; box(ctx, '#000000', mx - 1, my - 1, 7, 8); box(ctx, [6, 6, 7], mx, my, 5, 6); box(ctx, poured([7, 5, 0]), mx, my + 2, 5, 3); }
    }
    if (sticky) for (let i = 0; i < 4; i++) box(ctx, i % 2 ? [7, 4, 6] : [7, 6, 7], x - 12 - i * 5, LANE - 2 - (i % 2) - flip(time, 6), 6, 2);
    if (polite && flip(time, 2)) { box(ctx, '#FFFFFF', x + 9, LANE - 52, 9, 7); for (const d of [0, 3, 6]) box(ctx, '#000000', x + 10 + d, LANE - 49, 1, 1); }
}

/** Whoever has been the fastest so far, as a shadow: it runs the same way at the same time. */
function drawShadow(ctx, run, cam) {
    const at = run.ghostAt();
    if (!at || at.gone || at.pose === 'away') return;
    const x = Math.round(at.x - cam);
    if (x < view.left - 30 || x > view.right + 30) return;
    if (at.pose.startsWith('ride')) inLight(ctx, 'shadow', () => drawShadowCow(ctx, x, run.time));
    inLight(ctx, 'shadow', () => drawRunner(ctx, run.ghost.look, at.pose, x, LANE - 7 - at.up, { flip: at.flip }));
}

/**
 * What is painted once, before anybody runs: one thing for every picture while the rules are read, so that nobody
 * stumbles over it later. Each in the light in which it is met.
 * @returns {boolean} whether there was something left to do
 */
export function prepare(ctx, n, { day = false, look = null, course = LONG } = {}) {
    const all = [...course.props, ...course.stations.map(({ id, x, w }) => ({ what: id, x, w }))];
    if (n === all.length * 2) {
        prepareWheat();
        if (look) for (const pose of ['idle_0', 'run_0']) inLight(ctx, `fair${day ? STEPS : Math.round(hourOf(course.station('lukas').at, course.length) * STEPS)}`, () => drawRunner(ctx, look, pose, -2000, LANE));
        if (look) prepareTrick(ctx, getLook(look).perk, `fair${day ? STEPS : Math.round(hourOf(course.props.find(({ what }) => what === 'show').x + 90, course.length) * STEPS)}`);
        return true;
    }
    if (n > all.length * 2) {
        const left = n - all.length * 2 - 1;
        if (left > 0) return prepareLoo(left - 1, `fair${day ? STEPS : 1}`);
        prepareRide(`fair${day ? STEPS : STEPS - 1}`);
        return true;
    }
    const { what, x } = all[n >> 1];
    const light = `fair${day ? STEPS : Math.min(STEPS, Math.round(hourOf(x, course.length) * STEPS) + (n % 2))}`;
    const o = { light, time: 0, lamps: true, folk: (draw) => inLight(ctx, light, draw), n: 0, mood: 'waits', speed: 1 };
    if (WIDTHS[what]) drawStall(ctx, what, -2000, o);
    else (SIGHTS[what] ?? STATION[what])(ctx, -2000, o);
    return true;
}

/** From close up what somebody always does before anything else, in a frame: out here they are too small for that. */
export function drawRitualFrame(ctx, warmUp) {
    const { x, y, w, h } = FRAME;
    box(ctx, '#000000', x - 4, y - 4, w + 8, h + 8);
    box(ctx, [6, 4, 2], x - 3, y - 3, w + 6, h + 6);
    box(ctx, [3, 1, 0], x - 1, y - 1, w + 2, h + 2);
    for (const [dx, dy] of [[-3, -3], [w, -3], [-3, h], [w, h]]) box(ctx, [7, 6, 1], x + dx, y + dy, 3, 3);
    for (let i = 0; i < w; i++) box(ctx, Math.floor(i / 12) % 2 ? [1, 2, 5] : [5, 4, 1], x + i, y, 1, h - 16);
    box(ctx, [5, 4, 2], x, y + h - 16, w, 16);
    box(ctx, [3, 3, 1], x, y + h - 16, w, 1);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    warmUp.drawFigure(ctx, x + (w >> 1), y + h - 7);
    ctx.restore();
}

/** `run` is a FairRun. */
export function drawScene(ctx, run) {
    const { runner, time } = run;
    const cam = Math.round(cameraOf(runner.x) + run.pan);
    const { course } = runner;
    const { props, stations, signs, poles, length } = course;
    const striker = course.station('lukas');
    const p = hourOf(run.early ? length : runner.x, length); // training is in the morning
    // the light comes from behind: one layer after the other, so that never all of them are mixed in the same frame
    const [far, rides, step] = [0, 0.012, 0.024].map((later) => Math.round(Math.max(0, p - later) * STEPS));
    const light = `fair${step}`;
    const lamps = step < STEPS - 1;
    const beat = run.beat;

    drawSky(ctx, { step: far, p, time });
    drawFar(ctx, { step: far, cam, time });
    drawRides(ctx, { step: rides, cam, time, beat });
    drawWay(ctx, cam, light);

    const folk = (draw) => inLight(ctx, light, draw);
    const laps = runner.does === DOES.LAPS;
    const inside = closeUp(runner);
    const covered = inside && (runner.station.rules.age > OPENS || (runner.station.id === 'loo' && !['SPRINT', 'ANGEL'].includes(runner.station.rules.phase))); // there they are bigger
    const me = () => !covered && drawContestant(ctx, run, Math.round(runner.x - cam), light);
    const shown = (x, w) => x + w > cam + view.left - 60 && x < cam + view.right + 60;
    for (let i = 0; i + 1 < poles.length; i++) if (shown(poles[i], poles[i + 1] - poles[i])) drawLamps(ctx, poles[i] - cam, poles[i + 1] - poles[i], { light, time, lamps });
    drawArches(ctx, cam, { light, time, lamps, length }, shown);
    for (const { x, text } of bannersOf(course)) if (shown(x - 50, 100)) drawBanner(ctx, x - cam, text, { light, time });
    const line = Math.round(length - cam);
    const cast = castOf(course, runner.way);
    const arrived = run.over ? run.since : null;
    if (shown(length - 60, 420)) {
        drawWelcome(ctx, line, { light, time, cheers: run.started && length - runner.x < 220, crowd: cast.crowd });
        drawClock(ctx, line, { light, time, arrived: run.over });
        drawArchHen(ctx, line, { light, time, since: arrived });
    }
    if (laps) {
        drawChase(ctx, runner, cam, { time, light, behind: true });
        if (isBehind(runner)) me();
    }
    props.forEach((prop, n) => {
        const { what, x, w } = prop;
        if (!shown(x, w)) return;
        const near = Math.abs(x + w / 2 - runner.x) < 150;
        const o = { light, time: time + n * 0.37, lamps, folk, n, who: cast.at.get(prop), past: runner.x - x - w / 2, alois: run.player.look === 'alois', away: what === 'show' && Boolean(runner.tricks.charmer), cheers: near, mood: near && run.started ? (runner.does === DOES.DOWN ? 'claps' : 'cheers') : 'waits' };
        if (WIDTHS[what]) drawStall(ctx, what, x - cam, o);
        else SIGHTS[what](ctx, x - cam, o);
        if (WIDTHS[what] && lamps) drawPool(ctx, x + WIDTHS[what] / 2 - cam);
    });
    for (const { id, x, w } of stations) {
        if (!shown(x, w)) continue;
        const o = { light, time, lamps, folk, shut: !runner.open.includes(id), speed: 0.8, ...(id === 'lukas' ? strikerNow(runner, time) : {}) };
        if (STATION[id]) STATION[id](ctx, x - cam, o);
        else drawStall(ctx, id, x - cam, o);
        if (lamps) drawPool(ctx, x + w / 2 - cam);
    }

    drawShadow(ctx, run, cam);
    const parts = laps ? [[LANE + 1, () => drawChase(ctx, runner, cam, { time, light, behind: false })]] : [];
    if (shown(length - 60, 420)) {
        parts.push(...tapeParts(ctx, line, { light, time, since: arrived, x: line + (run.over ? finishPose(run.since, time).dx : 0) }));
        parts.push([LANE - 5, () => drawField(ctx, run.field, length, cam, { time, light })]);
        if (run.over) parts.push([LANE + 2, () => drawBrigade(ctx, run.since, Math.round(length - cam) + finishPose(run.since, time).dx, { time, light, right: view.right, look: run.player.look })]);
    }
    if (!laps || !isBehind(runner)) parts.push([runner.does === DOES.DOWN ? LANE + 9 : LANE + 0.5, me]);
    if (runner.perk === 'regular' && shown(course.queue.x, 240)) parts.push(...dieterParts(ctx, runner, cam, { time, light }));
    if (runner.tricks.charmer) parts.push(...cowParts(ctx, runner, cam, { time, light }));
    if (runner.sangAt !== null) parts.push([LANE + 4, () => { const { pose } = poseOf(runner, time); const face = faceOf(pose); drawYodel(ctx, runner, Math.round(runner.x - cam), { x: face.x, y: LANE + face.y }); }]);
    if (runner.station?.id === course.queue.id && !covered) parts.push(...queueParts(ctx, runner, cam, time, folk, cast.queue));
    if (shown(striker.x, striker.w)) parts.push(...strikerParts(ctx, runner, cam, { time, colour: (colour) => litStyle(rgb(colour), light) }));
    runner.way.forEach((one, i) => {
        const x = runner.at(i);
        if (!shown(x - one.w, one.w * 2)) return;
        const flees = runner.fled[i] === null ? { dx: 0, dy: 0 } : fleeAt(runner.time - runner.fled[i], i);
        if (!flees) return;
        const hitFor = run.hitAt[i] === null ? null : time - run.hitAt[i];
        const list = partsOf(ctx, one, x - cam, { p: roundOf(one, runner.time), time, met: runner.met[i], who: cast.at.get(one), light, hitFor, near: x - runner.x < 90 && x > runner.x && Boolean(KINDS[one.kind].comes) });
        if (runner.fled[i] === null) parts.push(...list);
        else parts.push(...list.map(([y, draw]) => [y + 20, () => { ctx.save(); ctx.translate(flees.dx, flees.dy); draw(); ctx.restore(); }])); // over the barrier with it
    });
    if (runner.does === DOES.RUNS && runner.bladder >= WORTH) for (const { from, at } of signs) if (runner.x > from - 110 && runner.x < at + 30) parts.push([LANE + 3, () => drawTurnOff(ctx, Math.round(at - cam), time, Boolean(runner.sign))]);
    if (runner.bladder < CROSSED) parts.push([LANE + 4, () => drawHop(ctx, runner, cam, time)]);
    parts.push([LANE + 4, () => drawWarning(ctx, runner, cam)]);
    parts.sort(([a], [b]) => a - b).forEach(([, draw]) => draw());
    inside?.(ctx, run, { time, lamps, light });
    if (covered && runner.station.rules.golden !== null) drawHope(ctx, runner.station.rules.hopes, HOPE.x, HOPE.y, time);
}

/** What has to be jumped over has a B above it, and it lights up as long as that would work. */
function drawHop(ctx, runner, cam, time) {
    const { hop } = runner;
    if (hop && !runner.sign) drawButton(ctx, Math.round(runner.at(hop.i) - cam), LANE - 46 - flip(time, hop.now ? 9 : 3) * 2, hop.now);
}

/** Five full mugs at the height of a face: she says so. */
function drawWarning(ctx, runner, cam) {
    const i = runner.trouble;
    if (i === null || runner.way[i].kind !== 'tray') return;
    const x = Math.round(runner.at(i) - cam);
    box(ctx, '#000000', x - 17, LANE - 68, 35, 13); box(ctx, '#FFFFFF', x - 16, LANE - 67, 33, 11); box(ctx, '#000000', x - 2, LANE - 55, 5, 2);
    lettering(ctx, 'DUCK!', x + 1, LANE - 58, [6, 0, 1]);
}

/** Which button leads to the loo, on top of the sign: from far away already, so that one can make up one's mind. */
const drawTurnOff = (ctx, x, time, now) => drawButton(ctx, x, GROUND - 62 - flip(time, now ? 7 : 3) * 2, now);
function drawButton(ctx, x, y, now) {
    disc(ctx, '#000000', x, y, 8);
    disc(ctx, now ? [0, 6, 2] : [0, 3, 1], x, y, 7);
    lettering(ctx, 'B', x + 1, y + 3, now ? '#FFFFFF' : [5, 6, 5]);
    for (let i = 0; i < 4; i++) box(ctx, now ? '#FFFFFF' : [5, 6, 5], x - 3 + i, y + 10 + i, 7 - i * 2, 1);
}

/** What the weight and the Smith are doing. */
function strikerNow({ station }, time) {
    if (station?.id !== 'lukas') return { smith: `stand_${flip(time, 1)}` };
    const { high, helped, ends } = station.rules;
    return { high, helps: helped, smith: helped ? `clap_${high > 0.1 ? 1 : 0}` : ends !== null ? `cheer_${flip(time, 6)}` : `clap_${flip(time, 3)}` };
}

function drawArches(ctx, cam, o, shown) {
    const { length } = o;
    if (shown(-60, 120)) drawArch(ctx, START - cam, 'start', o);
    if (shown(length - 60, 120)) drawArch(ctx, length - cam, 'finish', o);
    if (shown(length - 10, 40)) for (let y = GROUND; y < 186; y += 4) for (let k = 0; k < 4; k++) if ((y / 4 + k) % 2 < 1) box(ctx, '#FFFFFF', length - cam + 2 + k * 5 - ((y - GROUND) >> 2), y, 5, 4); // flour, and it was meant for dumplings
}
