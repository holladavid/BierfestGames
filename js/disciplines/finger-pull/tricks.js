// What the players' tricks (shared/athlete/perks.js) do at the table. Everybody has theirs once in a
// duel, and it comes by itself, at the moment when it hurts the other one most.
//
// The numbers are balanced with tests/duel-balance.test.mjs: a trick may help, but no figure should be
// the obvious choice. Seconds, unless something else is said; `costs` is what it costs whoever does it.

export const TRICKS = {
    regular: { at: 1.6 },                                       // no effect at the table, only on Dieter
    turbo: { below: 0.4, late: 0.6, first: 1.2, every: 0.8, hiccups: 3, weak: 0.25, grip: 0.4 }, // a schnapps instead of the first breath; `late`: what it gives to somebody who has run dry
    charmer: { from: 52 },                                      // kg of the first jerk that comes to nothing
    fart: { after: 2, below: 0.6, cloud: 1.0, push: 0.1 },      // no air worth breathing on the other side, and a recoil (`push`: of the way)
    sleeper: { below: 0.1, nap: 1.2, locked: 0.95, costs: 0.22 }, // the finger is locked, waking up is not (`costs`: of the way)
    yodel: { after: 2.2, both: 0.35, startles: 0.5, costs: 0.08 }, // the other one lets go (`costs`: breath)
    lucky: { holds: 1.3, back: 0.5, costs: 0.1 },              // the angel holds on at the very edge (`costs`: breath)
    liver: { gasp: 0.75, below: 0.4 }                           // nothing to be seen, and not as long without air
};

export const APART = 1.6; // s between two of them, so that everybody can see what has happened; the angel cannot wait

/** What the rules card says about them here: the texts in perks.js are about drinking. */
export const TRICK_TEXTS = {
    turbo: { pro: 'A SCHNAPPS FOR A BREATH', con: 'THEN HICCUPS' },
    charmer: { pro: 'THE FIRST BIG JERK MELTS', con: null },
    fart: { pro: 'NO AIR ON THE OTHER SIDE', con: 'CLARA HOLDS HER NOSE' },
    sleeper: { pro: 'SLEEPS, THE FINGER LOCKS', con: 'WAKES UP WITH A START' },
    yodel: { pro: 'THE OTHER ONE LETS GO', con: 'SVETLANA HATES YODELLING' },
    lucky: { pro: 'AN ANGEL AT THE EDGE', con: 'IT TAKES YOUR BREATH AWAY' },
    liver: { pro: 'NOBODY SEES THE BREATH', con: 'NOT EVEN YOU' }
};

/** What the board says at the big moment: the same trick, but not the same person. */
export const LINES = {
    sepp: 'DIETER! YOU AS WELL?', vroni: 'PROST, LITTLE ONE!',
    xaver: 'THAT WAS MEDICINE!', resi: 'GOING, GOING, GONE!',
    flori: 'CATCH, SWEETHEART!', zenzi: 'GERTRUD LIKES YOU!',
    hias: 'CABBAGE GREETINGS!', gretl: 'AND NOW BREATHE IN...',
    wastl: 'WAKE ME WHEN I HAVE WON.', toni: 'FIVE MORE MINUTES...',
    korbi: 'ONE, TWO, YODEL!', mitzi: 'HOLLA-DI-HOOO!',
    girgl: 'ANGEL! OVERTIME!', liesl: 'DOUBLE OR NOTHING!',
    alois: 'I FELT SOMETHING IN 1931.', traudl: 'PAIN? NEVER MET HIM.'
};
