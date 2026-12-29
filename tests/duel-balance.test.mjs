/**
 * Finger Pull: a trick may help, but no figure may be the obvious choice. Two of the same kind pull
 * against each other, one of them with a trick, and it is counted how often that one wins, and what the
 * judges make of it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Bout from '../js/disciplines/finger-pull/Bout.js';
import { fightOf, scoreOf } from '../js/disciplines/finger-pull/FingerPullRun.js';
import { TRICKS } from '../js/disciplines/finger-pull/tricks.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { seeded } from './bots.mjs';
import { SLOW } from './slow.mjs';

const RUNS = 500;
const DT = 1 / 60;

// Heads: `lag` s until they have noticed something, and make(dice) => (me, other, time) => pressed. They
// see the other one as he was `lag` ago.
const HEADS = {
    holder: { lag: 0.28, make: () => (me) => me.holding || me.breath > 0.15 }, // pulls until nothing is left
    first: {
        lag: 0.4,
        make(dice) { // on and off, whatever happens
            let [until, on] = [0, true];
            return (me, other, time) => {
                if (time > until) { on = !on; until = time + (on ? 0.8 + dice() * 1.5 : 0.5 + dice() * 0.8); }
                return on;
            };
        }
    },
    guest: {
        lag: 0.36,
        make(dice) { // sees every second chance
            let [nerve, sees] = [0.05 + dice() * 0.4, null];
            return (me, other) => {
                if (other.holding) sees = null;
                else sees ??= dice() < 0.55;
                const chance = sees && !other.holding;
                if (!me.holding) return (chance && me.breath > 0.35) || me.breath > 0.9;
                if (me.breath > nerve || (chance && me.breath > 0.1)) return true;
                nerve = 0.05 + dice() * 0.4;
                return false;
            };
        }
    },
    reader: {
        lag: 0.27,
        make(dice) { // sees all of them
            const nerve = 0.25 + dice() * 0.15;
            return (me, other) => {
                if (me.holding) return me.breath > nerve || (!other.holding && me.breath > 0.08);
                return (!other.holding && me.breath > 0.35) || me.breath > 0.97;
            };
        }
    }
};

/** Best of three; the one on the left has `perk`. */
function duel({ lag, make }, perk, dice) {
    const [wins, kilos, lost, tricks] = [[0, 0], [], [], {}];
    let left = perk;
    while (Math.max(...wins) < 2) {
        const bout = new Bout([{ trick: left, steel: perk === 'liver' }, {}]);
        const heads = [make(dice), make(dice)];
        const late = [0, 1].map(() => Math.round((lag + dice() * 0.06) / DT));
        const seen = [[], []];
        while (bout.winner === null) {
            bout.pullers.forEach(({ holding }, i) => seen[i].push({ holding }));
            const frame = seen[0].length - 1;
            bout.update(DT, bout.pullers.map((me, i) => frame >= late[i] && heads[i](me, seen[1 - i][frame - late[i]], bout.time)));
            for (const { trick } of bout.takeTricks()) { tricks[trick] = 1; left = null; }
        }
        wins[bout.winner]++;
        kilos.push(bout.kilos[0]);
        if (bout.winner) lost.push(fightOf(bout, 0));
    }
    const won = wins[0] === 2;
    const score = scoreOf({ won, own: wins[0], others: wins[1], kilos: Math.max(...kilos), lost });
    return { won, tricks, score: ScoringScreen.evaluate({ calculated_score: score, mistakes: 0, player_bac: 0.3, perk, tricks }).finalScore };
}

function average(head, perk) {
    const dice = seeded(4711);
    let [wins, points] = [0, 0];
    for (let i = 0; i < RUNS; i++) {
        const { won, score } = duel(head, perk, dice);
        wins += won ? 1 : 0;
        points += score;
    }
    return { wins: (wins / RUNS) * 100, points: points / RUNS };
}

// per cent of the duels won, and how far a trick may move the average score: [least, most]
const LIMITS = {
    holder: { wins: [34, 74], gain: [-0.6, 1] },
    first: { wins: [40, 74], gain: [-0.5, 0.9] },
    guest: { wins: [42, 66], gain: [-0.35, 0.85] },
    reader: { wins: [42, 65], gain: [-0.3, 0.8] }
};

for (const [name, { wins, gain }] of Object.entries(LIMITS)) {
    test(`${name}: every trick wins between ${wins.join(' and ')} per cent, and the judges stay calm`, SLOW, () => {
        const plain = average(HEADS[name], null);
        for (const perk of Object.keys(TRICKS)) {
            const now = average(HEADS[name], perk);
            const by = now.points - plain.points;
            const says = `${perk}: ${now.wins.toFixed(0)} %, ${by.toFixed(2)} points`;
            assert.ok(now.wins >= wins[0] && now.wins <= wins[1], says);
            assert.ok(by >= gain[0] && by <= gain[1], says);
        }
    });
}
