// The eight tricks. A man and the woman below him in the lobby share one, so a full
// table can have all of them.
//
// Here: what the player reads, and what does not depend on the event (the judges and
// the promille). What a trick does while playing is up to each event; Chug Siphon's
// side is in disciplines/chug-siphon/tricks.js.
import { getLook } from './looks.js';

/**
 * pro, con  what the lobby and the rules card say; con null: no drawback
 * judges    the cards the judges would hold up, changed. `turn` is the result of the
 *           turn: a trick that has to happen first looks in turn.tricks
 * judge     whose card that is: the judges' screen shows the trick at that desk
 * promille  factor on what an event adds to the player's blood
 * says      a judge's own words, instead of the usual comment
 * onPlay    the judges only mention it if it happened in the turn
 */
export const PERKS = {
    regular: {
        name: 'THE REGULAR',
        pro: 'DIETER SCORES YOU HIGHER',
        con: null,
        judges: (cards) => ({ ...cards, dieter: cards.dieter + 1 }),
        judge: 'dieter',
        says: { dieter: 'DIETER: MY BEST DRINKING BUDDY!' }
    },
    turbo: {
        name: 'TURBO GULLET',
        pro: 'SWALLOWS LIKE A DRAIN',
        con: 'BUT COUGHS FOR AGES',
        says: { clara: 'CLARA: DID THAT EVEN TOUCH YOU?' }
    },
    charmer: {
        name: 'CHARMER',
        pro: 'EVEN SVETLANA MELTS',
        con: null,
        judges: (cards) => ({ ...cards, svetlana: Math.max(cards.svetlana, cards.clara) }),
        judge: 'svetlana',
        says: { svetlana: 'SVETLANA: ...CALL ME.' }
    },
    fart: {
        name: 'ROCKET FART',
        pro: 'TWO FARTS PUSH THE BEER DOWN',
        con: 'CLARA HOLDS HER NOSE',
        onPlay: true,
        judges: (cards, turn) => (turn.tricks?.fart ? { ...cards, clara: cards.clara - 0.6 } : cards),
        judge: 'clara',
        says: { clara: 'CLARA: WHAT IS THAT SMELL?!', dieter: 'DIETER: NOW THAT IS TALENT!' }
    },
    sleeper: {
        name: 'SLEEP DRINKER',
        pro: 'KEEPS DRINKING WHILE ASLEEP',
        con: 'WAKE UP CALLS END IN COUGHING',
        onPlay: true,
        says: { svetlana: 'SVETLANA: WERE YOU SNORING?' }
    },
    yodel: {
        name: 'YODELLER',
        pro: 'YODELS, THEN GULPS BIGGER',
        con: 'SVETLANA HATES YODELLING',
        onPlay: true,
        judges: (cards, turn) => (turn.tricks?.yodel ? { ...cards, svetlana: cards.svetlana - 0.5 } : cards),
        judge: 'svetlana',
        says: { dieter: 'DIETER: HOLLADIO!', svetlana: 'SVETLANA: MY EARS!' }
    },
    lucky: {
        name: 'LUCKY DEVIL',
        pro: 'THE FIRST MISTAKE DOES NOT COUNT',
        con: 'THE ANGEL WANTS A BIGGER SHARE',
        onPlay: true,
        says: { clara: 'CLARA: I SAW NOTHING.' }
    },
    liver: {
        name: 'IRON LIVER',
        pro: 'HALF THE PROMILLE, SHORT COUGHS',
        con: null,
        promille: 0.5,
        says: { dieter: 'DIETER: A LIVER MADE OF STEEL!' }
    }
};

/** The trick of a player; figures come from the lobby, without one there is none. */
export const perkIdOf = (player) => (player?.look ? getLook(player.look).perk : null);
