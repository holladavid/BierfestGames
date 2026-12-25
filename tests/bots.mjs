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
