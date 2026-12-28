/**
 * Can Stab, drunk by many guests of the same kind: a trick helps, and none of them is the obvious choice. With
 * `node --test` it is a small sample; the numbers in tricks.js were found with a larger one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreOf } from '../js/disciplines/can-stab/CanStabRun.js';
import Round, { CANS } from '../js/disciplines/can-stab/Round.js';
import { TRICKS, dueFor } from '../js/disciplines/can-stab/tricks.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { seeded } from './bots.mjs';
import { LEVELS, gullet } from './can-bots.mjs';
import { SLOW } from './slow.mjs';

const EVENINGS = 100;
const DT = 1 / 60;

/** Three cans against somebody who is just as good and has no trick. */
function evening(skill, perk, seed) {
    const dice = seeded(seed);
    const hands = [gullet(skill, dice, 0), gullet(skill, dice, 1)];
    const [due] = dueFor([perk, null], dice);
    const total = [0, 0];
    const tricks = {};
    let mistakes = 0;
    for (let number = 0; number < CANS; number++) {
        const ready = perk && (due === null || number >= due) && (perk === 'liver' || !tricks[perk]);
        const round = new Round([{}, {}], number, dice, [ready ? perk : null, null]);
        while (!round.over) round.update(DT, hands.map((hand) => hand(round, DT))).tricks.forEach(({ id }) => { tricks[id] = 1; });
        round.times.forEach((time, side) => { total[side] += time; });
        mistakes += round.drinkers[0].mistakes;
    }
    const won = total[0] < total[1];
    const score = ScoringScreen.evaluate({ calculated_score: scoreOf(total[0], won), mistakes, player_bac: 0.3, perk, tricks }).finalScore;
    return { won: Number(won), score };
}
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

test('no trick is a burden, and none wins the evening alone', SLOW, () => {
    const found = [];
    for (const skill of LEVELS) {
        const all = (perk) => Array.from({ length: EVENINGS }, (_, n) => evening(skill, perk, 4711 + n * 13));
        const without = mean(all(null).map(({ score }) => score));
        for (const perk of Object.keys(TRICKS)) {
            const evenings = all(perk);
            const wins = mean(evenings.map(({ won }) => won));
            const more = mean(evenings.map(({ score }) => score)) - without;
            if (wins < 0.4 || wins > 0.78) found.push(`${skill}, ${perk}: wins ${Math.round(wins * 100)} %`);
            if (more < -0.35 || more > 1.25) found.push(`${skill}, ${perk}: ${more.toFixed(2)} points of the jury`);
        }
    }
    assert.deepEqual(found, []);
});
