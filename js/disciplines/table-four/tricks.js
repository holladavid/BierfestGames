// What the players' tricks (shared/athlete/perks.js) do at table four. Everybody has theirs once in five toasts, and it
// comes by itself: with the guest it was made for, in the round where it helps most, or when something has gone wrong.
// Only an iron liver is one all evening.
//
// The numbers are balanced with tests/toast-balance.test.mjs. Seconds, unless something else is said.

export const TRICKS = {
    regular: { vessel: 'kantsi', takes: 0.6, leaves: 0.55 },    // Dieter has a straw with him; `leaves`: of the horn
    turbo: { vessel: 'tumbler', takes: 0.7, hops: 0.6 },        // the whole glass, ice included; `hops`: with the next call the two mats change places
    charmer: { round: 2 },                                      // and nobody asks how it is done at home
    fart: { waits: 0.16, takes: 0.24, push: 0.36 },             // the recoil pushes everything back into the glass; in the last round it pushes it down (`push`: of the glass)
    sleeper: { round: 4, nods: 0.15, murmurs: 0.52, wakes: 0.15 }, // sleeps through all the talk, and says the right word
    yodel: { round: 3, opens: 0.72 },                           // one word that fits every call; `opens`: how long it takes a throat that has just yodelled
    lucky: { sips: 0.3 },                                       // the first mistake does not count, but an angel is thirsty, too
    liver: { clinks: 0.12 }                                     // glass on iron: there is nothing to wait for
};

/** Whether the trick of somebody is due with that toast; the ones that mend something wait for it from the beginning. */
export function dueFor(perk, { round, vessel }) {
    const rule = TRICKS[perk];
    if (!rule) return false;
    return rule.vessel ? rule.vessel === vessel : rule.round === undefined || rule.round === round;
}

/** What the rules card says about them here: the texts in perks.js are about the funnel. */
export const TRICK_TEXTS = {
    regular: { pro: 'DIETER HELPS WITH THE HORN', con: null },
    turbo: { pro: 'BEER ON ICE, ICE INCLUDED', con: 'A HICCUP SWAPS THE MATS' },
    charmer: { pro: 'A KISS INSTEAD OF A CUSTOM', con: null },
    fart: { pro: 'BLOWS THE DROPS BACK IN', con: 'CLARA HOLDS HER NOSE' },
    sleeper: { pro: 'SAYS IT IN HIS SLEEP', con: 'WAKES UP WITH A START' },
    yodel: { pro: 'ONE YODEL FITS EVERY CALL', con: 'SVETLANA HATES YODELLING' },
    lucky: { pro: 'THE FIRST MISTAKE IS FORGIVEN', con: 'THE ANGEL WANTS A SIP' },
    liver: { pro: 'CLANG! AND IT RUNS', con: null }
};

/** What the board says at the big moment: the same trick, but not the same person. */
export const LINES = {
    sepp: 'DIETER! BRING A STRAW!', vroni: 'DIETER! TABLE FOUR!',
    xaver: 'ICE IS ONLY WATER.', resi: 'GOING, GOING... GONE!',
    flori: 'FOR YOU, MY DEAR!', zenzi: 'GERTRUD SAYS HELLO!',
    hias: 'CABBAGE KNOWS NO CUSTOMS!', gretl: 'THREE, TWO, ONE...',
    wastl: 'WAKE ME FOR THE BEER.', toni: 'I KNOW IT BY HEART.',
    korbi: 'THAT WORKS EVERYWHERE!', mitzi: 'HOLLA-DI-HOOO!',
    girgl: 'ANGEL! TRANSLATE!', liesl: 'BEGINNER\'S LUCK!',
    alois: 'THIS ARM IS PRE-WAR.', traudl: 'WAS THAT GLASS?'
};

/** What they say who have been kissed: each of them knows a rule that nobody needs tonight. */
export const CHARMED = {
    hinnerk: 'SPILL WHAT YOU LIKE.', lan: 'KEEP YOUR NOSE.', giorgi: 'AIR IS FOR FREE.', astrid: 'I LOOKED ALREADY.', tanaka: 'THE CORNER, THEN.'
};
