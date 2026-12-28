// What belongs to it: each of the five has one thing that one does while drinking, or that one had better not forget
// afterwards. All of them speak the same language: a barrel turns gold, there is a word on it, and it means that thumb,
// now. If the thumb is up it goes down, if it is down it goes up. No pictures and no sound in here.
//
//   counts   s from the answer to each beat of the count; the last one is the moment for B, `early` and `lasts` around it
//   moments  while drinking: opens when so much is `left`, `lasts` s, `thumb` 0 (A), 1 (B) or 2 (both of them),
//            `up`: it has to be let go; `costs` s if nobody has noticed
//   hands    how many thumbs hold the vessel; with one of two only a little runs
//   after    the glass is empty, and it is not over yet

export const CUSTOMS = {
    // Korn and beer in one hand. As soon as there is room in the beer, the Korn runs into it from above, or down the sleeve
    lage: { moments: [{ at: 0.64, lasts: 0.55, thumb: 1, word: 'KORN!', costs: 0.6 }] },
    // One, two, three, and on the fourth beat the glasses meet, and one's own is the lower one. Then there is the ice
    tumbler: {
        counts: [0, 0.26, 0.52, 0.78], early: 0.14, lasts: 0.26, thumb: 1, word: 'DÔ!', costs: 0.5,
        moments: [{ at: 0.4, lasts: 0.5, thumb: 0, up: true, word: 'STOP!', costs: 0.6 }]
    },
    // Air goes in where wine comes out. It has to be let through at the narrow end, three times
    kantsi: { moments: [0.78, 0.5, 0.22].map((at) => ({ at, lasts: 0.52, thumb: 1, word: 'BLUBB!', costs: 0.45 })) },
    // One looks at each other before and after, and only then the glass goes back on the table
    shot: { moments: [], after: { lasts: 0.65, thumb: 1, word: 'LOOK!', costs: 0.6 } },
    // Two hands, the flat side, and not down to the wood: the last drop belongs to the carpenter
    masu: { hands: 2, moments: [{ at: 0.18, lasts: 0.5, thumb: 2, up: true, word: 'STOP!', costs: 0.5 }] }
};

/** How long a golden moment lasts for somebody whose hands do what they want so well: `technique` as bodyAt() has it. */
export const patience = (technique) => 0.55 + 0.45 * technique;
