/**
 * Pixel maps of the guests in SchunkelCrowd.js, in two sizes. Letters are colours of the
 * outfit, '.' is transparent: k outline, f F skin, e eyes, m mouth, h H hair, t T hat,
 * s S shirt, v vest or straps, b blouse, a apron, l leather, y Y beer, w foam and white,
 * g socks, d shoes.
 */

export const HEADS = {
    big: {
        hat: [
            '......p...',
            '...kkkpk..',
            '..kttttk..',
            '..kttttk..',
            '.kTTTTTTk.',
            'kttttttttk',
            '.kfefefFk.',
            '.kffffffk.',
            '..kfmmfk..',
            '...kffk...'
        ],
        braids: [
            '..........',
            '...kkkk...',
            '..khHHhk..',
            '.khhhhhhk.',
            '.khffffhk.',
            '.khefFehk.',
            '.khffffhk.',
            '.khkfmkhk.',
            '.khkffkhk.',
            '.kckffkck.'
        ],
        short: [
            '..........',
            '..........',
            '..kkkkkk..',
            '.khhhhhhk.',
            '.khhhhhfk.',
            '.khfffffk.',
            '.kfefefFk.',
            '.kffffffk.',
            '..kfmmfk..',
            '...kffk...'
        ],
        bun: [
            '..........',
            '....kk....',
            '...khhk...',
            '..khHhhk..',
            '.khhhhhhk.',
            '.khfffffk.',
            '.kfefefhk.',
            '.kffffffk.',
            '..kfmmfk..',
            '...kffk...'
        ],
        bald: [
            '..........',
            '..........',
            '...kkkk...',
            '..kfFFfk..',
            '.kffffffk.',
            '.hfefefFh.',
            '.hffffffh.',
            '..hhhhhh..',
            '..kfmmfk..',
            '...kffk...'
        ]
    },
    small: {
        hat: [
            '.....p..',
            '..kkkp..',
            '.kttttk.',
            'kTTTTTTk',
            '.kfefek.',
            '.kffffk.',
            '..kffk..'
        ],
        braids: [
            '..kkkk..',
            '.khHHhk.',
            'khhffhhk',
            'khefFehk',
            'khkffkhk',
            '.ckffkc.'
        ],
        short: [
            '........',
            '..kkkk..',
            '.khhhhk.',
            '.khhffk.',
            '.kfefek.',
            '.kffffk.',
            '..kffk..'
        ],
        bun: [
            '...kk...',
            '..khhk..',
            '.khHhhk.',
            '.khfffk.',
            '.kfefek.',
            '.kffffk.',
            '..kffk..'
        ],
        bald: [
            '........',
            '..kkkk..',
            '.kffFfk.',
            '.hfefeh.',
            '.hffffh.',
            '.khhhhk.',
            '..kffk..'
        ]
    }
};

export const BODIES = {
    big: {
        leder: [
            '.kkkkkkkk.',
            'ksvssssvsk',
            'ksvssssvsk',
            'ksvvvvvvsk',
            'ksvssssvsk',
            'ksvssssvsk',
            'kvvvvvvvvk',
            'kllllllllk',
            'kllllllllk'
        ],
        dirndl: [
            '.kkkkkkkk.',
            'kbbffffbbk',
            'kbvbffbvbk',
            'kbvvvvvvbk',
            'kvvaaaavvk',
            'kvvaaaavvk',
            'kvaaaaaavk',
            'kaaaaaaaak',
            'kaaaaaaaak'
        ],
        jacket: [
            '.kkkkkkkk.',
            'kssswwsssk',
            'kssSwwSssk',
            'kssSwwSssk',
            'kssSssSssk',
            'kssSssSssk',
            'kvvvvvvvvk',
            'kllllllllk',
            'kllllllllk'
        ],
        check: [
            '.kkkkkkkk.',
            'ksSsSsSsSk',
            'kSsSsSsSsk',
            'ksSsSsSsSk',
            'kSsSsSsSsk',
            'ksSsSsSsSk',
            'kvvvvvvvvk',
            'kllllllllk',
            'kllllllllk'
        ]
    },
    small: {
        leder: [
            '.kkkkkk.',
            'ksvssvsk',
            'ksvvvvsk',
            'ksvssvsk',
            'kvvvvvvk',
            'kllllllk'
        ],
        dirndl: [
            '.kkkkkk.',
            'kbbffbbk',
            'kbvvvvbk',
            'kvvaavvk',
            'kvaaaavk',
            'kaaaaaak'
        ],
        jacket: [
            '.kkkkkk.',
            'ksswwssk',
            'ksswwssk',
            'kssSSssk',
            'kvvvvvvk',
            'kllllllk'
        ],
        check: [
            '.kkkkkk.',
            'ksSsSsSk',
            'kSsSsSsk',
            'ksSsSsSk',
            'kvvvvvvk',
            'kllllllk'
        ]
    }
};

const BARE_KNEES = [
    '.kllkkllk.', '.kffkkffk.', '.kffkkffk.', '.kggkkggk.', '.kggkkggk.', '.kggkkggk.', 'kdddkkdddk', 'kkkkkkkkkk'
];
/** What shows below the table top; the first four rows stay when a foot keeps time. */
export const LEGS = {
    leder: BARE_KNEES,
    check: BARE_KNEES,
    jacket: ['.kSskkSsk.', '.kSskkSsk.', '.kSskkSsk.', '.kSskkSsk.', '.kSskkSsk.', '.kSskkSsk.', 'kdddkkdddk', 'kkkkkkkkkk'],
    dirndl: ['kaaaaaaaak', 'kvaaaaaavk', 'kvvvvvvvvk', '.kkkkkkkk.', '..kwkkwk..', '..kwkkwk..', '.kddkkddk.', '.kkkkkkkk.']
};

/** The arm that rests on the table, drawn for the left side. */
export const ARM_REST = {
    big: ['.kk', 'ksk', 'ksk', 'ksk', 'kfk', '.k.'],
    small: ['.k', 'ks', 'ks', 'kf', '.k']
};

/**
 * The toasting arm and mug, for the right side; positions are relative to the body. Alone the
 * mug goes up beside the head (mugX), for a clink it goes further in to meet the neighbour's.
 */
export const ARM_RAISED = {
    big: {
        arm: ['..kfk', '..ksk', '..ksk', '.ksk.', '.ksk.', 'ksk..', 'ksk..', 'kk...'],
        armX: 8, armY: -6, mugX: 8, clinkX: 6, mugY: -13
    },
    small: {
        arm: ['.kf', '.ks', 'ks.', 'ks.', 'k..'],
        armX: 7, armY: -4, mugX: 7, clinkX: 6, mugY: -9
    }
};

export const ARM_CHEST = {
    big: { arm: ['..kfk', '.kssk', 'kssk.', 'kkk..'], armX: 8, armY: 0, mugX: 8, mugY: -6 },
    small: { arm: ['.kf', 'ksk', 'kk.'], armX: 6, armY: 0, mugX: 6, mugY: -4 }
};

export const MUG = {
    big: [
        '.www...',
        'wwwww..',
        'kyyYkk.',
        'kyyYk.k',
        'kyyYk.k',
        'kyyYkk.',
        'kkkkk..'
    ],
    small: [
        '.ww..',
        'wwww.',
        'kyYk.',
        'kyYkk',
        'kkkk.'
    ]
};

export const SPARK = [
    '..w..',
    '.....',
    'w.y.w',
    '.....',
    '..w..'
];

/** On the front table, between the mugs: x is the left edge at the painted table. */
export const PLATES = [
    { x: 29, rows: ['.kk.kk..', 'kYYkYYk.', 'kYkYkYk.', '.kYkYk..', '..kkk...'] }, // a pretzel
    { x: 44, rows: ['...kk...', '..kmmk..', '.kmcmmk.', 'kwwwwwwk', '.kkkkkk.'] }, // sausages
    { x: 74, rows: ['..kkk..', '.kYYYk.', 'kYyYYkk', 'kwwwwwk', '.kkkkk.'] } // half a chicken
];
