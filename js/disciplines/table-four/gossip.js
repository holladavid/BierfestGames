// What is talked about at table four while nobody is drinking: what the five think of whoever sits down, what they answer
// if somebody only wants to know one thing, and what those who wait shout from behind. They mean well. They are not always right.

/** The first time somebody sits down, by figure: [who says it, what]. The band plays, so white is only white. */
export const WELCOMES = {
    sepp: ['tanaka', 'A GOOD CHAIR.'], vroni: ['lan', 'SIT! TODAY I CARRY.'],
    xaver: ['hinnerk', 'IS THAT CUTLERY?'], resi: ['giorgi', 'AT LAST, A SPEECH!'],
    flori: ['astrid', 'IS THAT A WIG?'], zenzi: ['lan', 'THE FLOWER PAYS, TOO.'],
    hias: ['giorgi', 'YOU BROUGHT SALAD!'], gretl: ['hinnerk', 'A FRESH BREEZE.'],
    wastl: ['tanaka', 'HE SLEEPS WELL.'], toni: ['astrid', 'IS SHE AWAKE?'],
    korbi: ['giorgi', 'NOW THAT IS A HAT!'], mitzi: ['astrid', 'SNOW! LIKE AT HOME.'],
    girgl: ['hinnerk', 'THAT IS MY HAT.'], liesl: ['lan', 'THE GOAT PAYS HALF.'],
    alois: ['hinnerk', 'THE BUS IS GONE.'], traudl: ['tanaka', 'GOOD EVENING, MADAM.']
};

/** Alois has been waiting for that bus since 1962 and asks everybody; and two men have the same hatter. */
export const ANSWERS = {
    alois: { hinnerk: 'IT DID NOT STOP.', lan: 'LATE. AS ALWAYS.', giorgi: 'TO THE BUS!', astrid: 'WE HAD TO JUMP.', tanaka: 'GOOD BUS.' },
    girgl: { hinnerk: 'KEEP THE HAT.' }
};

/** What those behind the bench know better, once somebody drinks. */
export const TIPS = { lage: 'NOT YET! WAIT!', tumbler: 'WATCH THE ICE!', kantsi: 'LISTEN TO IT!', shot: 'LOOK AT HER!', masu: 'BOTH HANDS!' };

export const KNOWS = 0.65;      // so often whoever shouts "left!" is right

/** Somebody behind the bench has an opinion on the two mats: 0 is left. */
export function hearsay(side, random = Math.random) {
    const says = random() < KNOWS ? side : 1 - side;
    return says ? 'RIGHT!' : 'LEFT!';
}
