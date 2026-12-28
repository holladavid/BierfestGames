import { GUESTS } from './guests.js';

// Who calls whom, and when: the seating plan of an evening. No pictures and no sound in here.
//
// Two of those who mean nothing by it are not guests. The tuba on the stage greets the horn, because it sees a colleague:
// always just before Giorgi calls, and never before anybody else, for whoever has noticed. And grandpa reads aloud in his
// sleep: one of the two words on the mats, and he does not know himself which one.

export const ROUNDS = 5;

/**
 * Round by round it gets a little meaner, for everybody at the table in the same way.
 *   feints    how many times somebody means nothing by it, at least and at most
 *   sketch    whether the vessel is drawn on the mats, or whether the beer has washed it off
 *   late      the mats only come down with the call
 *   twins     the wrong mat has a toast from somewhere else that looks much the same
 *   dreams    how often it is grandpa who says something
 *   fly       there is one
 */
export const COURSE = [
    { feints: [0, 0], sketch: true, late: false, twins: false, dreams: 0, fly: false },
    { feints: [1, 1], sketch: true, late: false, twins: false, dreams: 0, fly: true },
    { feints: [1, 2], sketch: false, late: false, twins: false, dreams: 0.3, fly: true },
    { feints: [1, 2], sketch: false, late: true, twins: false, dreams: 0.4, fly: true },
    { feints: [1, 3], sketch: false, late: true, twins: true, dreams: 0.5, fly: true }
];

const QUIET = [0.9, 2.1];       // s from the moment the music stops to the call, if nobody does anything
const FEINT = { lasts: 0.95, before: 0.3, gap: 0.2 };    // s: one of them, before the first one and between two
const CALM = 0.5;               // s at least from the last feint to the call: nobody shall be caught with a finger in the air

const TUBA = { who: 'tuba', how: 'honk', says: 'TUUUT!' };

const pick = (random, list) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
function shuffled(random, list) {
    const all = [...list];
    for (let i = all.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(random() * (i + 1)));
        [all[i], all[j]] = [all[j], all[i]];
    }
    return all;
}

/**
 * For every round who calls each of the players: a Latin square. Nobody has the same guest as somebody else in the same
 * round, and in the end everybody has had all five.
 * @returns {string[][]} [round][player] the id of a guest
 */
export function seating(players, random = Math.random) {
    const guests = shuffled(random, GUESTS.map(({ id }) => id));
    const rows = shuffled(random, [0, 1, 2, 3, 4]);
    const columns = shuffled(random, [0, 1, 2, 3, 4]).slice(0, players);
    return rows.map((row) => columns.map((column) => guests[(row + column) % GUESTS.length]));
}

/** On which side the right mat is, for each round of a player: nobody gets anywhere with one thumb. */
export function sides(random = Math.random) {
    const one = random() < 0.5 ? 0 : 1;
    return shuffled(random, [0, 1, 0, 1, one]);
}

/**
 * One toast: who calls when, what has nothing to do with it, and what is on the mats.
 * @returns {{guest, side: number, mats: {word, vessel, tongue, right}[], feints: {at, until, who, how, says}[], callsAt: number,
 *           fly: number|null}} fly: which mat it likes better
 */
export function toastFor({ guest: id, round, side }, random = Math.random) {
    const { feints: [least, most], sketch, late, twins, dreams, fly } = COURSE[round];
    const guest = GUESTS.find((one) => one.id === id);
    const other = pick(random, GUESTS.filter((one) => one !== guest));
    const wrong = twins ? { word: guest.twin[0], tongue: guest.twin[1], vessel: null } : { word: other.word, tongue: other.tongue, vessel: other.vessel };
    const right = { word: guest.word, tongue: guest.tongue, vessel: guest.vessel, right: true };
    const mats = side ? [wrong, right] : [right, wrong];

    const feints = [];
    let at = FEINT.before + random() * 0.4;
    const many = least + Math.min(most - least, Math.floor(random() * (most - least + 1)));
    // the last one of them is often the one who will call: that is what makes it mean
    const names = shuffled(random, GUESTS.filter((one) => one !== guest)).slice(0, many);
    if (many && random() < 0.4) names[many - 1] = guest;
    const acts = names.map((who) => ({ who: who.id, how: who.feint.how, says: pick(random, who.feint.says) }));
    if (many && random() < dreams) acts[Math.floor(random() * many)] = { who: 'opa', how: 'mumbles', says: `${mats[random() < 0.5 ? 0 : 1].word.split(/[!,]/)[0]}... ZZZ` };
    if (many && guest.vessel === 'kantsi') acts[many - 1] = TUBA;
    for (const act of acts) {
        feints.push({ at, until: at + FEINT.lasts, ...act });
        at += FEINT.lasts + FEINT.gap + random() * 0.4;
    }
    const quiet = QUIET[0] + random() * (QUIET[1] - QUIET[0]);
    const callsAt = many ? feints.at(-1).until + CALM + random() * 0.9 : quiet;
    return { guest, side, mats, feints, callsAt, sketch, late, fly: fly ? Math.min(1, Math.floor(random() * 2)) : null };
}
