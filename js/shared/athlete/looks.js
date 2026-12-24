// The figures players pick from: eight men in Lederhosen, eight women in Dirndl.
// Data only. sideSheet.js (intro, podium) and front.js (lobby, disciplines) draw it.
//
// Telling them apart must not hang on one thing: within each row every figure has
// its own clothing colour *and* its own head (hair, hat, beard, glasses).
// The man and the woman at the same place in their row share a trick (perks.js).
// Colours are Atari ST 9-bit [r, g, b].

export const SKIN = {
    light: { base: [7, 5, 3], shade: [6, 4, 2], flush: [7, 4, 2], hot: [7, 4, 3], choke: [7, 2, 2], cheek: [7, 2, 2] },
    tan: { base: [6, 4, 2], shade: [5, 3, 1], flush: [6, 3, 1], hot: [6, 3, 2], choke: [6, 1, 1], cheek: [6, 2, 1] },
    dark: { base: [4, 2, 1], shade: [3, 1, 0], flush: [4, 1, 0], hot: [4, 1, 1], choke: [5, 0, 0], cheek: [5, 1, 1] }
};

const HAIR = {
    brown: [[2, 1, 0], [1, 0, 0]],
    chestnut: [[4, 1, 0], [2, 1, 0]],
    black: [[1, 1, 2], [0, 0, 1]],
    blond: [[7, 6, 1], [5, 4, 0]],
    ginger: [[7, 3, 0], [5, 1, 0]],
    grey: [[5, 5, 5], [3, 3, 4]],
    white: [[7, 7, 7], [5, 5, 6]]
};

/** Main colour and its shade. */
const CLOTH = {
    skyBlue: [[3, 5, 7], [2, 3, 6]],
    red: [[6, 0, 1], [4, 0, 0]],
    yellow: [[7, 6, 0], [6, 4, 0]],
    green: [[0, 5, 1], [0, 3, 0]],
    purple: [[4, 1, 6], [2, 0, 4]],
    orange: [[7, 3, 0], [5, 2, 0]],
    black: [[2, 2, 2], [1, 1, 1]],
    white: [[7, 7, 7], [5, 5, 6]],
    royalBlue: [[1, 2, 6], [0, 1, 4]],
    pink: [[7, 2, 5], [5, 1, 3]],
    teal: [[0, 5, 5], [0, 3, 3]],
    loden: [[1, 3, 1], [0, 2, 0]]
};

const LEATHER = {
    brown: [[4, 2, 0], [2, 1, 0]],
    black: [[2, 2, 2], [1, 1, 1]],
    tan: [[6, 4, 1], [4, 2, 0]]
};

function man(id, name, o) {
    return {
        id, name, body: 'lederhosen',
        skin: SKIN[o.skin || 'light'],
        hair: HAIR[o.hair || 'brown'],
        style: o.style || 'short',
        hat: o.hat || null,
        hatColor: o.hatColor || null,
        beard: o.beard || null,
        glasses: Boolean(o.glasses),
        shirt: o.shirt || 'plain', // 'check' | 'plain' | 'jacket'
        top: CLOTH[o.top],
        legwear: LEATHER[o.legwear || 'brown'],
        strap: o.strap || LEATHER[o.legwear || 'brown'][1],
        socks: o.socks || [5, 5, 5],
        accent: o.accent || [7, 6, 1],
        perk: o.perk
    };
}

function woman(id, name, o) {
    return {
        id, name, body: 'dirndl',
        skin: SKIN[o.skin || 'light'],
        hair: HAIR[o.hair],
        style: o.style,
        hat: o.hat || null,
        hatColor: o.hatColor || null,
        beard: null,
        glasses: Boolean(o.glasses),
        shirt: 'blouse',
        top: CLOTH[o.top],
        apron: CLOTH[o.apron],
        socks: o.socks || [7, 7, 7],
        accent: o.accent || [7, 6, 1],
        perk: o.perk
    };
}

export const MEN = [
    man('sepp', 'SEPP', { perk: 'regular', shirt: 'check', top: 'skyBlue', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]] }),
    man('xaver', 'XAVER', { perk: 'turbo', shirt: 'check', top: 'red', hair: 'ginger', style: 'bald', beard: 'full', legwear: 'black' }),
    man('flori', 'FLORI', { perk: 'charmer', top: 'yellow', hair: 'blond', style: 'curls' }),
    man('hias', 'HIAS', { perk: 'fart', shirt: 'check', top: 'green', hair: 'black', hat: 'cap', hatColor: [[4, 4, 4], [2, 2, 2]], beard: 'moustache', legwear: 'tan' }),
    man('wastl', 'WASTL', { perk: 'sleeper', top: 'purple', hair: 'chestnut', style: 'long', hat: 'headband', accent: [7, 7, 0] }),
    man('korbi', 'KORBI', { perk: 'yodel', skin: 'dark', top: 'orange', hair: 'black', style: 'mohawk', legwear: 'black', strap: [0, 5, 5] }),
    man('girgl', 'GIRGL', { perk: 'lucky', skin: 'tan', top: 'black', hair: 'black', hat: 'tall', hatColor: [[1, 1, 1], [0, 0, 0]], accent: [7, 0, 0] }),
    man('alois', 'ALOIS', { perk: 'liver', shirt: 'jacket', top: 'loden', hair: 'white', beard: 'full', glasses: true })
];

export const WOMEN = [
    woman('vroni', 'VRONI', { perk: 'regular', top: 'red', apron: 'white', hair: 'blond', style: 'braids', accent: [7, 0, 0] }),
    woman('resi', 'RESI', { perk: 'turbo', skin: 'tan', top: 'royalBlue', apron: 'pink', hair: 'black', style: 'bun' }),
    woman('zenzi', 'ZENZI', { perk: 'charmer', top: 'green', apron: 'white', hair: 'ginger', style: 'loose', hat: 'wreath' }),
    woman('gretl', 'GRETL', { perk: 'fart', top: 'pink', apron: 'black', hair: 'chestnut', style: 'ponytail', accent: [0, 6, 7] }),
    woman('toni', 'TONI', { perk: 'sleeper', top: 'black', apron: 'yellow', hair: 'black', style: 'bob', socks: [1, 1, 1] }),
    woman('mitzi', 'MITZI', { perk: 'yodel', skin: 'dark', top: 'orange', apron: 'teal', hair: 'black', style: 'afro', accent: [7, 7, 0] }),
    woman('liesl', 'LIESL', { perk: 'lucky', top: 'purple', apron: 'white', hair: 'brown', style: 'tucked', hat: 'scarf', hatColor: [[7, 6, 0], [6, 4, 0]], accent: [6, 0, 1] }),
    woman('traudl', 'TRAUDL', { perk: 'liver', top: 'teal', apron: 'white', hair: 'grey', style: 'granny', glasses: true })
];

export const LOOKS = [...MEN, ...WOMEN];
export const DEFAULT_LOOK = MEN[0];

export const getLook = (id) => LOOKS.find((look) => look.id === id) || DEFAULT_LOOK;

/**
 * A free figure for the next player: from the same row as the last one, and if possible
 * in a clothing colour nobody wears yet.
 * @param {string[]} taken look ids in the order the players registered
 */
export function suggestLook(taken) {
    const worn = new Set(taken.map((id) => getLook(id).top));
    const last = taken.length ? getLook(taken[taken.length - 1]) : DEFAULT_LOOK;
    const [near, far] = last.body === 'dirndl' ? [WOMEN, MEN] : [MEN, WOMEN];
    const free = [...near, ...far].filter((look) => !taken.includes(look.id));
    return free.find((look) => near.includes(look) && !worn.has(look.top)) || free[0];
}
