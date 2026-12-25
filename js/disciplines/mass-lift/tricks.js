// What the players' tricks (shared/athlete/perks.js) do while the Mass is held out.
//
// The numbers are balanced with tests/mass-balance.test.mjs: a trick may help, but no figure
// should be the obvious choice. `at` is in seconds.

export const TRICKS = {
    regular: { at: 12 },                                  // no effect on the arm, only on Dieter
    turbo: { at: 11, sip: 0.07, hiccups: 5, shake: 1.5 }, // a secret sip makes the mug lighter
    charmer: { at: 12 },                                  // no effect on the arm, only on Svetlana
    fart: { at: [11, 20.5], push: 0.4, light: 1.6 },      // the recoil lifts everything
    sleeper: { at: 13, nap: 1.6, jerk: -1.0 },            // the arm locks, waking up does not
    yodel: { at: 12, seconds: 7, shake: 0.4, burn: 0.6 }, // the echo carries the arm
    lucky: { weight: 0.05 },                              // the angel sits on the mug
    liver: { breath: 1.25 }                               // every breath is worth more
};

/** What the rules card says about them here: the texts in perks.js are about drinking. */
export const TRICK_TEXTS = {
    turbo: { pro: 'A SECRET SIP: THE MASS GETS LIGHTER', con: 'FIVE SECONDS OF HICCUPS' },
    fart: { pro: 'TWO FARTS LIFT THE ARM', con: 'CLARA HOLDS HER NOSE' },
    sleeper: { pro: 'FALLS ASLEEP, THE ARM LOCKS', con: 'WAKES UP WITH A JERK' },
    yodel: { pro: 'YODELS, AND THE ARM GETS CALM', con: 'SVETLANA HATES YODELLING' },
    lucky: { pro: 'THE ANGEL CATCHES THE FIRST DROP', con: 'IT SITS ON YOUR MUG ALL THE TIME' },
    liver: { pro: 'HALF THE PROMILLE, DEEPER BREATHS', con: null }
};

/** What the board says at the big moment: the same trick, but not the same person. */
export const LINES = {
    sepp: 'I MAY SIT, RIGHT?', vroni: 'ONE MUG? THAT IS A HOLIDAY!',
    xaver: 'NOBODY SAW THAT!', resi: 'SOLD TO THE LADY HERE!',
    flori: 'THIS ONE IS FOR YOU!', zenzi: 'GERTRUD! NOT NOW!',
    hias: 'CABBAGE LIFT-OFF!', gretl: 'THE FLYING LOTUS!',
    wastl: 'I AM THE ARM.', toni: 'I WAS NOT ASLEEP!',
    korbi: 'HOLLADI-OI! OI! OI!', mitzi: 'AVALANCHE!!!',
    girgl: 'THE ANGEL GOT PAID!', liesl: 'THE LUCKY TICKET!',
    alois: 'IN 1931 WE HELD TWO!', traudl: 'JUST A DROP, DEAR!'
};
