// Hands, eyes and gullets for Can Stab, from somebody who has never done it to somebody who does nothing else.
import Head from '../js/disciplines/can-stab/burgl.js';

const SKILLS = {
    first: { delay: 0.34, off: 0.12, wants: 0.7, unsure: 0.2, dreams: 0.3, fooled: 0.8 },
    guest: { delay: 0.27, off: 0.07, wants: 0.78, unsure: 0.13, dreams: 0.12, fooled: 0.5 },
    regular: { delay: 0.22, off: 0.04, wants: 0.84, unsure: 0.08, dreams: 0.04, fooled: 0.2 },
    champion: { delay: 0.18, off: 0.025, wants: 0.9, unsure: 0.045, dreams: 0.01, fooled: 0.05 }
};
export const LEVELS = Object.keys(SKILLS);

/** Plays one side of a Round; call it once a frame, it says whether the button is down. */
export function gullet(skill, dice, side) {
    const head = new Head(dice, SKILLS[skill]);
    return (round, dt) => head.decide(dt, round, side);
}
