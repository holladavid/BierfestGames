// What the tent does to whoever holds the Mass. It comes for everybody at the same second,
// and announces itself: that is what makes it fair.
//
// at       the second it begins to show itself
// hits     seconds later it does what it does
// seconds  how long all of it is on stage
// After the last one they start again.

export const NUISANCES = [
    { kind: 'neighbour', at: 8, hits: 1.1, seconds: 2.2 }, // wants to clink, and clinks hard
    { kind: 'wasp', at: 15, hits: 1.0, seconds: 4.0 },     // the foam is sweet
    { kind: 'dog', at: 23, hits: 2.2, seconds: 3.8 },      // there is a sausage on the board
    { kind: 'refill', at: 31, hits: 1.0, seconds: 3.0 }    // no glass stays half empty here
];
export const ROUND = 30;

/** What each of them does. */
export const CLINK_KICK = 1.25;                    // up: a full Mass goes over the rim
export const WASP = { seconds: 2.5, shake: 1.6 };
export const BITE = 0.05;                          // of all the strength
export const REFILL = { weight: 0.06, seconds: 1.2 };

/** Number `n` of the evening: { kind, at, hits, seconds }. */
export function nuisance(n) {
    const one = NUISANCES[n % NUISANCES.length];
    return { ...one, at: one.at + Math.floor(n / NUISANCES.length) * ROUND };
}
