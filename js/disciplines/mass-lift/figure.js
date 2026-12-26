import { FINALE } from './timing.js';

// How somebody looks who holds two and a half kilos at the end of an arm: the pose for
// drawFrontFigure(), from what the run is doing.

const TURN = 0.56;        // rad at the red ends of the post: 14 px up or down at the hand
const ease = (t) => { const p = Math.max(0, Math.min(1, t)); return p * p * (3 - 2 * p); };
const beat = (time, pace) => (Math.floor(time * pace) % 2 ? 1 : -1);

export const angleOf = (height) => Math.max(-1.05, Math.min(0.75, height * TURN));

/** From the hand-over to "drei" the arm hangs, then it comes up. */
function servedAngle(run) {
    const age = run.raised === null ? 0 : run.time - run.raised;
    return -1.05 + ease(age / 0.45) * (1.05 + angleOf(run.arm.height));
}

export const hasMass = (run) => run.started || (run.served !== null && run.time - run.served > 0.7);

export function poseOf(run) {
    const { arm, time } = run;
    const pose = { time, arms: 'stretch', angle: angleOf(arm.height), bob: Math.sin(time * 2.2) > 0.3 ? 1 : 0 };
    if (run.finishedFor !== null) return afterwards(run, pose);
    if (!hasMass(run)) return { ...pose, arms: 'rest' };
    if (!run.started) return { ...pose, angle: servedAngle(run), eyes: 'mug' };

    strain(run, pose);
    if (run.breath) breathing(run, pose);
    react(run, pose);
    trick(run, pose);
    return pose;
}

/** What the strength that is left does to body and face. */
function strain(run, pose) {
    const { arm, time } = run;
    const { burn } = arm;
    pose.red = Math.max(0, (burn - 0.15) * 1.25);
    pose.flex = run.lifting ? Math.min(1, 0.35 + burn) : 0.2;
    pose.crouch = Math.round(burn * 4);
    pose.slip = Math.round(burn * 2);
    pose.flush = burn > 0.8 ? 2 : burn > 0.45 ? 1 : 0;
    pose.sway = -Math.round(burn * 2);
    pose.lift = burn > 0.6 && beat(time, 11) > 0 ? -1 : 0; // the hat hops
    if (burn > 0.42) pose.knees = beat(time, burn > 0.7 ? 18 : 12) > 0 ? [-1, 1] : [1, 0];
    if (burn > 0.7) pose.sway += beat(time, 23) > 0 ? 1 : 0;

    if (burn > 0.18) pose.eyes = 'mug';
    if (burn > 0.36) {
        pose.mouth = 'grit';
        pose.brows = 'angry';
    }
    if (burn > 0.66 && Math.sin(time * 2.7) > -0.2) pose.eyes = 'strain';
    if (burn > 0.52 && burn < 0.62) pose.free = { x: -7, y: -15 + beat(time, 5) };  // wipes the brow
    else if (burn >= 0.62) pose.free = { x: -20 + (beat(time, 15) > 0 ? 1 : 0), y: -1 };  // a fist

    if (arm.height < -0.75) { // going, going...
        pose.eyes = 'wide';
        pose.mouth = 'wail';
        pose.brows = 'worried';
        pose.free = { x: -22, y: -10 + Math.round(Math.sin(time * 22) * 6) };
        pose.crouch += 1;
    } else if (arm.height > 0.8) {
        pose.eyes = 'wide';
        pose.mouth = 'oh';
    }
}

/** In, and out again: the cheeks fill, and off it goes. */
function breathing({ breath, perk, player }, pose) {
    const { age } = breath;
    if (age < 0.22) {
        pose.mouth = 'oh';
        pose.bob = -1;
        pose.puff = Math.round((age / 0.22) * 3);
    } else {
        pose.mouth = 'blow';
        pose.puff = Math.max(0, Math.round(3 - ((age - 0.22) / 0.6) * 3));
        pose.eyes = 'shut';
        pose.brows = null;
    }
    if (perk === 'liver' && player.look === 'traudl' && age < 0.7) pose.free = { x: -4, y: -9 }; // her drops
}

/** Guests, wanted and unwanted. */
function react(run, pose) {
    const wasp = run.visitor('wasp');
    if (wasp && wasp.age > 0.3 && !run.breath) {
        pose.eyes = 'chase';
        pose.brows = 'worried';
        pose.mouth = 'oh';
    }
    const dog = run.visitor('dog');
    if (dog && !dog.done && dog.age > 0.8 && !run.breath) {
        pose.brows = 'worried';
        pose.eyes = 'wide';
    }
    if (run.shock > 0) {
        pose.eyes = 'wide';
        pose.mouth = 'oh';
        pose.brows = null;
    }
}

function trick(run, pose) {
    const { effect, effectAge: age, player, time } = run;
    const hic = run.hiccupAt === null ? 9 : time - run.hiccupAt;
    if (hic < 0.3) {
        pose.air = Math.round(Math.sin((hic / 0.3) * Math.PI) * 5);
        pose.eyes = 'wide';
        pose.mouth = 'oh';
        pose.lift = -4;
    }
    if (effect === 'toast') {
        if (player.look === 'sepp') { // that is what the chair is for
            pose.crouch = Math.round(ease(age / 0.3) * ease((2.4 - age) / 0.25) * 9);
            pose.knees = [-2, 2];
            pose.eyes = 'shut';
            pose.mouth = 'smile';
            pose.brows = null;
        } else pose.mouth = 'gap';
        pose.free = { x: -21, y: -9 - Math.round(Math.sin(Math.min(1, age / 0.25) * Math.PI * 0.5) * 4) };
    } else if (effect === 'kiss') {
        pose.brows = null;
        if (player.look === 'zenzi') {
            pose.bloom = ease(age / 0.6) * ease((2.4 - age) / 0.5);
            pose.eyes = 'mug';
            pose.mouth = 'oh';
        } else {
            pose.eyes = 'wink';
            pose.mouth = age < 0.5 ? 'kiss' : 'smirk';
            pose.free = age < 0.5 ? { x: 0, y: -7 } : { x: -4 - Math.round(ease((age - 0.5) / 0.25) * 19), y: -8 };
        }
    } else if (effect === 'slurp') {
        const out = ease(age / 0.38) * ease((1.4 - age) / 0.2);
        const gulp = age > 0.45 && age < 1.1 ? Math.round(Math.sin(age * 30)) : 0;
        pose.neck = { x: out * 37, y: out * -2 + gulp - angleOf(run.arm.height) * out * 26 };
        pose.eyes = age < 0.4 ? 'mug' : 'shut';
        pose.mouth = 'kiss';
        pose.brows = null;
        pose.free = null;
    } else if (effect === 'press') {
        pose.crouch = 6;
        pose.eyes = 'strain';
        pose.mouth = 'grit';
        pose.puff = 2;
        pose.flush = 3;
        pose.knees = beat(time, 20) > 0 ? [-1, 1] : [0, 0];
        pose.free = { x: -19, y: 9 };
    } else if (effect === 'jet') {
        const up = ease(age / 0.18) * ease((1.55 - age) / 0.35);
        pose.air = Math.round(up * 15 + (up > 0.9 ? Math.sin(time * 30) : 0));
        pose.crouch = age > 1.5 ? 3 : 0;
        pose.knees = up > 0.4 ? (player.look === 'gretl' ? [3, -3] : [-2, 2]) : [0, 0];
        pose.eyes = player.look === 'gretl' ? 'shut' : 'wide';
        pose.mouth = player.look === 'gretl' ? 'smile' : 'wail';
        pose.brows = null;
        pose.lift = -Math.round(up * 3);
        pose.free = { x: -22, y: -4 + Math.round(Math.sin(time * 16) * 5) };
    } else if (effect === 'yawn') {
        pose.mouth = 'wail';
        pose.eyes = 'shut';
        pose.brows = null;
        pose.free = { x: -2, y: -8 };
        pose.bob = -1;
    } else if (effect === 'nap') {
        const nod = Math.round(ease(age / 0.3) * 2);
        Object.assign(pose, { eyes: 'shut', mouth: 'snore', brows: null, free: null, knees: [0, 0], crouch: 1, sway: 0, flex: 0, neck: null, bob: Math.floor(age * 1.6) % 2, slip: 0 });
        pose.tilt = nod;
    } else if (effect === 'wake') {
        pose.eyes = 'wide';
        pose.mouth = 'oh';
        pose.brows = null;
        pose.air = Math.round(Math.sin(Math.min(1, age / 0.25) * Math.PI) * 4);
        pose.free = { x: -22, y: -8 };
    } else if (effect === 'yodel') {
        pose.mouth = 'yodel';
        pose.eyes = 'shut';
        pose.brows = null;
        pose.puff = beat(time, 8) > 0 ? 1 : 0;
        pose.free = { x: -8, y: -9 }; // the hand at the mouth, as it is done
    } else if (effect === 'rescue') {
        pose.eyes = 'wide';
        pose.mouth = 'oh';
        pose.brows = null;
    }
}

/** The hand gave up; what follows is grief, or glory. */
function afterwards(run, pose) {
    const t = run.finishedFor;
    const { time } = run;
    const drop = ease(t / 0.22);
    pose.angle = angleOf(run.arm.height) * (1 - drop) - 1.1 * drop + (t > 0.22 && t < 1.6 ? Math.sin(t * 13) * 0.22 * (1.6 - t) : 0);
    pose.red = 0.9;
    pose.crouch = 2;
    pose.eyes = 'wide';
    pose.mouth = t < FINALE.smash ? 'oh' : 'wail';
    pose.brows = 'worried';
    if (t < FINALE.smash) return pose;
    pose.free = { x: -4, y: -13 }; // the hand on the cheek
    if (t < FINALE.um) {
        pose.eyes = 'sad';
        const wobble = Math.max(0, (t - FINALE.sing) * 3);
        pose.sway = Math.round(Math.sin(t * 9) * wobble);
        pose.knees = beat(time, 9) > 0 ? [-1, 1] : [1, -1];
        return pose;
    }
    if (run.triumph) return { time, mood: 'done', bob: beat(time, 5) > 0 ? 0 : -3 };
    return { ...pose, eyes: 'dizzy', mouth: 'oh', brows: null, free: { x: -21, y: -5 }, angle: 0.35, crouch: 0, red: 0.6 };
}
