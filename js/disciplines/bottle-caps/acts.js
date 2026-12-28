import * as voices from '../../shared/tent/tentSounds.js';
import { playAngel, playFart, playHic, playSnore, playYodel } from '../../shared/trickSounds.js';
import { blow } from './moments.js';
import * as noises from './trickNoises.js';

// The tricks as they happen: what the cap does, what can be heard, and what comes after it. What there is to
// see is in trickViews.js; both work from the same clock, so everything fits together. Seconds.

export const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
export const ease = (p) => p * p * (3 - 2 * p);

const TROT = 0.42;                      // m/s, with a cap in the beak
export const BEATS = {
    tugs: [0.6, 0.9, 1.2], tug: 0.18, back: 2.1,        // three times at the mat, and later it was never here
    teeters: 0.3, inhales: 1.1, gulp: 1.3, hic: 1.65,   // at the edge, across the table, down the neck, and up again
    lands: 0.8, picks: 1.1,                             // the hen
    blows: [0.6, 1.25],                                 // both barrels
    sings: 0.85, hop: 0.6,                              // `hop`: a jump is slower than life
    rises: 0.8, gives: 1.9                             // the angel
};
/** When she is there with it. */
export const arrives = ({ far }) => BEATS.picks + far / TROT;

/** How much of its way the mat has gone, 0 to 1: tug, tug, tug. */
export function pulled(age) {
    const { tugs, tug, back } = BEATS;
    return tugs.reduce((sum, at) => sum + ease(part(age, at, at + tug)), 0) / tugs.length - ease(part(age, back, back + 0.35));
}

/**
 * until   s (or a function of the plan) that the trick has the stage for itself
 * lasts   s that there is something of it to see
 * pace    how fast the time goes on the table meanwhile
 * beats   [s, what happens(run, plan)]
 * move    every frame
 * then    what comes next
 */
export const ACTS = {
    regular: {
        until: 1.75, lasts: 2.85,
        beats: [
            [0.15, (run) => noises.playWhistle(run.synth)],
            ...BEATS.tugs.map((at) => [at, (run) => noises.playDrag(run.synth)]),
            [1.5, (run) => run.tent.react('toast', 1.4)]
        ],
        then(run, plan) {
            run.table.chalk(run.cap, plan.points);
            run.count();
        }
    },
    turbo: {
        until: 2, lasts: 2.6,
        beats: [
            [0, (run) => { run.cap.held = true; voices.playGasp(run.synth); run.tent.react('gasp', 0.4); }],
            [BEATS.teeters, (run) => { noises.playInhale(run.synth); run.tent.react('lean', 0.9); }],
            [BEATS.inhales, (run) => noises.playPock(run.synth)],
            [BEATS.gulp, (run) => noises.playGulp(run.synth)],
            [BEATS.hic, (run) => { playHic(run.synth); run.tent.react('jolt', 0.3); }]
        ],
        move(run, { from, to }, age) {
            const { cap } = run;
            const p = part(age, BEATS.teeters, BEATS.inhales) ** 2;
            [cap.x, cap.z] = [from.x + (to.x - from.x) * p, from.z + (to.z - from.z) * p];
            cap.vx = cap.vz = 0;
            if (p === 1) cap.held = false;
        },
        then(run) {
            run.hiccups[run.current] = true;
            run.count();
        }
    },
    charmer: {
        until: (plan) => arrives(plan) + 0.35, lasts: (plan) => arrives(plan) + 1.3,
        beats: [
            [0, (run, plan) => { // if she is here already, she is the one
                const hen = run.table.things.find(({ id }) => id === 'hen');
                if (!hen) return;
                plan.comesFrom = { x: hen.x, z: hen.z };
                hen.away = true;
            }],
            [0.05, (run) => noises.playKiss(run.synth)],
            [0.4, (run) => noises.playFlutter(run.synth)],
            [BEATS.lands, (run) => { run.tent.react('swoon', 2); run.cap.held = true; }],
            [BEATS.picks - 0.15, (run) => noises.playPeck(run.synth)],
            [BEATS.picks, (run) => { run.cap.hidden = true; }],
            [BEATS.picks + 0.05, (run, plan) => noises.playTrot(run.synth, plan.far / TROT)]
        ],
        move(run, { from, to, far }, age) {
            if (age < BEATS.picks) return;
            const p = part(age, BEATS.picks, arrives({ far }));
            [run.cap.x, run.cap.z] = [from.x + (to.x - from.x) * p, from.z + (to.z - from.z) * p];
        },
        then(run) {
            run.cap.held = run.cap.hidden = false;
            run.table.write();
            noises.playPock(run.synth);
            noises.playFlutter(run.synth, 0.35);
            run.count();
        }
    },
    fart: {
        until: 1.9, lasts: 2.9,
        beats: [
            [0.05, (run) => noises.playTurn(run.synth)],
            ...BEATS.blows.map((at, i) => [at, (run, plan) => {
                blow(run.cap, plan.angle, i ? plan.second : plan.first);
                playFart(run.synth);
                noises.playWind(run.synth);
                run.shakeTimer = 0.16;
                run.tent.react('nose', 2);
                if (i) voices.playYuck(run.synth);
            }])
        ],
        then: (run) => run.count()
    },
    yodel: {
        until: ({ air }) => BEATS.sings + air / BEATS.hop, lasts: ({ air }) => BEATS.sings + air / BEATS.hop + 0.4,
        pace: (age) => (age < BEATS.sings ? 0.05 : BEATS.hop),
        beats: [
            [0, (run) => { playYodel(run.synth); run.tent.react('pogo', 1.3); }],
            ...[0.2, 0.45, 0.7].map((at) => [at, (run) => { noises.playRattle(run.synth); run.shakeTimer = 0.1; }]),
            [BEATS.sings, (run, { air }) => { run.cap.air = air; noises.playHop(run.synth); }]
        ],
        then(run) {
            run.enter('SLIDE');
            run.age = 0.5; // it has been flicked a while ago
        }
    },
    lucky: {
        until: 2.45, lasts: 2.45, // then it stays, and holds the hand
        beats: [
            [0, (run) => voices.playGroan(run.synth)],
            [BEATS.rises, (run) => { run.cap.hidden = true; playAngel(run.synth); run.tent.react('gasp', 1); }],
            [BEATS.gives, (run) => { noises.playPock(run.synth); run.tent.react('toast', 1); voices.playOvation(run.synth, 0.3, 0.1); }]
        ],
        then: (run) => run.flickAgain()
    },
    sleeper: { lasts: Infinity, beats: [[0, (run) => noises.playYawn(run.synth)], [0.9, (run) => playSnore(run.synth)]] },
    liver: { lasts: 1.5, beats: [[0.14, (run) => { noises.playIron(run.synth); run.shakeTimer = 0.12; }]] }
};

const value = (each, plan) => (typeof each === 'function' ? each(plan) : each);
export const untilOf = (show) => value(ACTS[show.id].until, show);

/** The trick that can be seen just now, or null: { id, by, age, ...its plan }. */
export function showOf({ show, time }) {
    if (!show) return null;
    const age = Math.floor((time - show.at) * 12 + 1e-6) / 12;
    return age < value(ACTS[show.id].lasts, show) ? { ...show, age } : null;
}
