/**
 * What Mrs. Huber certifies: something that has really happened to this player this evening. The tournament has kept book
 * of it all along (points, mistakes, tricks, promille, what is left in the bottle), and here it is read out. No two
 * players of an evening get the same line, and what only one of them can claim is given away first.
 *
 * No DOM access on purpose: tested with `npm test`.
 */
import { PORTIONS } from '../../shared/athlete/drinks/index.js';

const ORDINALS = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH'];
export const ordinal = (place) => ORDINALS[place] ?? `${place + 1}TH`;

/** Who has made the most mistakes at an event (at least `from`), and what that looked like. */
const MISTAKES = {
    masskrug_stemmen: { from: 2, lines: ['SPILLED MORE BEER', 'THAN ANYBODY ELSE.', 'ALL OF IT ON DIETER.'] },
    volksfestlauf: { from: 1, lines: ['HAS MET EVERY DOG', 'AT THE FAIR.', 'PERSONALLY.'] },
    trichter_exen: { from: 2, lines: ['COUGHED SO LOUDLY', 'THAT THE COW SAID', '"BLESS YOU".'] },
    fingerhakeln: { from: 1, lines: ['PULLED BEFORE THE', 'SIGNAL. THE SIGNAL', 'HAS APOLOGISED.'] },
    kronkorken: { from: 2, lines: ['THE BOTTLE CAPS', 'ARE STILL LOOKING', 'FOR THE TABLE.'] },
    dosenstechen: { from: 2, lines: ['HAD THREE CANS.', 'THE SHIRT HAD', 'MOST OF THEM.'] },
    zuprosten: { from: 1, lines: ['CONFUSED FIVE NATIONS', 'IN ONE ROUND.', 'POLITELY.'] }
};
/** Where every trick that is played gets noted down; elsewhere some of them only show in the judges' faces. */
const NOTES_TRICKS = ['fingerhakeln', 'kronkorken', 'dosenstechen', 'zuprosten', 'volksfestlauf'];
const SILENT = ['liver', 'regular']; // ...and these two work without anybody doing anything

/** True for everybody who has been here, so there is one for each of eight, whatever happens. */
const FOR_ANYBODY = [
    ['WAS THERE.', 'THERE ARE WITNESSES.'],
    ['CAME. STAYED.', 'FOUND THE WAY HOME.', 'ALMOST.'],
    ['SLEPT ON THE MEADOW.', 'THE COW HEARD NOTHING.'],
    ['SIGNED THE BOOK', 'SO THAT ONE CAN', 'ALMOST READ IT.'],
    ['HELD ON TO THE BENCH.', 'THE BENCH IS FINE.'],
    ['KNOWS THE WAY TO', 'THE WC BY HEART.', '2 KM, STRAIGHT ON.'],
    ['CLAPPED FOR OTHERS.', 'THEY HAVE NOTICED.'],
    ['CAME WITH TWO SHOES.', 'LEAVES WITH TWO SHOES.', 'NOT THE SAME ONES.']
];
/** What stands in for somebody on the podium has had an evening as well. */
export const STAND_INS = [null, { name: 'FULL MASS', lines: ['DID NOT SPILL A DROP.', 'DID NOT MOVE, EITHER.'] }, { name: 'A PRETZEL', lines: ['CAME WITH SALT.', 'STAYED TO THE END.'] }];
/** All of them on one sheet: for a rematch, and for people in a hurry. */
export const ALL_AT_ONCE = { first: ['WERE ALL HERE.', 'THERE ARE WITNESSES.'], again: ['WERE ALL HERE. AGAIN.', 'SO WERE THE WITNESSES.'] };

const sum = (list) => list.reduce((total, value) => total + value, 0);
/** The one player for whom `of` is highest; null if two of them share that, or if it is below `from`. */
function top(people, of, from = -Infinity) {
    const ranked = people.map((who) => [who, of(who)]).filter(([, value]) => Number.isFinite(value)).sort((a, b) => b[1] - a[1]);
    if (!ranked.length || ranked[0][1] < from || ranked[1]?.[1] === ranked[0][1]) return null;
    return ranked[0][0];
}

/** Everybody with everything that the book says about them, best first. */
function readBook({ events, history, players }, results) {
    return results.flatMap(({ player_id: id, calculated_score: points }, place) => {
        const player = players.find((candidate) => candidate.id === id);
        if (!player) return [];
        const turns = history.flatMap((ranked, event) => {
            const at = ranked.findIndex((result) => result.player_id === id);
            return at < 0 || !events[event] ? [] : [{ event: events[event], place: at, of: ranked.length, result: ranked[at] }];
        });
        return [{ id, player, place, points, turns }];
    });
}

/** [{ id: what kind of reason, who: player_id, lines }], everything that is true and worth a stamp. */
function reasons(tournament, results) {
    const people = readBook(tournament, results);
    const crowd = people.length > 1;
    const found = [];
    const add = (id, who, lines) => { if (who) found.push({ id, who: who.id, lines }); };
    const at = (who, id) => who.turns.find(({ event }) => (event.like ?? event.id) === id)?.result;
    const mistakes = (who) => sum(who.turns.map(({ result }) => result.mistakes ?? 0));

    for (const [id, { from, lines }] of Object.entries(MISTAKES)) add(id, top(people, (who) => at(who, id)?.mistakes ?? NaN, from), lines);
    for (const who of people) {
        const { place, turns, player } = who;
        const wins = turns.filter((turn) => turn.place === 0 && turn.of > 1);
        const several = turns.length > 1;
        if (place > 0 && several && wins.length) add('best', who, ['WAS THE BEST OF ALL', `AT ${wins.at(-1).event.name}.`, 'BRIEFLY.']);
        if (place === 0 && several && crowd && !wins.length) add('never', who, ['NEVER WON AN EVENT.', 'WON ANYWAY.', 'WE HAVE CHECKED TWICE.']);
        if (place > 0 && people[place - 1].points - who.points <= 0.3) add('wind', who, ['ONLY JUST NOT.', 'IT WAS THE WIND.']);
        if (turns.length > 2 && !mistakes(who)) add('clean', who, ['DID NOTHING WRONG', 'ALL EVENING.', 'SUSPICIOUS.']);
        if (people.length > 2 && wins.length && turns.some((turn) => turn.place === turn.of - 1 && turn.of > 2)) add('tour', who, ['FIRST ONCE, LAST ONCE.', 'HAS SEEN THE WHOLE', 'VILLAGE ON THE WAY.']);
        if (people.length > 2 && turns.length > 2 && turns.every((turn) => turn.place === place)) add('clock', who, [`ALWAYS ${ordinal(place)}.`, 'THE CHURCH CLOCK', 'IS LESS RELIABLE.']);
        const quiet = turns.filter(({ event, result }) => NOTES_TRICKS.includes(event.like ?? event.id) && result.perk && !SILENT.includes(result.perk));
        if (quiet.length && quiet.every(({ result }) => !Object.keys(result.tricks ?? {}).length)) add('trick', who, ['HAD A TRICK.', 'FORGOT TO MENTION IT.']);
        if (player.drinks === 0 && !tournament.kids) add('cork', who, ['BROUGHT A BOTTLE.', 'TOOK HOME THE CORK.']);
        if (several && player.drinks === PORTIONS) add('bottle', who, ['BROUGHT A BOTTLE.', 'TOOK IT HOME AGAIN.', 'NOBODY KNOWS WHY.']);
    }
    if (!crowd) return found;
    const promille = ({ player }) => player.promille ?? 0;
    add('brewery', top(people, promille, 1), ['HAS SAVED', 'THE BREWERY.']);
    const sober = top(people, (who) => -promille(who));
    if (people.some((who) => who !== sober && promille(who) >= 1)) add('sober', sober, ['REMEMBERS YESTERDAY.', 'HAS PROMISED', 'TO SAY NOTHING.']);
    const pulled = (who) => sum(who.turns.map(({ result }) => result.tent ?? 0));
    add('tent', top(people, pulled, 0.3), ['THE TENT PULLED', 'FOR THIS ONE. THE', 'TENT WAS THIRSTY.']);
    add('against', top(people, (who) => -pulled(who), 0.3), ['THE TENT PULLED', 'THE OTHER WAY.', 'NOTHING PERSONAL.']);
    add('curtains', top(people, (who) => sum(who.turns.map(({ result }) => result.tricks?.fart ?? 0)), 2), ['THE FIRST ROW', 'WILL REMEMBER.', 'SO WILL THE CURTAINS.']);
    const smile = (who) => Math.max(...who.turns.map(({ result }) => result.judges?.find?.(({ name }) => name === 'SVETLANA')?.score ?? 0));
    add('smile', top(people, smile, 9), ['SVETLANA HAS SMILED.', 'THERE IS NO PHOTO.']);
    return found;
}

/**
 * @param {object} tournament events, history and players of core/Tournament.js
 * @param {object[]} results best first, one for everybody who gets something
 * @returns {Map<string, { id: string, lines: string[] }>} by player_id
 */
export function certificatesFor(tournament, results) {
    const open = reasons(tournament, results);
    const given = new Map();
    const claims = (id) => open.filter((reason) => reason.id === id).length;
    let waiting = results.map(({ player_id: id }) => id);
    while (waiting.length) {
        // whoever has the fewest to choose from goes first, and takes what the fewest others could have
        const choice = (id) => open.filter(({ who }) => who === id);
        const [next] = waiting.filter((id) => choice(id).length).sort((a, b) => choice(a).length - choice(b).length || waiting.indexOf(b) - waiting.indexOf(a));
        if (!next) break;
        const [best] = choice(next).sort((a, b) => claims(a.id) - claims(b.id) || open.indexOf(a) - open.indexOf(b));
        given.set(next, { id: best.id, lines: best.lines });
        waiting = waiting.filter((id) => id !== next);
        for (let i = open.length - 1; i >= 0; i--) if (open[i].id === best.id) open.splice(i, 1);
    }
    waiting.reverse().forEach((id, i) => given.set(id, { id: `anybody${i}`, lines: FOR_ANYBODY[i % FOR_ANYBODY.length] }));
    return given;
}
