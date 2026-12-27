// What the players' tricks (shared/athlete/perks.js) do on the Fair Run. Each has its place on the way and comes by
// itself, so nobody needs a third button. The numbers are balanced with tests/run-balance.test.mjs: s and px/s.

export const TRICKS = {
    regular: { slot: 0.2 },                     // for each of those one is let past: Dieter has kept the place
    turbo: { waits: 0.3, takes: 0.45, heavier: 0.35, hiccups: [0.9, 2.3, 3.6, 5.1], hic: 0.5 },   // the sausage in one go, and what it weighs later
    charmer: { from: 0.42, speed: 134, lasts: 4.4, kiss: 0.7, calms: 0.1 }, // Miss Milk comes off her podium; `from`: where on it one catches her eye
    fart: { fuse: 0.35, speed: 205, lasts: 2.6, high: 46 },     // sausage on top of cabbage
    sleeper: { calms: 0.05, walks: 96 },        // from the reverse gear on, and all the way to the line
    yodel: { times: 2, hears: 130, clears: 380, sings: 0.9 },   // whatever is in the way goes out of it
    lucky: { comes: 2, flows: 1.25 },          // the angel lets down a loo of one's own
    liver: { bow: 0.95 }                        // one stroke, without a mallet: hat off, and down
};

/** What the rules card says about them here: the texts in perks.js are about the funnel. */
export const TRICK_TEXTS = {
    regular: { pro: 'DIETER KEEPS YOUR PLACE', con: null },
    turbo: { pro: 'THE SAUSAGE IN ONE GO', con: 'IT LIES HEAVY ON THE RIDE' },
    charmer: { pro: 'MISS MILK CARRIES YOU', con: 'SHE WANTS A KISS' },
    fart: { pro: 'A ROCKET AFTER THE SAUSAGE', con: 'CLARA HOLDS HER NOSE' },
    sleeper: { pro: 'SLEEPS WHEN IT GOES BACKWARDS', con: 'AND WALKS IN THEIR SLEEP' },
    yodel: { pro: 'TWO YODELS CLEAR THE WAY', con: 'SVETLANA HATES YODELLING' },
    lucky: { pro: 'A LOO FROM HEAVEN, ONCE', con: null },
    liver: { pro: 'RINGS THE BELL WITH THE HEAD', con: null }
};

/** What the board says at the big moment: the same trick, but not the same person. */
export const LINES = {
    sepp: 'DIETER! TWO WHEATS!', vroni: 'MY TABLE, MY TAP!',
    xaver: 'WATCH AND LEARN!', resi: 'HALF A METRE? HA!',
    flori: 'HELLO, MISS MILK!', zenzi: 'GERTRUD, HOLD ON!',
    hias: 'CABBAGE, IGNITION!', gretl: 'THREE, TWO, ONE...',
    wastl: 'WAKE ME WHEN IT ENDS.', toni: 'VIPS SLEEP ANYWHERE.',
    korbi: 'HOLLADI-OUT-OF-MY-WAY!', mitzi: 'HOLLADIO, MOVE!',
    girgl: 'ANGEL! NOW!', liesl: 'LUCKY AGAIN!',
    alois: 'THIS HEAD IS PRE-WAR.', traudl: 'WHO NEEDS A MALLET?'
};
