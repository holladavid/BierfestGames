// What the players' tricks (shared/athlete/perks.js) do at the table of the regulars. Everybody has
// theirs once in five caps, and it comes by itself, when it is worth something (moments.js); the iron
// finger is there all evening. What there is to see and to hear is in acts.js and trickViews.js.
//
// The numbers are balanced with tests/caps-balance.test.mjs: a trick may help, but no figure should be the
// obvious choice. Metres, seconds, radians.

export const TRICKS = {
    regular: { reach: 0.06, most: 5 },                           // how far Dieter pulls a mat, from its rim to the cap; Clara has an eye on the eights
    turbo: { back: 0.3, first: 0.7, every: 1.1, fades: 0.3, jerk: 0.12 }, // how far back it is breathed; then the hiccups
    charmer: { points: [3, 5] },                                 // the mats that the hen knows
    fart: { shortest: 0.1, longest: 0.42, aside: 0.4, off: 0.03 }, // the tailwind, and how far it misses
    sleeper: { rounds: [1, 3, 4], slow: 0.4 },                   // the caps it does alone, and at what speed
    yodel: { air: [0.08, 0.5], ahead: 0.1 },                    // the hop, and how soon somebody has to begin
    lucky: { share: 1, from: 2, slow: 0.4 },                     // a lost cap at any time, a poor one `from` that round; then the angel holds the hand, and not for nothing
    liver: { shakes: 0.5, holds: 2, slow: 0.75 }                 // iron does not bend that easily
};

/** What the rules card says about them here: the texts in perks.js are about drinking. */
export const TRICK_TEXTS = {
    regular: { pro: 'DIETER PULLS A MAT TO YOUR CAP', con: null },
    turbo: { pro: 'BREATHES A LOST CAP BACK', con: 'THEN HICCUPS' },
    charmer: { pro: 'THE HEN CARRIES A CAP TO A MAT', con: null },
    fart: { pro: 'TWO FARTS ARE A TAILWIND', con: 'CLARA HOLDS HER NOSE' },
    sleeper: { pro: 'THE HAND SLEEPS AND IS CALM', con: 'NOBODY BLOWS IN THEIR SLEEP' },
    yodel: { pro: 'THE TABLE SHAKES, THE CAP HOPS', con: 'SVETLANA HATES YODELLING' },
    lucky: { pro: 'A LOST CAP COMES BACK: ONCE MORE!', con: 'THE ANGEL KEEPS ONE POINT' },
    liver: { pro: 'AN IRON FINGER IS A CALM FINGER', con: null }
};

/** What the board says at the big moment: the same trick, but not the same person. */
export const LINES = {
    sepp: 'DIETER! BIT TO THE LEFT!', vroni: 'THAT MAT WAS CROOKED.',
    xaver: 'COME TO PAPA!', resi: 'I TAKE THAT BACK!',
    flori: 'FOR ME, MY CHICKEN?', zenzi: 'GERTRUD SAYS: FETCH!',
    hias: 'BOTH BARRELS!', gretl: 'EXHALE. TWICE.',
    wastl: 'THE HAND KNOWS THE WAY.', toni: 'WAKE ME FOR THE EIGHT.',
    korbi: 'STAGE DIVE, LITTLE ONE!', mitzi: 'HOLLA-DI-HOP!',
    girgl: 'ANGEL! LOST PROPERTY!', liesl: 'I HAVE A RETURN TICKET!',
    alois: 'IRON FINGER SINCE 1931.', traudl: 'I KNIT WITH THESE, DEAR.'
};
