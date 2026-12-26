// Players for the tests: dice that fall the same way every time, and hands of flesh and blood.

export function seeded(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// s until the eye has told the thumb, how far it is off, slips a second, breathes?, looks out for the dog?
const SKILLS = {
    first: [0.30, 0.75, 0.20, false, false],
    guest: [0.24, 0.50, 0.08, true, false],
    regular: [0.19, 0.30, 0.02, true, true],
    champion: [0.15, 0.15, 0, true, true]
};
export const LEVELS = Object.keys(SKILLS);

/** Holds the Mass like somebody of that skill; call it once a frame (60 a second) with the run. */
export function hands(skill, dice) {
    const [delay, noise, slips, breathes, careful] = SKILLS[skill];
    const seen = [];
    let off = 0;      // where they think the cord is
    let slipped = 0;  // the thumb is somewhere else
    return (run) => {
        seen.push([run.arm.height, run.arm.speed, run.arm.burn]);
        const [height, speed, burn] = seen[Math.max(0, seen.length - 1 - Math.round(delay * 60))];
        off = (off + (dice() - 0.5) * noise) * 0.96;
        if (dice() < slips / 60) slipped = 0.25 + dice() * 0.3;
        slipped -= 1 / 60;
        const dog = careful && run.visitor('dog');
        const waiting = careful && run.elapsed > 18.5 && run.elapsed < 23; // saves it for him
        const lift = slipped <= 0 && height + speed * (delay + 0.12) + off < 0;
        const blow = run.cooldown <= 0 && !waiting && ((breathes && burn > 0.15 && dice() < 0.05) || (dog && dog.age > 0.6 && dice() < 0.08));
        return {
            isPressed: (action) => action === 'BUTTON_A' && lift,
            isJustPressed: (action) => action === 'BUTTON_B' && Boolean(blow)
        };
    };
}

// s after the green begins that they aim at, how far off they are, taps a second in the rush, takes the wrong side
const THROATS = {
    first: [0.13, 0.080, 5.5, 0.020],
    guest: [0.105, 0.052, 6.5, 0.008],
    regular: [0.075, 0.034, 7.5, 0.003],
    champion: [0.050, 0.021, 9, 0]
};

/** Drinks through the funnel like somebody of that skill; call it once a frame with the run. */
export function throat(skill, dice) {
    const [aim, off, pace, muddles] = THROATS[skill];
    const bell = () => (dice() + dice() + dice() + dice() - 2) * 1.73; // about normal, 0 and 1
    const other = (button) => (button === 'BUTTON_A' ? 'BUTTON_B' : 'BUTTON_A');
    let gulp = -1;
    let at = 0;       // when they are going to tap, counted from the green
    let length = 0;   // of the last swallow: a different one comes as a surprise
    let waited = 0;
    let rushed = 0;
    let wakes = null;
    return (run) => {
        let press = null;
        if (run.rush !== null) {
            rushed += pace / 60;
            if (rushed >= 1 && run.hiccup <= 0) {
                rushed = (dice() - 0.5) * 0.3;
                press = dice() < muddles * 2 ? other(run.expectedButton) : run.expectedButton;
            }
        } else if (run.napTimer > 0) {
            wakes ??= dice() < muddles * 12; // did not notice the snoring
            if (wakes && run.napTimer < 0.7) press = run.expectedButton;
        } else if (run.chokeTimer > 0) {
            gulp = -1;
            waited = -aim; // has to find the rhythm again
        } else {
            if (gulp !== run.gulpCount) {
                gulp = run.gulpCount;
                const now = run.swallowDuration;
                at = aim + bell() * off * (run.isBubbleSwallow ? 1.5 : Math.abs(now - length) > 0.08 ? 1.25 : 1);
                length = now;
                waited = Math.min(0, waited);
            }
            const red = run.swallowTimer > 0 ? run.swallowDuration * (run.holdRatio - run.getSwallowProgress()) : 0;
            if (red <= 0) waited += 1 / 60;
            if (red > 0 ? -red >= at : waited >= at) {
                press = dice() < muddles ? other(run.expectedButton) : run.expectedButton;
                waited = 0;
                gulp = -2;
            }
        }
        return { isPressed: () => false, isJustPressed: (action) => action === press };
    };
}
