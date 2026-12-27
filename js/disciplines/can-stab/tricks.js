// What the players' tricks (shared/athlete/perks.js) do behind the tent. Everybody has theirs once in three cans, never
// in the first one: that is for getting used to it. If both have one that needs a moment of its own, one gets the
// second can and the other one the last. Only the angel does not wait, and an iron forehead is one all evening.
//
// The numbers are balanced with tests/can-balance.test.mjs. Seconds, unless something else is said.

export const TRICKS = {
    regular: { sip: 0.03 },                                     // of the can, for whoever holds it meanwhile
    turbo: { from: 0.88, takes: 0.33, lasts: 0.4, hiccups: [0.75, 1.7, 2.65, 3.6], hic: 0.62 }, // cans: when there is so much left, one pull takes so much
    charmer: { kiss: 0.5 },                                     // the innkeeper sees a cow, and nothing else; and then she wants something for it
    fart: { takes: 0.17, lasts: 0.45, lands: 0.25 },            // cans that fall down the throat on the way up
    sleeper: { flow: 0.115, wakes: 0.65 },                      // cans a second, and what it costs to wake up
    yodel: { sings: 0.8 },
    lucky: { pats: 0.3, admires: 0.8 },                         // how long somebody looks at a geranium
    liver: { bangs: 0.1 }                                       // after the last drop, by itself
};

const PATIENT = new Set(['regular', 'charmer', 'sleeper', 'yodel', 'turbo', 'fart']);
/** Those that need the innkeeper: he comes first in that can. */
export const NEEDS_HOST = new Set(['regular', 'charmer', 'sleeper', 'yodel']);

/** In which can (0 to 2) the trick of each side is due; null: whenever it is needed. */
export function dueFor(perks, random = Math.random) {
    const waits = perks.map((id) => PATIENT.has(id));
    if (!waits.every(Boolean)) return waits.map((it) => (it ? 1 : null));
    return random() < 0.5 ? [1, 2] : [2, 1];
}

/** What the rules card says about them here: the texts in perks.js are about the funnel. */
export const TRICK_TEXTS = {
    regular: { pro: 'DIETER HOLDS YOUR CAN', con: null },
    turbo: { pro: 'ONE PULL, A THIRD GONE', con: 'THEN HICCUPS' },
    charmer: { pro: 'A COW IN FRONT OF YOU', con: 'SHE WANTS A KISS' },
    fart: { pro: 'DRINKS ON THE WAY UP', con: 'CLARA HOLDS HER NOSE' },
    sleeper: { pro: 'WHO SLEEPS IS INNOCENT', con: 'WAKES UP COUGHING' },
    yodel: { pro: 'HE BLAMES THE OTHER ONE', con: 'SVETLANA HATES YODELLING' },
    lucky: { pro: 'AN ANGEL SAVES YOU ONCE', con: null },
    liver: { pro: 'CANS GO FLAT BY THEMSELVES', con: null }
};

/** What the board says at the big moment: the same trick, but not the same person. */
export const LINES = {
    sepp: 'DIETER! HOLD THIS!', vroni: 'DIETER, YOUR TABLE!',
    xaver: 'NOW WATCH THIS!', resi: 'GOING... GONE!',
    flori: 'COME HERE, BEAUTIFUL!', zenzi: 'GERTRUD HAS A FRIEND!',
    hias: 'CABBAGE, IGNITION!', gretl: 'THREE, TWO, ONE...',
    wastl: 'JUST RESTING MY EYES.', toni: 'VIPS SLEEP ANYWHERE.',
    korbi: 'HOLLA-DI-OVER-THERE!', mitzi: 'IT WAS THE ECHO!',
    girgl: 'ANGEL! QUICK!', liesl: 'LUCKY AGAIN!',
    alois: 'THIS HEAD IS PRE-WAR.', traudl: 'I FELT NOTHING.'
};
