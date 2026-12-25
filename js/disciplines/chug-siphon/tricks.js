// What the players' tricks (shared/athlete/perks.js) do at the funnel.
//
// The numbers are balanced with tests/balance.test.mjs: a trick may help, but no figure
// should be the obvious choice. `at` is the share of the beer already gone, in percent;
// `push` and `flow` are percent of the 1.5 l everybody gets.

export const TRICKS = {
    regular: { toast: 50 },                       // no effect on the beer, only on Dieter
    turbo: { hold: 0.65, cough: 1.7, slurp: 50 }, // the red part of the bar is shorter
    charmer: { sigh: 40 },                        // no effect on the beer, only on Svetlana
    fart: { at: [35, 65], push: 8 },
    sleeper: { at: 45, nap: 1.2, flow: 25, grace: 0.35 },
    yodel: { at: 50, drain: 1.4 },                // every gulp after it
    lucky: { forgive: true, liters: 0.15 },
    liver: { cough: 0.9, clang: 50 }
};

/** What the board above the funnel says at the big moment: the same trick, but not the same person. */
export const LINES = {
    sepp: 'THE CHAIR SAYS PROST!', vroni: 'TEN MUGS, ONE TOAST!',
    xaver: 'SMOOTHER THAN A SWORD!', resi: 'GOING, GOING, GONE!',
    flori: 'WINK, WINK!', zenzi: 'GERTRUD IS BLUSHING!',
    hias: 'CABBAGE POWER!', gretl: 'WIND RELIEVED!',
    wastl: 'ENLIGHTENED!', toni: 'DID I MISS ANYTHING?',
    korbi: 'HOLLADI-OI! OI! OI!', mitzi: 'AVALANCHE!!!',
    girgl: 'THE ANGEL GOT PAID!', liesl: 'THE LUCKY TICKET!',
    alois: 'DOCTOR\'S ORDERS!', traudl: 'HEART DROPS WORK!'
};

/** What comes down from the roof with it: colours, and how heavily it falls. */
export const SHOWERS = {
    mitzi: { colors: [[7, 7, 7], [6, 7, 7]], gravity: 26, count: 60 },            // snow
    hias: { colors: [[4, 6, 1], [2, 5, 1], [6, 7, 4]], gravity: 34, count: 26 },   // cabbage
    zenzi: { colors: [[7, 6, 0], [7, 5, 0]], gravity: 20, count: 26 },             // petals
    flori: { colors: [[6, 0, 1], [7, 3, 4]], gravity: 20, count: 26 },             // rose petals
    liesl: { colors: [[7, 7, 7], [7, 3, 5]], gravity: 30, count: 30 }              // raffle tickets
};
