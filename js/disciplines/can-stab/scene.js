import { inLight } from '../../render/light.js';
import { drawn } from '../../render/phases.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { drawHouse } from '../../shared/inn/callers.js';
import { drawCowFront } from '../../shared/tent/cow.js';
import { GRASS, paintTable } from '../../shared/tent/outside.js';
import { drawFerrisWheel } from '../../ui/fairground.js';
import { drawCow, drawDieter, cowIsOut, trickSays } from './trickViews.js';
import { BURP, drawDrinker, drawPile, excuseOf } from './drinkers.js';
import { drawSays } from './hud.js';
import { SAYS, doorOf, drawDoorway, drawGiant, drawLight, drawVisitor } from './visitors.js';
import { DOOR, FLOOR, SPOTS, drawBulbs, drawFire, drawFireflies, drawForbidden, drawGlow, drawPoles, drawShootingStar, drawTractor, drawTrailer, drawYard, inTheDark } from './yard.js';
import { drawAtTheFire, drawBacks, drawBoots, drawDriver, drawNest, drawPallet } from './youth.js';

const FIRE = { x: -58, y: 170, from: 80, crowd: 106 }; // px beside the stage from which on it is there, and those who warm their hands at it
const COW = { x: 264, y: 148 };
const HOOTS = 0.7;      // s that the horn can be seen
const MOOS = 1;

/** Everything behind the tent, from back to front. `run` is a CanStabRun. */
export function drawScene(ctx, run) {
    const { early: day, beat, time, round, lamp } = run;
    const { patrol } = round;
    const open = doorOf(patrol);
    const seen = patrol.who === 'host' && patrol.open > 0;      // everybody is innocent
    const hoots = run.hooted !== null && time - run.hooted < HOOTS ? time - run.hooted : null;
    const moos = run.mooed !== null && time - run.mooed < MOOS;

    drawYard(ctx, { day });
    if (!day && run.starAt !== null) drawShootingStar(ctx, time - run.starAt);
    if (view.wing > 60) drawFar(ctx, time, day);
    if (!day) paintTable(ctx, { from: 78, to: 380, beat: drawn(beat, 6) });
    if (patrol.way !== null) drawGiant(ctx, patrol.who, patrol.way, time, day);
    drawDoorway(ctx, open, { beat, day });
    drawForbidden(ctx);

    const light = lamp > 0 ? 'lantern' : 'night';               // the light on whoever is not on the trailer
    const onTop = lamp > 0 || day ? null : 'night';             // ...and on whoever is
    if (view.wing >= FIRE.from) {
        drawFire(ctx, FIRE.x, FIRE.y, time, day);
        if (view.wing >= FIRE.crowd && !day) inTheDark(ctx, day, () => drawAtTheFire(ctx, FIRE.x, FIRE.y, { time: drawn(time), hides: seen }));
    }
    inTheDark(ctx, day, () => {
        const hop = hoots !== null && hoots < 0.5 ? (Math.floor(hoots * 14) % 2) * 2 + 1 : 0;
        drawDriver(ctx, { time: drawn(time), hoots, hides: seen, hop, burglDrinks: run.players.some(({ house }) => house), asleep: day && !run.started });
        drawTractor(ctx, { time, hoots, lamp });
        if (!run.advised && !cowIsOut(run)) drawCowFront(ctx, COW.x, COW.y, drawn(time), { mood: moos ? 'moos' : 'chews', swing: moos ? Math.sin(time * 14) : 0 });
    }, light);
    if (!day) drawFireflies(ctx, time, seen);
    const says = drawVisitor(ctx, patrol, time, run.catches, makesOf(round));
    const mine = drawDieter(ctx, run);
    inLight(ctx, onTop, () => {
        drawPoles(ctx);
        drawTrailer(ctx);
    });
    drawLight(ctx, open, day);
    inLight(ctx, onTop, () => {
        drawBoots(ctx, 134, FLOOR - 2, { time, beat, hides: seen });
        drawNest(ctx, 187, FLOOR - 2, { time, alarmed: hoots !== null });
        drawPallet(ctx, DOOR.x, FLOOR - 1, { left: run.pallet, players: run.players, covered: seen ? Math.min(1, patrol.does === 'opens' ? patrol.age * 5 : 1) : 0 });
    });
    drawBulbs(ctx, { beat, day, dark: run.over });
    inLight(ctx, onTop, () => {
        drawPile(ctx, run);
        drawTwo(ctx, run);
        drawCow(ctx, run);
    });
    drawGlow(ctx, { lamp, day });
    if (!day) inLight(ctx, light, () => drawBacks(ctx, { time, beat, mood: seen ? 'hides' : run.over ? (lamp > 0 ? 'party' : null) : run.phase === 'CAN' && round.clock !== null ? 'cheers' : null }));

    if (moos) drawSays(ctx, 'MUUUH!', COW.x + 20, 66);
    const busy = says || patrol.does === 'scolds'; // the innkeeper has the first word
    for (const words of [says, mine, busy ? null : trickSays(run)]) if (words) drawSays(ctx, words.text, words.x, words.y, words.angry);
    round.drinkers.forEach(({ scolded }, side) => {
        if (scolded > 0.05 && patrol.does === 'scolds' && patrol.age > SAYS) drawSays(ctx, excuseOf(side, run.catches), SPOTS[side] + (side ? 6 : -6), 58);
    });
    if (run.over && run.age > BURP.echoes[0] && run.age < BURP.echoes[1] + 0.5) drawSays(ctx, run.age < BURP.echoes[1] ? '...BUAARP...' : '...aarp...'.toUpperCase(), 40, 74);
}

/** What the innkeeper sees instead of a can: whose doing it is, and which side it is on. */
function makesOf({ patrol, drinkers }) {
    if (patrol.who !== 'host') return null;
    if (patrol.does === 'admires') return { of: 'pot', side: drinkers.findIndex(({ potted }) => potted) };
    if (patrol.blames !== null) return { of: 'blames', side: patrol.blames };
    for (const [of, what] of [['sleeps', 'asleep'], ['dieter', 'lent'], ['cow', 'cow']]) {
        const side = drinkers.findIndex((drinker) => drinker[what]);
        if (side >= 0) return { of, side };
    }
    return null;
}

/** The two of them, or what they always do before they do anything. */
function drawTwo(ctx, run) {
    [0, 1].forEach((side) => {
        const ritual = run.rituals?.[side];
        if (ritual?.acting) ritual.drawFigure(ctx, SPOTS[side], FLOOR);
        else drawDrinker(ctx, run, side);
    });
}

/** Beside the tent, where it goes to the fair and to the loo; both of them are far away. */
function drawFar(ctx, time, day) {
    if (view.wing < 100) return;
    if (!day) inLight(ctx, 'dusk', () => drawFerrisWheel(ctx, -112, GRASS + 2, time));
    inLight(ctx, day ? null : 'night', () => drawHouse(ctx, 393, GRASS - 32, time));
    box(ctx, day ? [5, 4, 2] : [2, 2, 1], 404, GRASS + 2, 12, 2);
}
