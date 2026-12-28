import { drawText, textWidth } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { box } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { GRANDPA_LOOK, getLook } from '../../shared/athlete/looks.js';
import { drawVessel, lipOf } from '../../shared/athlete/drinks/vessels.js';
import { inLight } from '../../render/light.js';
import { drawn } from '../../render/phases.js';
import { note, snoreBubble } from '../../shared/trickArt.js';
import { stanceAt } from '../../shared/promille.js';
import { GUESTS } from './guests.js';
import { ME, OPA, TOP, floorOf, pretzel, standing } from './table.js';
import { DOES } from './Toast.js';
import { showOf, trickPose, witnessPose } from './trickPoses.js';
import { drawBehindTrick } from './trickViews.js';

// The people at table four. While the band plays they are one: arm in arm, to the left and to the right, and whoever sits
// down is part of it. When it stops, they are five guests who might mean you. And in between they do what people do
// who have a table, a basket of pretzels and an evening together.

const RISE = 9;                 // px that somebody gets up to call out a toast
const SPELL = 2.6;              // s for one of the small things they do for each other
const HOLDS = 'giorgi';         // a horn has no feet: he never puts it down
const LEFT_OF_ME = 'giorgi';
const PLACES = [230, 56, 98];   // of those who wait, behind the bench, in the order in which they are taken
const IRON = [5, 5, 6];
const ASIDE = 30;               // px that a bubble may move away from its mouth to be read

/** Which eyes look from one place on the bench to another. */
const looks = (from, to) => (to < from ? 'side' : 'open');
const flip = (time, pace) => Math.floor(time * pace) % 2;
const wave = (time, pace) => Math.sin(time * pace);

/** Where the hand has to be so that the rim is at the lips, as poses put it (from the middle of the shoulders). */
function atLips(name, turn) {
    const lip = lipOf(name, 0, 0, { turn });
    return { x: 2 - lip.x, y: -7 - lip.y };
}

/** Arm in arm, one side for every bar. All of them the same way, or somebody falls off the bench. */
function linked(beat, i, id) {
    const lean = Math.sin((beat / 3) * Math.PI);
    const sings = Math.floor(beat / 1.5 + i * 0.5) % 2 === 0;
    return {
        sway: Math.round(lean * 5), neck: { x: Math.round(lean * 2), y: 0 }, bob: beat % 3 < 0.6 ? 1 : 0,
        free: i ? { x: -20, y: 9 } : { x: -7, y: 8 }, right: { x: 6, y: 9 }, // the left hand goes through under the neighbour's arm
        mouth: id === 'tanaka' ? (sings ? 'smile' : 'flat') : sings ? 'yodel' : 'grin', eyes: i % 3 === Math.floor(beat / 6) % 3 ? 'shut' : undefined
    };
}

/** Lan counts: glasses up and down until the fourth beat, and for a moment after it. */
const counts = (toast) => Boolean(toast.custom.counts) && (toast.does === DOES.CLINK || (toast.does === DOES.DRINK && toast.age < 0.22 && toast.result?.during === DOES.CLINK));
/** How far the empty glass is on its way to the table, 0..1. */
const sinks = ({ moment }) => (moment ? Math.min(1, moment.age / moment.lasts) : 1);
/** A box is held on both sides, and the flat edge is at the lips. */
const bothHands = (level) => ({ right: { x: 7, y: -3 }, free: { x: -7, y: -3 }, holds: { turn: 0, level, both: true }, mouth: 'flat' });

/** Nobody moves. Only the eyes go from one to the next. */
const still = (time, i) => ({ free: { x: -10, y: 17 }, right: { x: 10, y: 17 }, eyes: flip(time + i * 0.7, 0.9) ? 'side' : undefined, mouth: 'flat' });

/** What somebody does who does not mean you. `t` goes from 0 to about 1. */
const FEINTS = {
    hat: (t) => ({ right: { x: 9, y: -14 - Math.round(Math.sin(Math.min(1, t) * Math.PI) * 5) }, lift: -Math.round(Math.sin(Math.min(1, t) * Math.PI) * 6), neck: { x: 1, y: t > 0.25 && t < 0.75 ? 2 : 0 }, eyes: 'shut', mouth: 'smile' }),
    counts: (t) => ({ right: { x: 5 + Math.floor(t * 4) * 4, y: 1 - (Math.floor(t * 8) % 2) * 3 }, eyes: 'side', mouth: Math.floor(t * 8) % 2 ? 'oh' : 'flat', points: true }),
    speech: (t) => ({ right: { x: 13, y: -3 }, free: { x: -11, y: 6 }, up: 4, eyes: 'up', mouth: Math.floor(t * 9) % 2 ? 'oh' : 'grin', holds: { turn: 0 } }),
    hums: (t) => ({ free: { x: -4, y: 8 }, right: { x: 5, y: 9 }, sway: Math.round(Math.sin(t * 7) * 3), eyes: 'shut', mouth: 'kiss', notes: true }),
    polishes: (t) => ({ free: { x: 4, y: 11 }, right: { x: 9 + Math.round(Math.sin(t * 18) * 2), y: 11 }, neck: { x: 1, y: 2 }, eyes: 'open', mouth: 'smile', cloth: true })
};

/**
 * What they do for each other while nothing else is going on, and while somebody else has to drink: `who` takes part,
 * `pose` says what each of them does at the time p (0 to 1).
 */
const SMALL_THINGS = [
    { // half of it for the neighbour
        who: ['hinnerk', 'lan'],
        pose: (p) => ({
            hinnerk: { right: { x: 10 + Math.round(Math.min(1, p * 3) * 8), y: 7 }, free: { x: -4, y: 5 }, eyes: 'open', mouth: p > 0.5 && flip(p, 24) ? 'grin' : 'smile', bread: p < 0.45 ? 'right whole' : 'free left' },
            lan: { free: p < 0.45 ? { x: -10 - Math.round(p * 16), y: 8 } : { x: -3, y: -3 }, eyes: p < 0.5 ? 'side' : 'shut', mouth: p > 0.55 && flip(p, 20) ? 'oh' : 'grin', bread: p < 0.45 ? null : 'free right' }
        })
    },
    { // to you
        who: ['astrid', 'tanaka'],
        pose: (p) => {
            const near = p < 0.25 ? p * 4 : p > 0.8 ? 0.4 : 1;
            return {
                astrid: { right: { x: 9 + Math.round(near * 8), y: 1 }, holds: { turn: near === 1 ? 1 : 0 }, eyes: 'open', mouth: 'grin' },
                tanaka: { free: { x: -9 - Math.round(near * 6), y: 2 }, right: { x: 9, y: 16 }, holds: { turn: 0, free: true }, eyes: 'side', mouth: 'smile', neck: { x: 0, y: p > 0.4 && p < 0.7 ? 2 : 0 } }
            };
        }
    },
    { // that one about the bus
        who: ['lan', 'giorgi'],
        pose: (p) => ({
            lan: { sway: 4, neck: { x: 4, y: 1 }, right: { x: 5, y: -4 }, eyes: 'open', mouth: flip(p, 14) ? 'oh' : 'flat' },
            giorgi: p < 0.45 ? { neck: { x: -3, y: 1 }, eyes: 'side', mouth: 'flat' } : { neck: { x: 0, y: -1 }, bob: flip(p, 18), eyes: 'shut', mouth: 'yodel' }
        })
    },
    { // herring for grandpa; he does not wake up for it
        who: ['tanaka', 'opa'],
        pose: (p) => ({
            tanaka: { right: { x: 10 + Math.round(Math.min(1, p * 2.4) * 9), y: 1 }, eyes: 'open', mouth: 'smile', fish: p > 0.1 && p < 0.55 },
            opa: { mouth: p > 0.35 && p < 0.55 ? 'oh' : p > 0.55 && flip(p, 16) ? 'grin' : 'flat' }
        })
    },
    { // pine. He has thought so
        who: ['tanaka'], pose: (p) => ({ tanaka: { free: { x: -9, y: 15 }, right: { x: 11, y: 15 }, neck: { x: 0, y: 5 }, eyes: p > 0.6 ? 'shut' : 'open', mouth: p > 0.6 ? 'grin' : 'flat', knocks: true } })
    }
];

function smallThing(run, id) {
    const t = run.time + 0.4;
    const n = Math.floor(t / SPELL) % SMALL_THINGS.length;
    const { who, pose } = SMALL_THINGS[n];
    if (!who.includes(id) || (run.caller && who.includes(run.caller) && run.busy)) return null;
    return pose((drawn(t) % SPELL) / SPELL)[id];
}

/** How one of the five sits there. */
export function poseOf(run, guest, i) {
    const time = drawn(run.time);
    const { id, vessel } = guest;
    const { phase, toast } = run;
    const calls = run.caller === id;
    if (run.arms) return linked(run.beat, i, id);
    if (phase === 'OVER') return { arms: undefined, right: { x: 12, y: -5 - flip(time + i * 0.2, 5) * 3 }, bob: flip(time + i * 0.3, 5) * 2, holds: { turn: 0 }, mouth: 'yodel', eyes: i % 2 ? 'shut' : 'wide' };
    if (phase === 'TOAST' && toast) {
        const { does, age, feint } = toast;
        if (does === DOES.LURK) {
            if (run.shamed) return { ...still(time, i), eyes: 'wide', mouth: i % 2 ? 'oh' : 'grin', neck: { x: guest.seat < ME ? 2 : -2, y: 0 } };
            if (feint?.who === id) return FEINTS[feint.how](drawn(toast.quiet - feint.at) / (feint.until - feint.at));
            return still(time, i);
        }
        if (does === DOES.CALL || does === DOES.WRONG) {
            if (calls) return { up: Math.round(Math.min(1, (drawn(age) + 0.09) / 0.17) * RISE), right: { x: 13, y: -7 }, free: { x: -12, y: 7 }, holds: { turn: 0 }, eyes: 'wide', brows: does === DOES.WRONG ? 'worried' : undefined, mouth: does === DOES.WRONG ? 'oh' : flip(time, 6) ? 'yodel' : 'grin' };
            if (does === DOES.WRONG && id === run.friend) return { sway: id === LEFT_OF_ME ? 5 : -5, neck: { x: id === LEFT_OF_ME ? 4 : -4, y: 1 }, [id === LEFT_OF_ME ? 'right' : 'free']: { x: id === LEFT_OF_ME ? 6 : -6, y: -5 }, eyes: looks(guest.seat, ME), mouth: flip(time, 7) ? 'oh' : 'flat' };
            return { ...still(time, i), eyes: 'wide', mouth: does === DOES.WRONG ? 'grin' : 'flat', bob: does === DOES.WRONG ? flip(time + i * 0.1, 8) : 0 };
        }
        if (counts(toast)) return { up: calls ? RISE : 3, right: { x: 14, y: -3 - (toast.beat % 2) * 3 }, holds: { turn: toast.beat === 3 ? 1 : 0 }, mouth: flip(age, 8) ? 'yodel' : 'oh', eyes: calls ? looks(guest.seat, ME) : 'wide' };
        if (does === DOES.CLINK) return { up: calls ? RISE : 3, right: { x: 14, y: -5 }, holds: { turn: age > 0.15 ? 1 : 0 }, mouth: 'yodel', eyes: 'wide' };
        if (does === DOES.LOOK && calls) return { up: 3, right: { x: 11, y: 4 + Math.round(sinks(toast) * 9) }, holds: { turn: 0, level: 0 }, neck: { x: -2, y: 0 }, eyes: looks(guest.seat, ME), brows: toast.age > 0.4 ? 'worried' : undefined, mouth: 'smile' };
        if (does === DOES.DRINK && id === run.friend && toast.moment) return { ...still(time, i), eyes: 'wide', mouth: 'oh', neck: { x: guest.seat < ME ? 3 : -3, y: 0 } }; // they can see it as well
        if (calls) {
            const left = Math.max(0, toast.left - 0.12);
            const turn = -2 - Math.round((1 - left) * 3);
            const gulp = { at: (time * 3) % 1 };
            if (vessel === 'masu') return { up: 4, ...bothHands(left), eyes: toast.hands === 1 ? looks(guest.seat, ME) : 'shut', gulp }; // he has seen it
            return { up: 4, right: atLips(vessel, turn), holds: { turn, level: left }, eyes: 'shut', gulp, mouth: 'flat' };
        }
    }
    if (phase === 'DOWN' && run.last) {
        const { good } = run.last;
        const nods = Math.floor(run.age * 7) % 2;
        if (calls && run.last.met && run.age < 0.5) return { right: { x: 11, y: 14 }, free: { x: -11, y: 12 }, neck: { x: -2, y: 0 }, eyes: looks(guest.seat, ME), mouth: 'grin' };
        if (calls) return { up: Math.max(0, Math.round(4 - run.age * 12)), right: { x: 11, y: 15 }, free: { x: -11, y: 12 }, neck: good ? { x: 0, y: nods * 2 } : { x: nods * 4 - 2, y: 0 }, eyes: good ? 'shut' : looks(guest.seat, ME), mouth: good ? 'grin' : 'flat' };
        if (id === run.friend) return good
            ? { sway: id === LEFT_OF_ME ? 5 : -5, [id === LEFT_OF_ME ? 'right' : 'free']: { x: id === LEFT_OF_ME ? 25 : -25, y: 1 + nods * 2 }, eyes: looks(guest.seat, ME), mouth: 'grin' } // well done
            : { neck: { x: id === LEFT_OF_ME ? 3 : -3, y: 0 }, eyes: looks(guest.seat, ME), mouth: 'smirk' };
        return { right: { x: 7, y: 6 }, free: { x: nods ? -7 : -4, y: 6 }, mouth: 'grin', bob: nods };
    }
    return { free: { x: -10, y: 16 }, right: { x: 10, y: 16 }, mouth: undefined, bob: flip(time + i * 0.37, 1.1), ...smallThing(run, id) };
}

/** Whoever's turn it is. */
function mine(run) {
    const time = drawn(run.time);
    const { phase, toast, age } = run;
    const base = { act: { handsFree: true } };
    if (run.arms) return { ...base, ...linked(run.beat, 3, null) };
    if (phase === 'OVER') return { ...base, arms: 'up', eyes: 'wink', mouth: flip(time, 5) ? 'yodel' : 'grin', bob: flip(time, 5) };
    if (phase === 'TOAST' && toast) {
        const { does } = toast;
        if (does === DOES.LURK) return run.shamed ? { ...base, up: 5, right: { x: 11, y: -8 }, free: { x: -9, y: 12 }, eyes: 'wide', brows: 'worried', mouth: 'wail', flush: 2 }
            : { ...base, free: { x: -9, y: 17 }, right: { x: 9, y: 17 }, eyes: ['side', undefined, 'wide', undefined][Math.floor(time * 1.7) % 4], mouth: 'flat', sweat: toast.quiet > 1.6 };
        if (does === DOES.CALL) return { ...base, free: { x: -9, y: 15 }, right: { x: 9, y: 15 }, eyes: 'wide', mouth: 'oh', brows: toast.age > 1 ? 'worried' : undefined };
        if (does === DOES.WRONG) return { ...base, free: { x: -9, y: 15 }, right: { x: 4, y: -5 }, eyes: 'sad', mouth: 'wail', flush: 3 };
        if (counts(toast)) { // the lower one of the two is the polite one
            const low = toast.result?.what === 'custom';
            return { ...base, up: low ? 0 : 4, right: { x: 13, y: low ? 3 : -3 - (toast.beat % 2) * 3 }, free: { x: -10, y: 10 }, holds: { turn: low ? 1 : 0, level: 1 }, neck: { x: 0, y: low ? 2 : 0 }, eyes: low ? 'shut' : 'wide', mouth: low ? 'smile' : 'yodel' };
        }
        if (does === DOES.LOOK) {
            const low = Math.round(sinks(toast) * 9);
            return { ...base, right: { x: 11, y: 4 + low }, free: { x: -10, y: 14 }, holds: { turn: 0, level: 0 }, eyes: 'up', mouth: 'oh', neck: { x: 0, y: 1 } }; // so busy with that glass
        }
        if (does === DOES.CLINK) return { ...base, up: 4, right: { x: 13, y: -5 }, free: { x: -10, y: 10 }, holds: { turn: toast.age > 0.15 ? 1 : 0, level: 1 }, eyes: 'wide', mouth: 'yodel' };
        const turn = toast.drinks ? -2 - Math.round((1 - toast.left) * 3) : 0;
        const missed = toast.result?.what === 'missed' && toast.clock - toast.result.clock < 0.5;
        if (missed) return { ...base, right: { x: 12, y: 0 }, free: { x: -11, y: 2 }, holds: { turn: 0, level: toast.left }, eyes: 'dizzy', mouth: 'wail', neck: { x: -1, y: -1 }, iced: toast.plan.guest.vessel === 'tumbler' };
        if (toast.hands === 2) return { ...base, ...bothHands(toast.left), eyes: 'wide', puff: flip(time, 6) + 1, gulp: { at: (time * 3) % 1 } };
        if (toast.drinks) return { ...base, right: atLips(toast.plan.guest.vessel, turn), free: { x: -12, y: 15 }, holds: { turn, level: toast.left }, eyes: 'wide', mouth: 'flat', puff: flip(time, 6) + 1, gulp: { at: (time * 3) % 1 } };
        return { ...base, right: { x: 11, y: 2 }, free: { x: -10, y: 14 }, holds: { turn: 0, level: toast.left }, eyes: 'open', mouth: 'oh' };
    }
    if (phase === 'DOWN' && run.last) {
        const { good } = run.last;
        if (run.last.met && age < 0.5) return { ...base, right: { x: 11, y: 14 }, free: { x: -10, y: 14 }, holds: { turn: 0, level: 0 }, eyes: 'mug', mouth: 'grin', neck: { x: 2, y: 0 } };
        return good ? { ...base, right: { x: 12, y: 15 }, free: { x: -9, y: -4 }, eyes: 'shut', mouth: age < 0.4 ? 'oh' : 'grin', wipes: true } : { ...base, right: { x: 12, y: 15 }, free: { x: -10, y: 15 }, eyes: 'dizzy', mouth: 'flat', puff: 2 };
    }
    return { ...base, free: { x: -10, y: 16 }, right: { x: 10, y: 16 } };
}

/** He goes along with all of it. Only a mistake opens one of his eyes. */
function grandpas(run) {
    const time = drawn(run.time);
    const asleep = { eyes: 'shut', neck: { x: -1, y: 2 }, free: { x: -8, y: 16 }, right: { x: 8, y: 16 }, mouth: 'flat' };
    if (run.arms) return { ...asleep, ...linked(run.beat, 5, 'tanaka'), eyes: 'shut', mouth: 'flat', neck: { x: Math.round(Math.sin((run.beat / 3) * Math.PI) * 3), y: 2 } };
    if (run.toast?.feint?.who === 'opa') return { ...asleep, neck: { x: -1, y: 1 }, mouth: flip(time, 6) ? 'oh' : 'flat', brows: 'worried' }; // he reads, page by page
    if (run.woken && run.time < run.woken) return { ...asleep, eyes: 'wink', brows: 'angry', neck: { x: 0, y: 0 } };
    return { ...asleep, neck: { x: -1, y: 2 + (wave(time, 1.9) > 0 ? 1 : 0) }, ...smallThing(run, 'opa') };
}

/** Which of the `count` people behind the bench calls something out while that guest talks: whoever stands well away from the big cloud. Null: nobody. */
export function whoShouts(count, guest, random = Math.random) {
    const away = (k) => Math.abs(PLACES[k] - guest.seat);
    const others = PLACES.slice(0, count).map((_, k) => k).sort((a, b) => away(b) - away(a));
    if (!others.length || away(others[0]) < 20) return null;
    const far = others.filter((k) => away(k) > 100);
    return far.length ? far[Math.floor(random() * far.length)] : others[0];
}

/** Whoever is next stands behind the bench and learns by heart. */
export function waiting(run) {
    const { players, current } = run;
    return players.map((_, n) => n).filter((n) => n !== current).map((n, k) => ({ player: players[n], x: PLACES[k], id: `waits ${k}` }));
}

function drawWaiting(ctx, run, at) {
    const time = drawn(run.time);
    const { prompt } = run;
    inLight(ctx, run.tent.light ?? 'dusk', () => waiting(run).forEach(({ player, x, id }, k) => {
        const shouts = prompt?.who === id && run.time >= prompt.from;
        const look = getLook(player.look);
        const moves = run.arms ? { sway: Math.round(Math.sin((run.beat / 3) * Math.PI) * 4) } : {};
        at.set(id, drawFrontFigure(ctx, look, x, floorOf(look) - 11 - (shouts ? 3 : 0), {
            time, shadow: false, act: { handsFree: true }, free: { x: -9, y: 17 }, right: { x: 9, y: 17 }, bob: flip(time + k * 0.4, 1.2),
            eyes: run.shamed ? 'wide' : flip(time + k, 0.8) ? 'side' : undefined, mouth: shouts ? (flip(time, 8) ? 'yodel' : 'oh') : run.shamed ? 'grin' : undefined, flush: stanceAt(player.promille, time).flush, ...moves
        }));
    }));
}

const skinOf = (look) => (look.gloves ? rgb(look.gloves) : rgb(look.skin.base));

/** The small things that somebody holds. */
function drawInHand(ctx, look, pose, at, vessel) {
    const { right, hand: free, head } = at;
    const grip = pose.holds?.free ? free : right;
    if (pose.holds && grip && vessel) {
        const { turn = 0, level = 1, both = false } = pose.holds;
        if (both && free) { // between them, and most of the chin behind it
            drawVessel(ctx, vessel, (free.x + right.x) >> 1, right.y + 1, { level });
            for (const x of [free.x - 1, right.x - 3]) {
                box(ctx, '#000000', x, right.y - 1, 6, 6);
                box(ctx, skinOf(look), x + 1, right.y, 4, 4);
            }
            return;
        }
        drawVessel(ctx, vessel, grip.x, grip.y, { turn, level });
        box(ctx, '#000000', grip.x - 2, grip.y - 1, 6, 5); // the fingers round it
        box(ctx, skinOf(look), grip.x - 1, grip.y, 4, 3);
    }
    if (pose.iced) { // so that is what it is there for
        box(ctx, '#000000', head.x + 4, head.y + 4, 8, 7);
        box(ctx, [5, 7, 7], head.x + 5, head.y + 5, 6, 5);
        box(ctx, '#FFFFFF', head.x + 5, head.y + 5, 3, 2);
    }
    if (pose.points && right) {
        box(ctx, '#000000', right.x + 1, right.y - 6, 4, 7);
        box(ctx, skinOf(look), right.x + 2, right.y - 5, 2, 6);
    }
    if (pose.notes) for (let i = 0; i < 2; i++) note(ctx, head.x + 18 + i * 8, head.y - 6 - i * 7 - flip(i * 0.3 + at.time, 3) * 2, '#FFFFFF');
    if (pose.cloth && right) {
        drawVessel(ctx, 'masu', right.x - 5, right.y + 1, { level: 1 });
        box(ctx, '#000000', right.x - 3, right.y - 2, 8, 6);
        box(ctx, [7, 7, 7], right.x - 2, right.y - 1, 6, 4);
        box(ctx, [6, 0, 1], right.x - 2, right.y + 1, 6, 1);
    }
    if (pose.bread) {
        const [which, half] = pose.bread.split(' ');
        const { x, y } = which === 'right' ? right : free;
        pretzel(ctx, x - 4, y - 5, { whole: 0, left: -1, right: 1 }[half]);
    }
    if (pose.fish && right) {
        box(ctx, '#000000', right.x - 1, right.y - 7, 11, 5);
        box(ctx, [5, 6, 7], right.x, right.y - 6, 7, 3);
        box(ctx, [3, 4, 6], right.x, right.y - 6, 7, 1);
        box(ctx, [5, 6, 7], right.x + 7, right.y - 6 + flip(at.time, 5), 2, 2);
        box(ctx, '#000000', right.x + 1, right.y - 5, 1, 1);
    }
    if (pose.knocks && right) for (const dx of [-4, 5]) if (flip(at.time, 4)) box(ctx, '#FFFFFF', right.x + dx, right.y - 5, 1, 2);
}

/** What did not go where it should have: it stays there until tomorrow. */
const SPOTS = [[-1, 21], [6, 25], [-6, 26], [3, 29], [-3, 24]];
function drawStains(ctx, stains, { head }) {
    stains.forEach((tone, i) => {
        const [dx, dy] = SPOTS[i % SPOTS.length];
        const [x, y] = [head.x + 7 + dx, head.y + dy];
        if (y > TOP - 3) return;
        box(ctx, tone, x, y, 4, 2);
        box(ctx, tone, x + 1, y - 1, 2, 4);
        box(ctx, tone, x + 5, y + 2, 1, 1);
    });
}

/** Two hands on the wood: that is what "hands off" looks like. */
function drawOnWood(ctx, look, x, half = 10) {
    for (const dx of [-half - 3, half - 2]) {
        box(ctx, '#000000', x + dx - 1, TOP - 3, 8, 7);
        box(ctx, skinOf(look), x + dx, TOP - 2, 6, 5);
        for (const f of [1, 3, 5]) box(ctx, rgb(look.gloves ? [5, 5, 6] : look.skin.shade), x + dx + f, TOP + 1, 1, 2);
    }
}

/**
 * Everybody on the bench, from left to right, each in front of the one before: that is how arms link.
 * @returns {{at: Map<string, object>, hands: (() => void)[]}} where everybody's head is, and what has to be drawn once the table is there
 */
export function drawCompany(ctx, run) {
    const time = drawn(run.time);
    const at = new Map();
    drawWaiting(ctx, run, at);
    drawBehindTrick(ctx, run, at);
    const hands = [];
    const seat = (id, look, x, { up = 0, holds, ...pose }, vessel) => {
        const always = id === HOLDS && !holds && !pose.notes;
        const all = { time, shadow: false, ...pose, ...(always ? { right: pose.right && pose.right.x > 12 ? pose.right : { x: 9, y: 7 } } : {}) };
        const where = drawFrontFigure(ctx, look, x, floorOf(look) - up, all);
        where.time = time;
        at.set(id, where);
        const flat = pose.right?.y >= 16 && pose.free?.y >= 16;
        if (flat && !always) hands.push(() => drawOnWood(ctx, look, x));
        const grips = holds ?? (always && !(run.busy && run.caller === id && run.phase === 'DOWN' && run.age < 0.3) ? { turn: 0 } : null);
        drawInHand(ctx, look, { ...pose, holds: grips }, where, vessel);
    };
    if (run.ritual?.acting) sit(ctx, run, seat, at, time); // whatever comes with it (Alois has a bus) goes by behind the others
    GUESTS.forEach((guest, i) => {
        if (guest.seat > ME && !at.has('me')) sit(ctx, run, seat, at, time);
        seat(guest.id, guest.look, guest.seat, witnessPose(run, guest, i, poseOf(run, guest, i), ME), guest.vessel);
    });
    if (run.coach) return { at, hands }; // he has got up, for once, and has something to say
    seat('opa', GRANDPA_LOOK, OPA, grandpas(run), null);
    const { head } = at.get('opa');
    if (!(run.woken && run.time < run.woken) && run.toast?.feint?.who !== 'opa') snoreBubble(ctx, head.x - 2, head.y + 9, 2 + Math.round((wave(time, 2.4) + 1) * 1.5));
    return { at, hands };
}

function sit(ctx, run, seat, at, time) {
    const { player } = run;
    const own = getLook(player.look);
    const look = showOf(run)?.id === 'liver' ? { ...own, gloves: IRON } : own; // one can see what that hand is made of
    if (run.ritual?.acting) {
        at.set('me', run.ritual.drawFigure(ctx, ME, floorOf(look)));
        return;
    }
    const { flush, sway = 0 } = stanceAt(player.promille, time);
    const pose = trickPose(run, mine(run));
    const comes = run.phase === 'COMES' ? Math.round(Math.max(0, 1 - run.age / 0.3) * 16) : 0;
    seat('me', look, ME, { ...pose, up: (pose.up ?? 0) - comes, flush: Math.max(flush, pose.flush ?? 0), sway: (pose.sway ?? 0) + (run.arms ? 0 : sway) }, run.toast?.plan.guest.vessel);
    drawStains(ctx, run.stains[run.current], at.get('me'));
}

/** What stands in front of each of them, unless they have it in their hand. */
export function drawVessels(ctx, run, hops) {
    for (const [i, { id, vessel, seat, on }] of GUESTS.entries()) {
        if (id === HOLDS) continue;
        const { holds, cloth } = poseOf(run, GUESTS[i], i);
        if (holds || cloth) continue;
        const empty = run.caller === id && run.phase === 'DOWN';
        standing(ctx, vessel, seat + on, { level: empty ? 0 : 1, up: hops });
    }
}

/**
 * Something that somebody says: white is talk, gold is a toast. `x`: over whose head; `far`: from behind the bench.
 * `taken`: bubbles that are there already, [x, y, w, h] each; what would cover one of them is not said.
 */
export function drawSpeech(ctx, text, x, y, { gold = false, pops = 0, far = false, taken = [] } = {}) {
    ctx.font = gold ? 'bold 12px monospace' : far ? '6px monospace' : 'bold 8px monospace';
    const w = textWidth(text, ctx.font) + (gold ? 14 : 8);
    const h = gold ? 18 : far ? 9 : 12;
    const top = Math.round(y) - h - 4 - pops;
    const inside = (at) => Math.max(5, Math.min(315 - w, at));
    const wants = inside(Math.round(x) - (w >> 1));
    const near = (at) => Math.abs(at - wants);
    const left = [wants, ...taken.flatMap(([tx, , tw]) => [tx - w - 3, tx + tw + 3])].map(inside).sort((a, b) => near(a) - near(b)) // steps aside, but not away from its mouth
        .find((at) => near(at) <= ASIDE && !taken.some(([tx, ty, tw, th]) => at < tx + tw + 3 && at + w + 3 > tx && top < ty + th + 6 && top + h + 6 > ty));
    if (left === undefined) return;
    taken.push([left, top, w, h]);
    const face = gold ? [7, 6, 1] : far ? [6, 6, 6] : '#FFFFFF';
    if (gold) for (let i = 1; i < w - 3; i += 6) for (const [ry, dy] of [[top - 3, 1], [top + h - 1, 0]]) { // a cloud that is excited
        box(ctx, '#000000', left + i, ry, 5, 4);
        box(ctx, face, left + i + 1, ry + dy, 3, 3);
    }
    box(ctx, '#000000', left - 1, top - 1, w + 2, h + 2);
    box(ctx, face, left, top, w, h);
    if (gold) box(ctx, [7, 7, 5], left, top, w, 1);
    const tail = Math.max(left + 3, Math.min(left + w - 6, Math.round(x)));
    box(ctx, '#000000', tail - 2, top + h, 6, 5);
    box(ctx, face, tail - 1, top + h - 1, 4, 5);
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    drawText(ctx, text, left + (w >> 1), top + h - (gold ? 4 : 2));
    ctx.textAlign = 'left';
}
