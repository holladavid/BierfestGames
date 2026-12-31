// The figures players pick from: eight men in Lederhosen, eight women in Dirndl.
// Data only. sideSheet.js (intro) and front.js (everywhere else) draw it.
//
// Telling them apart must not hang on one thing: within each row every figure has
// its own clothing colour *and* its own head (hair, hat, beard, glasses). On top of that
// each has a face of its own (`eyes`, `mouth`) and a trademark from its story (quirks.js).
// The man and the woman at the same place in their row share a trick (perks.js).
// So does the build: two men and two women share each of the four (builds.js), so that a row is
// not eight times the same outline with another head.
// Colours are Atari ST 9-bit [r, g, b].

import { BUILDS } from './builds.js';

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
    white: [[7, 7, 7], [5, 5, 6]],
    neon: [[1, 7, 4], [0, 5, 3]],
    lilac: [[6, 5, 7], [4, 3, 6]]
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

export function man(id, name, o) {
    return {
        id, name, body: 'lederhosen',
        skin: SKIN[o.skin || 'light'],
        hair: HAIR[o.hair || 'brown'],
        style: o.style || 'short',
        hat: o.hat || null,
        hatColor: o.hatColor || null,
        beard: o.beard || null,
        glasses: o.glasses || null, // 'thick' | 'shades' | 'heart'
        eyes: o.eyes || 'open',
        mouth: o.mouth || 'smile',
        build: BUILDS[o.build || 'plain'],
        girth: o.girth || 0, // a belly before the first beer, on top of the build's
        shirt: o.shirt || 'plain', // 'check' | 'plain' | 'jacket'
        top: CLOTH[o.top],
        legwear: LEATHER[o.legwear || 'brown'],
        strap: o.strap || LEATHER[o.legwear || 'brown'][1],
        socks: o.socks || [5, 5, 5],
        accent: o.accent || [7, 6, 1],
        perk: o.perk
    };
}

export function woman(id, name, o) {
    return {
        id, name, body: 'dirndl',
        skin: SKIN[o.skin || 'light'],
        hair: HAIR[o.hair],
        style: o.style,
        hat: o.hat || null,
        hatColor: o.hatColor || null,
        beard: null,
        glasses: o.glasses || null,
        eyes: o.eyes || 'open',
        mouth: o.mouth || 'smile',
        build: BUILDS[o.build || 'plain'],
        girth: o.girth || 0,
        shirt: 'blouse',
        top: CLOTH[o.top],
        apron: CLOTH[o.apron],
        socks: o.socks || [7, 7, 7],
        accent: o.accent || [7, 6, 1],
        perk: o.perk
    };
}

export const MEN = [
    man('sepp', 'SEPP', {
        perk: 'regular', build: 'barrel', shirt: 'check', top: 'skyBlue', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]],
        eyes: 'lids'
    }),
    man('xaver', 'XAVER', {
        perk: 'turbo', build: 'wardrobe', shirt: 'check', top: 'red', hair: 'ginger', style: 'bald', beard: 'full', legwear: 'black',
        mouth: 'gold'
    }),
    man('flori', 'FLORI', { perk: 'charmer', build: 'wardrobe', top: 'yellow', hair: 'blond', style: 'curls', eyes: 'wink', mouth: 'smirk' }),
    man('hias', 'HIAS', {
        perk: 'fart', build: 'barrel', shirt: 'check', top: 'green', hair: 'black', hat: 'cabbage', hatColor: [[4, 6, 1], [1, 4, 0]],
        beard: 'moustache', legwear: 'tan', girth: 1
    }),
    man('wastl', 'WASTL', { perk: 'sleeper', build: 'beanpole', top: 'purple', hair: 'chestnut', style: 'long', hat: 'headband', accent: [7, 7, 0], eyes: 'shut' }),
    man('korbi', 'KORBI', {
        perk: 'yodel', build: 'halfPint', skin: 'dark', top: 'orange', hair: 'neon', style: 'mohawk', legwear: 'black', strap: [0, 5, 5],
        mouth: 'sneer'
    }),
    man('girgl', 'GIRGL', {
        perk: 'lucky', build: 'beanpole', skin: 'tan', top: 'black', hair: 'black', hat: 'tall', hatColor: [[1, 1, 1], [0, 0, 0]], accent: [7, 0, 0],
        mouth: 'grin'
    }),
    man('alois', 'ALOIS', { perk: 'liver', build: 'halfPint', shirt: 'jacket', top: 'loden', hair: 'white', beard: 'full', glasses: 'thick' })
];

export const WOMEN = [
    woman('vroni', 'VRONI', { perk: 'regular', build: 'wardrobe', top: 'red', apron: 'white', hair: 'blond', style: 'braids', accent: [7, 0, 0], mouth: 'gap' }),
    woman('resi', 'RESI', { perk: 'turbo', build: 'beanpole', skin: 'tan', top: 'royalBlue', apron: 'pink', hair: 'black', style: 'bun', mouth: 'talk' }),
    woman('zenzi', 'ZENZI', { perk: 'charmer', build: 'barrel', top: 'green', apron: 'white', hair: 'ginger', style: 'loose', hat: 'wreath', eyes: 'up' }),
    woman('gretl', 'GRETL', { perk: 'fart', build: 'beanpole', top: 'pink', apron: 'black', hair: 'chestnut', style: 'palm', accent: [0, 6, 7], eyes: 'side', mouth: 'puffed' }),
    woman('toni', 'TONI', { perk: 'sleeper', build: 'wardrobe', top: 'black', apron: 'yellow', hair: 'black', style: 'bob', socks: [1, 1, 1], glasses: 'shades', mouth: 'flat' }),
    woman('mitzi', 'MITZI', { perk: 'yodel', build: 'halfPint', skin: 'dark', top: 'orange', apron: 'teal', hair: 'black', style: 'afro', accent: [7, 7, 0], mouth: 'grin' }),
    woman('liesl', 'LIESL', {
        perk: 'lucky', build: 'barrel', top: 'purple', apron: 'white', hair: 'brown', style: 'tucked', hat: 'scarf', hatColor: [[7, 6, 0], [6, 4, 0]],
        accent: [6, 0, 1], eyes: 'wink', mouth: 'grin'
    }),
    woman('traudl', 'TRAUDL', { perk: 'liver', build: 'halfPint', top: 'teal', apron: 'white', hair: 'lilac', style: 'curlers', accent: [7, 2, 5], glasses: 'heart', girth: 2 })
];

export const LOOKS = [...MEN, ...WOMEN];
export const DEFAULT_LOOK = MEN[0];

/** She brings the beer, in the opening ceremony as at Mass Lift, and is nobody's to pick. */
export const WAITRESS_LOOK = {
    ...WOMEN[0], id: 'waitress', build: BUILDS.plain, mouth: 'grin', style: 'braids',
    hair: [[4, 1, 0], [2, 1, 0]], top: [[1, 3, 6], [0, 2, 4]], apron: [[7, 7, 7], [5, 5, 6]]
};

/** He sits down where somebody has nobody to sit down with; nobody's to pick, either. */
export const SMITH_LOOK = man('smith', 'THE SMITH', {
    build: 'wardrobe', top: 'black', hair: 'black', style: 'bald', beard: 'full', legwear: 'black', mouth: 'flat', girth: 1
});

/** The country youth: hers is the tractor, his the place at the wheel. She drinks a can with whoever has nobody. */
export const BURGL_LOOK = woman('burgl', 'BURGL', {
    build: 'plain', top: 'green', apron: 'black', hair: 'ginger', style: 'braids', socks: [5, 4, 1], accent: [7, 6, 0], eyes: 'side', mouth: 'gap'
});

/** What she says goes for them as well: from the country youth, both of age, one of them for longer than he admits. */
export const YOUTH_LOOK = man('vitus', 'VITUS', {
    build: 'beanpole', shirt: 'check', top: 'royalBlue', hair: 'blond', legwear: 'black', eyes: 'lids', mouth: 'gap'
});

/** On his way to the loo, which is two kilometres off. By day he is the coach (tent/grandpa.js), asleep. */
export const GRANDPA_LOOK = man('grandpa', 'GRANDPA', {
    build: 'halfPint', shirt: 'jacket', top: 'loden', hair: 'white', hat: 'alpine', hatColor: [[4, 3, 1], [2, 1, 0]], beard: 'moustache', eyes: 'lids', mouth: 'flat'
});

/** The innkeeper: referee wherever two of his guests have to be told apart. Also nobody's to pick. */
export const HOST_LOOK = man('host', 'THE HOST', {
    build: 'barrel', top: 'white', hair: 'brown', style: 'bald', beard: 'moustache', legwear: 'black', strap: [0, 4, 1], girth: 1
});

/** One of the judges, on his break. He knows the regulars, and every table from below. */
export const DIETER_LOOK = man('dieter', 'DIETER', {
    build: 'barrel', shirt: 'check', top: 'red', hair: 'chestnut', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]], beard: 'full', mouth: 'grin', girth: 1
});

/** The sporty one of the judges (shared/judges/clara.js), when there is nothing to be timed: a red pony tail, a sweatband and a club jacket. */
export const CLARA_LOOK = {
    ...woman('clara', 'CLARA', { build: 'beanpole', top: 'green', apron: 'green', hair: 'ginger', style: 'tucked', hat: 'headband', accent: [7, 7, 7], socks: [7, 7, 7], mouth: 'flat' }),
    body: 'lederhosen', legwear: [[1, 1, 3], [0, 0, 2]], strap: [0, 3, 0], lady: true, sleeves: true
};

/** The judge (shared/judges/svetlana.js), on her way to somebody's cheek: platinum waves and a velvet Dirndl. She is not a member. She is the treasurer. */
export const SVETLANA_LOOK = {
    ...woman('svetlana', 'SVETLANA', { build: 'plain', top: 'red', apron: 'white', hair: 'blond', style: 'loose', accent: [7, 0, 2], eyes: 'wink', mouth: 'smirk' }),
    hair: [[7, 7, 5], [6, 4, 0]], top: [[5, 0, 1], [3, 0, 0]], apron: [[2, 0, 1], [1, 0, 0]]
};

/** The fire brigade: ready for action. Only standing up is difficult. */
export const FIREMEN = ['beanpole', 'barrel'].map((build) => man(build === 'barrel' ? 'fireman_round' : 'fireman', 'THE BRIGADE', {
    build, top: 'royalBlue', hair: build === 'barrel' ? 'ginger' : 'black', beard: build === 'barrel' ? 'moustache' : null, legwear: 'black', strap: [6, 6, 6]
}));

export const getLook = (id) => LOOKS.find((look) => look.id === id) ?? [SMITH_LOOK, BURGL_LOOK].find((look) => look.id === id) ?? DEFAULT_LOOK;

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
