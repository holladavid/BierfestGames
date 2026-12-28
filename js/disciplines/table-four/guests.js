import { man, woman } from '../../shared/athlete/looks.js';

// Five passengers of the 1962 bus. It was on its way to the big shooting fair in Hannover and has not stopped here;
// they got off anyway. They know exactly what they are doing. It is the village that has to make an effort.
//
//   word      what they call, and what one has to answer; `twin`: a real toast from somewhere else that looks much the same
//   tongue    what they speak at home, for whoever has answered in it when somebody else had asked
//   vessel    drinks/vessels.js; `takes`: s until it is empty for somebody sober, `on`: where it stands, px from the seat
//   hint      what they say when it is time for what belongs to it (customs.js)
//   seat      where they sit; `crown`: px that a hat or a bun is higher than the head
//   feint     what they do when they do not mean anybody (evening.js), and what they say meanwhile
//   voice     [vowel, Hz, s, s of pause after it], each

export const GUESTS = [
    {
        id: 'hinnerk', name: 'HINNERK', tongue: 'GERMAN', from: 'de', seat: 35, crown: 13, on: 12,
        word: 'PROST!', twin: ['PROOST!', 'DUTCH'], vessel: 'lage', takes: 1.7, hint: 'THEN THE KORN!',
        feint: { how: 'hat', says: ['MOIN.', 'A FINE HAT.', 'SEVEN KNOTS OF WIND.'] },
        voice: [['o', 147, 0.34, 0]],
        look: {
            ...man('hinnerk', 'HINNERK', { build: 'plain', top: 'black', hair: 'grey', hat: 'tall', hatColor: [[2, 2, 2], [1, 1, 1]], legwear: 'black', beard: 'moustache', eyes: 'lids', mouth: 'flat', accent: [6, 6, 7] }),
            coat: 'tails', sleeves: true, gloves: [7, 7, 7]
        }
    },
    {
        id: 'lan', name: 'LAN', tongue: 'VIETNAMESE', from: 'vn', seat: 77, crown: 9, on: 12,
        word: 'MỘT, HAI, BA, DÔ!', twin: ['UNO, DOS, TRES!', 'SPANISH'], vessel: 'tumbler', takes: 1.6, hint: 'MIND THE ICE!',
        feint: { how: 'counts', says: ['FIVE, SIX, SEVEN...', 'WHO HAS NOT PAID?', 'MORE ICE?'] },
        voice: [['o', 330, 0.13, 0.04], ['a', 392, 0.13, 0.04], ['a', 349, 0.13, 0.05], ['o', 523, 0.4, 0]],
        look: {
            ...woman('lan', 'LAN', { build: 'plain', top: 'teal', apron: 'yellow', hair: 'black', style: 'bun', eyes: 'open', mouth: 'grin', accent: [6, 0, 1] }),
            body: 'lederhosen', legwear: [[2, 2, 2], [1, 1, 1]], strap: [1, 1, 1], lady: true, coat: 'apron'
        }
    },
    {
        id: 'giorgi', name: 'GIORGI', tongue: 'GEORGIAN', from: 'ge', seat: 119, crown: 9, on: 2,
        word: 'GAUMARJOS!', twin: ['GEIA MAS!', 'GREEK'], vessel: 'kantsi', takes: 2.4, hint: 'LET THE AIR IN!',
        feint: { how: 'speech', says: ['TO THE VILLAGE...', 'TO THE BUS...', 'TO MY MOTHER...', 'TO THE GOAT...'] },
        voice: [['a', 110, 0.16, 0.02], ['u', 117, 0.1, 0.02], ['a', 131, 0.2, 0.03], ['o', 165, 0.5, 0]],
        look: {
            ...man('giorgi', 'GIORGI', { build: 'barrel', top: 'black', hair: 'black', hat: 'fleece', legwear: 'black', beard: 'full', eyes: 'open', mouth: 'grin', girth: 1 }),
            coat: 'chokha', sleeves: true
        }
    },
    {
        id: 'astrid', name: 'ASTRID', tongue: 'SWEDISH', from: 'se', seat: 205, crown: 3, on: 13,
        word: 'SKÅL!', twin: ['SLÁINTE!', 'IRISH'], vessel: 'shot', takes: 0.6, hint: 'AND NOW LOOK!',
        feint: { how: 'hums', says: ['HUM, HUM, HUM...', 'STILL SEVEN VERSES.', 'IS THERE HERRING?'] },
        voice: [['o', 440, 0.12, 0], ['o', 587, 0.42, 0]],
        look: {
            ...woman('astrid', 'ASTRID', { build: 'beanpole', top: 'royalBlue', apron: 'yellow', hair: 'blond', style: 'braids', eyes: 'open', mouth: 'smile', accent: [7, 6, 0] }),
            body: 'lederhosen', legwear: [[2, 2, 2], [1, 1, 1]], strap: [1, 1, 1], lady: true, coat: 'jumper', sleeves: true
        }
    },
    {
        id: 'tanaka', name: 'MR TANAKA', tongue: 'JAPANESE', from: 'jp', seat: 246, crown: 3, on: 12,
        word: 'KANPAI!', twin: ['GAN BEI!', 'CHINESE'], vessel: 'masu', takes: 1.6, hint: '...',
        feint: { how: 'polishes', says: ['...', 'GOOD WOOD.', 'PINE, I THINK.'] },
        voice: [['a', 196, 0.16, 0.02], ['a', 220, 0.12, 0], ['i', 208, 0.22, 0]],
        look: {
            ...man('tanaka', 'MR TANAKA', { build: 'halfPint', top: 'royalBlue', hair: 'black', hat: 'headband', legwear: 'black', glasses: 'thick', eyes: 'open', mouth: 'flat', accent: [7, 7, 7] }),
            coat: 'happi'
        }
    }
];

export const guestBy = (id) => GUESTS.find((guest) => guest.id === id);
