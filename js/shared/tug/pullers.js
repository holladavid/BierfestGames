/**
 * The two teams at the rope, seen from the side. All maps face right, the way our own side
 * stands; the Lower Village is the mirror image. Heads and bodies are drawn apart, so that
 * eight people need only a few of each.
 *
 *   k rim, H hat, h hair, f skin, e eye, m mouth, s shirt, v braces or bodice, b blouse, l leather,
 *   a apron, w stockings, d shoes, c headscarf
 */
export const HEADS = {
    hat: [
        '...kkkk...',
        '..kHHHHk..',
        '.kHHHHHHk.',
        '.kvvvvvvk.',
        'kkkkkkkkkk',
        '.khffefk..',
        '.khffffffk',
        '.kffhhhhk.',
        '.kfffffk..',
        '..kkffk...'
    ],
    beard: [
        '...kkkk...',
        '..kFffFk..',
        '.kFfffffk.',
        '.kffffffk.',
        '.khffefkk.',
        '.khffffffk',
        '.khhhhhhk.',
        '.khhhhhhk.',
        '.khhhhhhk.',
        '..kkhhkk..'
    ],
    braids: [
        '...kkkk...',
        '..khhhhk..',
        '.khhhhhhk.',
        '.khhhhffk.',
        '.khhhfefk.',
        '.khhfffffk',
        'khkhfffmk.',
        'khhkffffk.',
        '.khkkkkk..',
        '.kkk.kk...'
    ],
    scarf: [
        '...kkkk...',
        '..kcccck..',
        '.kccwccck.',
        '.kccccffk.',
        '.kwccfefk.',
        '.kcccffffk',
        '.kccwcffk.',
        '.kcccccck.',
        'kcckccck..',
        '.kk.kkk...'
    ],
    mop: [
        '..k.kk.k..',
        '.khkhhkhk.',
        '.khhhhhhk.',
        'khhhhhhhhk',
        '.khhhfefk.',
        '.khhfffffk',
        '.khffffmk.',
        '..kffffk..',
        '..kkffk...',
        '...kkk....'
    ]
};

/** An arm on the rope, from the shoulder to the fist, and one that has let go of it. */
export const ARMS = {
    pull: [
        '.kkkkk.....',
        'ksssssskkk.',
        'kssssssfffk',
        '.kkkkkkfffk',
        '......kfffk',
        '.......kkk.'
    ],
    up: [
        '..kkk.',
        '.kfffk',
        '.kfffk',
        '.ksssk',
        '.ksssk',
        'ksssk.',
        'ksssk.',
        '.kkk..'
    ]
};

/** A pose below the head: `head` is where that goes, `arm` where the shoulder is; both from the top left corner. */
export const POSES = {
    stand: {
        head: [0, -8],
        arm: [4, 2],
        leder: [
            '...kkkkk....',
            '..kssvssk...',
            '.ksssvsssk..',
            '.ksssvsssk..',
            '.ksssvsssk..',
            '.ksssvsssk..',
            '.kvvvvvvvk..',
            '.klllllllk..',
            '.klllllllk..',
            '.klllllllk..',
            '.kllllkllk..',
            '..kffkkffk..',
            '..kwwkkwwk..',
            '..kwwkkwwk..',
            '..kwwkkwwk..',
            '..kddkkddkk.',
            '..kdddkkdddk',
            '..kkkkkkkkkk'
        ],
        dirndl: [
            '...kkkkk....',
            '..kbbbbbk...',
            '.kbbvvvbbk..',
            '.kbvvvvvbk..',
            '.kbvvvvvbk..',
            '..kvvvvvk...',
            '..kvaaavk...',
            '.kvvaaaavk..',
            '.kvvaaaavk..',
            '.kvaaaaavvk.',
            'kvvaaaaaavk.',
            'kvvaaaaaavvk',
            'kvvvaaaaavvk',
            'kkkkkkkkkkkk',
            '..kwwkkwwk..',
            '..kddkkddkk.',
            '..kdddkkdddk',
            '..kkkkkkkkkk'
        ]
    },
    heave: {
        head: [-3, -8],
        arm: [4, 2],
        leder: [
            '..kkkk..............',
            '.kssvsk.............',
            'kssvvssk............',
            'ksssvvssk...........',
            'kssssvvsk...........',
            '.kssssvvsk..........',
            '.kvvvvvvvk..........',
            '..kllllllk..........',
            '..kllllllllk........',
            '...klllllllllk......',
            '...klllkkllllk......',
            '....klllk.kfffk.....',
            '.....kffk..kwwwk....',
            '......kwwk..kwwwk...',
            '......kwwwk..kwwk...',
            '.......kwwk...kkddk.',
            '.......kddddk.kdddk.',
            '.......kkkkkk..kkkk.'
        ],
        dirndl: [
            '..kkkk..............',
            '.kbbbbk.............',
            'kbbvvbbk............',
            'kbvvvvbk............',
            'kbvvvvvbk...........',
            '.kvvvvvvk...........',
            '.kvvaaaavk..........',
            '..kvaaaaavk.........',
            '..kvaaaaaavk........',
            '...kvaaaaaavk.......',
            '...kvvaaaaaavk......',
            '....kvvaaaaaavk.....',
            '....kvvvaaaaavvk....',
            '.....kkkkkkkkkkk....',
            '......kwwk...kwwk...',
            '.......kwwk..kkddk..',
            '.......kddddk.kdddk.',
            '.......kkkkkk..kkkk.'
        ]
    },
    // the rope has gone the other way, and they with it
    flat: {
        head: [13, -8],
        leder: [
            '..............kkkkk.......',
            '..kkkk..kkkkkkssssskkkkk..',
            '.kdddkkkkfllllvsssssssfffk',
            '.kddwwwwwfllllvvssssssfffk',
            '..kkwwwwwffllllvssssskkkk.',
            '....kkkkkkkkkkkkkkkkk.....'
        ],
        dirndl: [
            '..............kkkkk.......',
            '..kkkk.kkkkkkkbbbbbkkkkk..',
            '.kdddkkvaaaaavvbbbbbbbfffk',
            '.kddwwwvaaaaavvvbbbbbbfffk',
            '..kkwwwvvvvvvvvvbbbbbkkkk.',
            '....kkkkkkkkkkkkkkkkk.....'
        ]
    },
    // it gave way all of a sudden: down on the seat of the trousers, and glad of it
    seat: {
        head: [0, -8],
        leder: [
            '...kkkkk......kkk...',
            '..kssvssk....kdddk..',
            '.ksssvsssk...kdddk..',
            '.ksssvsssk..kwwdk...',
            '.ksssvsssk.kwwwk....',
            '.ksssvsssk.kffk.....',
            '.kvvvvvvvkklllk.....',
            '.klllllllllllk......',
            '.kllllllllllk.......',
            '..kkkkkkkkkk........'
        ],
        dirndl: [
            '...kkkkk......kkk...',
            '..kbbbbbk....kdddk..',
            '.kbbvvvbbk...kdddk..',
            '.kbvvvvvbk..kwwdk...',
            '.kbvvvvvbk.kwwwk....',
            '..kvvvvvk..kwwk.....',
            '..kvaaavkkkaaak.....',
            '.kvvaaaaaaaaavk.....',
            'kvvaaaaaaaaaavk.....',
            '.kkkkkkkkkkkkk......'
        ]
    }
};

/** The last one on either side has teeth to hold it with. Ours is Waldi. `bite`: from the top left corner. */
export const WALDI = {
    bite: [14, 3],
    rows: [
        '..........kkk...',
        '..........kbbkk.',
        'k........kBbebbk',
        'kk.kkkkkkkBBbttk',
        '.kkbbbbbbbrrkk..',
        '..kbbbbbbbbkk...',
        '..kbbbbbbbbk....',
        '..kbkkkkkbbk....',
        '..kkk...kkkk....'
    ],
    colours: { k: [0, 0, 0], b: [5, 3, 1], B: [3, 1, 0], t: [7, 5, 2], r: [6, 0, 1], e: [7, 7, 7] }
};

export const GOAT = {
    bite: [15, 4],
    rows: [
        '.........kk.kk..',
        '..........kgkgk.',
        '..........kwwwk.',
        '.........kwwewwk',
        '..kkkkkkkkwwwwwk',
        '.kwwwwwwwwwwkkk.',
        'kwwwwwwwwwwwkgk.',
        'k.kwwwwwwwwwkk..',
        '..kwwwwwwwwwk...',
        '..kwwkkkkkwwk...',
        '..kwk....kwk....',
        '..kwk....kwk....',
        '..kgk....kgk....'
    ],
    colours: { k: [0, 0, 0], w: [7, 7, 6], g: [4, 4, 4], e: [0, 0, 0] }
};

const skin = { f: [7, 5, 3], F: [6, 4, 2] };
const person = (body, head, colours) => ({ body, head, colours: { ...skin, ...colours } });

/** Ours: from the one next to the ribbon to the one next to the dog. */
export const OURS = [
    person('leder', 'hat', { H: [0, 4, 1], h: [5, 2, 0], s: [7, 7, 7], v: [1, 3, 0], l: [4, 2, 0] }),
    person('dirndl', 'braids', { h: [7, 6, 1], b: [7, 7, 7], v: [7, 0, 1], a: [7, 7, 6] }),
    person('leder', 'beard', { h: [7, 3, 0], s: [6, 1, 1], v: [3, 2, 1], l: [3, 1, 0] }),
    person('dirndl', 'scarf', { c: [6, 0, 1], h: [6, 6, 6], b: [6, 6, 7], v: [1, 3, 6], a: [7, 5, 6] })
];

/** The Lower Village: every one of them is said to be somebody's cousin. */
export const THEIRS = [
    person('leder', 'beard', { h: [2, 1, 1], s: [3, 3, 4], v: [1, 1, 2], l: [2, 2, 2] }),
    person('leder', 'hat', { H: [3, 0, 3], h: [2, 1, 0], s: [5, 4, 5], v: [3, 0, 3], l: [2, 1, 1] }),
    person('dirndl', 'mop', { h: [7, 3, 0], b: [6, 6, 5], v: [3, 1, 4], a: [2, 2, 4] }),
    person('dirndl', 'scarf', { c: [3, 1, 4], h: [3, 3, 3], b: [5, 5, 5], v: [2, 2, 3], a: [4, 4, 5] })
];
