/**
 * What drink does to the body, for every event the same: strength and stamina grow with the first
 * mugs and then hardly any more, balance and technique go slowly at first and then quickly. So
 * there is a level that is good for lifting something, and one more is never the right idea.
 *
 * An event takes from here what it is about (its `needs`), and the break between two events shows
 * the player what the next drink would change.
 */
export const TRAITS = ['strength', 'stamina', 'balance', 'technique'];

const FULL = 3;             // permille; beyond that it makes no difference any more
const COURAGE = 0.75;       // permille until most of the good part has been had
const STRONGER = 0.3;
const LONGER = 0.5;

/**
 * @param {number} promille
 * @returns {{strength: number, stamina: number, balance: number, technique: number}} factors:
 *          1 is sober, more is better, for every one of them
 */
export function bodyAt(promille) {
    const p = Math.max(0, Math.min(FULL, promille || 0));
    const courage = 1 - Math.exp(-((p / COURAGE) ** 1.5));
    const giddy = 1 + p + 1.2 * p * p;
    return {
        strength: 1 + STRONGER * courage,
        stamina: 1 + LONGER * courage,
        balance: 1 / giddy,
        technique: 1 / (1 + 0.35 * p + 0.45 * p * p)
    };
}

/** To two digits, and nobody is more than sober. */
export const afterwards = (promille, change) => Math.max(0, Math.round((promille + change) * 100) / 100);

/** How somebody with that much in the blood stands about, as drawFrontFigure() wants it. */
export function stanceAt(promille, time) {
    const p = Math.min(FULL, promille || 0);
    const pose = { time, bob: Math.floor(time * 2) % 2, flush: p >= 1.4 ? 2 : p >= 0.6 ? 1 : 0 };
    if (p >= 0.3) pose.sway = Math.round(Math.sin(Math.floor(time * 8) / 8 * 1.7) * Math.min(4, p * 2.2));
    return pose;
}
