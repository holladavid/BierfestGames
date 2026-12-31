import { man, woman } from '../athlete/looks.js';

// Who is at the fair on such an evening. Those who walk about are the people of the first row (tent/firstRow.js), from the
// side for once; those behind the counters come with the fair and stay there. So nobody sells sugared almonds and lies in
// the way at the same time.

const like = (look, { top, apron, hair }) => ({ ...look, ...(top && { top }), ...(apron && { apron }), ...(hair && { hair }) });

/** Little Blasi is not here: it is past his bedtime, and he is on the carousel. */
export const GUESTS = [
    like(man('v_gust', '', { shirt: 'jacket', top: 'loden', hair: 'grey', hat: 'alpine', hatColor: [[2, 4, 1], [1, 3, 1]], beard: 'full', build: 'barrel', girth: 1 }), {}),
    like(woman('v_erna', '', { top: 'royalBlue', apron: 'skyBlue', hair: 'chestnut', style: 'curlers', accent: [7, 4, 5], build: 'barrel' }), { top: [[2, 3, 6], [1, 2, 4]] }),
    like(man('v_metzger', '', { shirt: 'check', top: 'red', hair: 'brown', style: 'bald', beard: 'moustache', build: 'barrel', girth: 1 }), {}),
    like(woman('v_lena', '', { top: 'red', apron: 'skyBlue', hair: 'blond', style: 'braids', accent: [2, 5, 7] }), { top: [[5, 0, 2], [3, 0, 1]], apron: [[2, 5, 6], [1, 3, 5]] }),
    like(man('v_ignaz', '', { shirt: 'jacket', top: 'black', hair: 'white', hat: 'alpine', hatColor: [[4, 2, 0], [3, 1, 0]], beard: 'moustache', legwear: 'black' }), { top: [[3, 3, 3], [2, 2, 2]] }),
    like(woman('v_tante', '', { top: 'purple', apron: 'purple', hair: 'lilac', style: 'curls', glasses: 'thick', build: 'barrel' }), { top: [[3, 0, 3], [1, 0, 1]], apron: [[2, 0, 2], [1, 0, 1]], hair: [[5, 4, 7], [3, 2, 5]] }),
    like(man('v_goalie', '', { top: 'green', hair: 'brown', beard: 'moustache', legwear: 'black', strap: [0, 3, 1] }), { top: [[0, 4, 2], [0, 3, 1]] }),
    like(woman('v_oma', '', { top: 'black', apron: 'black', hair: 'grey', style: 'bun', glasses: 'thick', build: 'halfPint', accent: [6, 0, 1] }), { top: [[2, 2, 4], [1, 1, 2]], apron: [[1, 1, 2], [0, 0, 1]] }),
    like(man('v_kommandant', '', { shirt: 'jacket', top: 'royalBlue', hair: 'brown', beard: 'moustache', legwear: 'black', build: 'barrel' }), { top: [[0, 1, 3], [0, 0, 2]] }),
    like(man('v_vokuhila', '', { top: 'skyBlue', hair: 'blond', style: 'long', beard: 'moustache', legwear: 'black' }), { top: [[2, 4, 6], [1, 2, 5]], hair: [[6, 4, 1], [4, 2, 0]] }),
    like(woman('v_hopfen', '', { top: 'green', apron: 'yellow', hair: 'chestnut', style: 'loose' }), { top: [[1, 4, 1], [0, 2, 0]] }),
    like(man('v_hochwuerden', '', { top: 'black', hair: 'brown', style: 'bald', legwear: 'black' }), { top: [[1, 1, 2], [0, 0, 1]] }),
    man('g_farmer', '', { shirt: 'check', top: 'royalBlue', hair: 'grey', hat: 'alpine', hatColor: [[4, 3, 1], [2, 1, 0]], beard: 'full', build: 'barrel', girth: 1 }),
    woman('g_scarf', '', { top: 'loden', apron: 'white', hair: 'grey', style: 'tucked', hat: 'scarf', hatColor: [[6, 1, 1], [4, 0, 0]], build: 'barrel' })
];

/** Who sells what. */
export const COOK = man('g_cook', '', { top: 'white', hair: 'brown', style: 'bald', beard: 'moustache', legwear: 'black', build: 'barrel', girth: 1 });
export const SHOWPEOPLE = {
    almonds: man('g_baker', '', { top: 'white', hair: 'blond', beard: 'moustache', legwear: 'tan', build: 'barrel', girth: 1 }),
    candy: woman('g_dark', '', { skin: 'dark', top: 'yellow', apron: 'red', hair: 'black', style: 'bun' }),
    lottery: man('g_long', '', { top: 'orange', hair: 'brown', style: 'long', build: 'beanpole', legwear: 'black' }),
    fortune: like(woman('huber', '', { top: 'purple', apron: 'purple', hair: 'grey', style: 'bun', glasses: 'thick', accent: [3, 3, 4] }), { top: [[4, 1, 4], [3, 0, 3]], apron: [[3, 0, 3], [2, 0, 2]], hair: [[5, 5, 6], [3, 3, 4]] }), // Madame Huber. In the evening she is off duty: she stamps only the future
    shooting: man('g_tan', '', { skin: 'tan', shirt: 'check', top: 'green', hair: 'black', style: 'curls', legwear: 'black' }),
    cans: woman('g_red', '', { top: 'green', apron: 'black', hair: 'ginger', style: 'loose' }),
    hearts: woman('g_bob', '', { top: 'pink', apron: 'white', hair: 'chestnut', style: 'bob' }),
    fish: man('g_bald', '', { top: 'skyBlue', hair: 'brown', style: 'bald', beard: 'full', build: 'barrel', girth: 1 }),
    wheat: COOK, sausages: COOK
};

/** Waldi's master: he is always at the other end of the lead. */
export const MASTER_OF_WALDI = man('g_uncle', '', { shirt: 'jacket', top: 'loden', hair: 'white', style: 'bald', beard: 'moustache', glasses: 'thick' });
/** One of the Blechschaedel, in the waistcoat that they wear on every stage. */
export const BAND = man('g_band', '', { shirt: 'jacket', top: 'red', hair: 'black', hat: 'alpine', hatColor: [[0, 4, 1], [0, 2, 0]], beard: 'moustache', legwear: 'brown' });
/** The Lower Village: it comes in black, and in fours. */
export const LOWER = [0, 1, 2, 3].map((i) => man(`g_lower${i}`, '', { top: 'black', hair: ['ginger', 'black', 'brown', 'grey'][i], beard: i % 2 ? 'full' : 'moustache', hat: i === 2 ? 'alpine' : null, hatColor: [[5, 0, 0], [3, 0, 0]], legwear: 'black' }));
