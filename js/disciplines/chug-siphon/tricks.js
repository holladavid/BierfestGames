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
