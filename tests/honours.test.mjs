/**
 * The second half of the prize-giving: certificates that tell the truth, a stamp for everybody, tablecloths that do not
 * give anything away but a hat, and a slate that nobody may look at.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import { textWidth } from '../js/render/PixelFont.js';
import { drawFrontFigure } from '../js/shared/athlete/front.js';
import { PORTIONS } from '../js/shared/athlete/drinks/index.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { SPOTS } from '../js/ui/ceremonyStage.js';
import { CAT, catAt } from '../js/ui/coveredSlate.js';
import { echoOf } from '../js/ui/prizegiving/call.js';
import { ALL_AT_ONCE, STAND_INS, certificatesFor } from '../js/ui/prizegiving/certificates.js';
import { drape, outlineOf } from '../js/ui/prizegiving/covers.js';
import { titleOf } from '../js/ui/prizegiving/desk.js';
import { CHEERS, FACT, HANDS, HOCH, TURN, cheerAt, cuesOf, deskPlan, handsAt, honoursOf, medalHeight, stampsOf, turnAt } from '../js/ui/prizegiving/honours.js';
import { readFileSync } from 'node:fs';

const EVENTS = Object.fromEntries(DISCIPLINES.map((discipline) => [discipline.id, discipline]));

/** An evening: `events` are ids, `players` what is known about them, `scores[event][player]`; `more(event, player)` goes into the result. */
function evening(events, players, scores, more = () => ({})) {
    const people = players.map((player, i) => ({ id: `p${i}`, name: `P${i}`, look: LOOKS[i].id, promille: 0.5, drinks: 1, ...player }));
    const history = events.map((id, e) => people.map((player, i) => ({
        player_id: player.id, player_name: player.name, look: player.look, calculated_score: scores[e][i], raw_value: 1, mistakes: 1, tricks: { any: 1 }, perk: 'turbo', tent: 0, judges: [], ...more(id, i)
    })).sort((a, b) => b.calculated_score - a.calculated_score));
    const total = (id) => history.flat().filter((result) => result.player_id === id).reduce((sum, { calculated_score: score }) => sum + score, 0);
    const results = people.map((player) => ({ player_id: player.id, player_name: player.name, look: player.look, calculated_score: total(player.id) })).sort((a, b) => b.calculated_score - a.calculated_score);
    return { book: { events: events.map((id) => EVENTS[id]), history, players: people }, results };
}
const reasonsOf = ({ book, results }) => Object.fromEntries([...certificatesFor(book, results)].map(([id, { id: reason }]) => [id, reason]));

test('everybody gets a certificate, nobody the same as somebody else, and it is the same one if the phone was off in between', () => {
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let round = 0; round < 150; round++) {
        const many = 1 + (round % 8);
        const events = DISCIPLINES.slice(0, 1 + Math.floor(random() * 7)).map(({ id }) => id);
        const tired = evening(events, Array.from({ length: many }, () => ({ promille: Math.round(random() * 25) / 10, drinks: Math.floor(random() * 4) })),
            events.map(() => Array.from({ length: many }, () => Math.round(random() * 90) / 10 + 1)),
            () => ({ mistakes: Math.floor(random() * 4), tricks: random() < 0.5 ? {} : { fart: 2 }, tent: Math.round(random() * 10) / 10 - 0.5, judges: [{ name: 'SVETLANA', score: random() * 10 }] }));
        const given = certificatesFor(tired.book, tired.results);
        assert.equal(given.size, many);
        assert.equal(new Set([...given.values()].map(({ lines }) => lines.join(' '))).size, many, 'one each');
        assert.deepEqual(certificatesFor(JSON.parse(JSON.stringify(tired.book)), tired.results), given);
        for (const { lines } of given.values()) {
            assert.ok(lines.length >= 2 && lines.length <= 3);
            for (const line of lines) assert.ok(textWidth(line, '8px monospace') <= 132 && textWidth(line, '6px monospace') <= 100, line);
        }
    }
    for (const { lines } of STAND_INS.slice(1)) for (const line of lines) assert.ok(textWidth(line, '6px monospace') <= 100, line);
    for (const line of Object.values(ALL_AT_ONCE).flat()) assert.ok(textWidth(line, '6px monospace') <= 132, line);
});

test('what it says has really happened', () => {
    const plain = [{}, {}, {}, {}];
    const even = [[9, 8, 7, 6]];
    const lift = reasonsOf(evening(['masskrug_stemmen'], plain, even, (_, i) => ({ mistakes: i === 2 ? 4 : 1 })));
    assert.equal(lift.p2, 'masskrug_stemmen', 'most of the beer was theirs');
    const shared = reasonsOf(evening(['masskrug_stemmen'], plain, even, (_, i) => ({ mistakes: i > 1 ? 4 : 1 })));
    assert.ok(!Object.values(shared).includes('masskrug_stemmen'), 'two of them have spilled the same: nobody has spilled the most');

    const drunk = reasonsOf(evening(['kronkorken'], [{}, { promille: 2.4 }, { promille: 0 }, {}], even));
    assert.deepEqual([drunk.p1, drunk.p2], ['brewery', 'sober']);
    assert.ok(!Object.values(reasonsOf(evening(['kronkorken'], [{}, { promille: 0.7 }, { promille: 0 }, {}], even))).some((id) => ['brewery', 'sober'].includes(id)), 'after 0.7 there is nothing to be proud of');

    const quiet = (perk, tricks, id = 'kronkorken') => reasonsOf(evening([id], plain, even, (_, i) => (i === 3 ? { perk, tricks } : {}))).p3;
    assert.equal(quiet('turbo', {}), 'trick');
    assert.notEqual(quiet('turbo', { turbo: 1 }), 'trick');
    assert.notEqual(quiet('liver', {}), 'trick', 'a liver works without being asked');
    assert.notEqual(quiet('turbo', {}, 'trichter_exen'), 'trick', 'there nobody has written it down');

    const two = ['kronkorken', 'fingerhakeln'];
    assert.equal(reasonsOf(evening(two, plain, [[5, 9, 7, 3], [9, 4, 7, 3]])).p1, 'best', 'won one of them, but not the tournament');
    assert.equal(reasonsOf(evening(two, plain, [[8, 9, 3, 2], [8, 2, 9, 3]])).p0, 'never', 'has won without winning anything');
    const bottles = reasonsOf(evening(two, [{ drinks: 0 }, { drinks: PORTIONS }, {}, {}], [[9, 6, 7, 3], [9, 6, 7, 3]]));
    assert.deepEqual([bottles.p0, bottles.p1], ['cork', 'bottle']);
    assert.ok(!Object.values(reasonsOf(evening(['kronkorken'], plain.map(() => ({ drinks: PORTIONS })), even))).includes('bottle'), 'with one event there was no time to drink it');
});

test('one certificate after the other, from the last place to the fourth; the three best have to wait', () => {
    for (let many = 1; many <= 8; many++) {
        const plan = deskPlan(many);
        assert.equal(plan.starts.length, Math.max(0, many - 3));
        assert.ok(plan.lasts <= 18, `${plan.lasts} s`);
        const once = deskPlan(many, { atOnce: true });
        assert.ok(once.lasts <= 4.5 && once.starts.length === Math.min(1, plan.starts.length));
        if (many < 4) continue;
        const [first] = plan.starts;
        assert.ok(turnAt(first + 1, plan).i === 0 && turnAt(plan.lasts - 0.01, plan).i === many - 4);
        for (const [i, start] of plan.starts.entries()) {
            const { left } = turnAt(start, plan);
            assert.ok(left - stampsOf(plan).at(-1) > 1.8, 'there is time to read it');
            if (!i) assert.ok(left - TURN.lantern > 2.5, 'and to see that the lantern burns');
        }
        assert.ok(stampsOf(once).length === many - 3 && stampsOf(once).at(-1) < once.lasts - 1.5, 'one stamp for each of them');
    }
    const guests = Array.from({ length: 5 }, (_, i) => ({ name: 'MAXIMILIAN', place: 3 + i }));
    for (const title of [titleOf(guests), ...guests.map((guest) => titleOf([guest]))]) assert.ok(textWidth('THE PRIZE-GIVING', '8px monospace') + textWidth(title, '8px monospace') < 220, title);
});

test('third, second, silence, first; then three cheers, then the flag: one thing after the other', () => {
    for (const short of [false, true]) {
        const plan = honoursOf({ short, wish: 7 });
        const { calls: [first, second, third], rolls, hush, hoch, wish, hoist } = plan;
        assert.ok(third < second && second < first && first < hoch && hoch < wish && wish < hoist);
        assert.equal(honoursOf({ short }).hoist, wish, 'nothing to wish for: straight to the flag');
        for (const [rank, [from, to]] of rolls.entries()) {
            assert.equal(to, plan.calls[rank], 'the drum stops when the cloth flies');
            assert.ok(from > (plan.calls[rank + 1] ?? -HANDS.gone) + HANDS.down, 'the one before has a medal');
        }
        if (!short) assert.ok(hush[0] > second + FACT + 1.5 && hush[1] === rolls[0][0]);
        const cues = cuesOf(plan, [{ at: 2, play: 'hello' }]);
        assert.deepEqual(cues.slice(-3).map(({ at, what }) => [at - wish, what]), [[0, 'wish'], [2, 'sound'], [7, 'hoist']].map(([at, what]) => [wish + at - wish, what]));
        assert.deepEqual(cues.filter(({ what }) => what === 'medal').map(({ rank }) => rank), [2, 1, 0]);
        assert.deepEqual(cues.map(({ at }) => at), cues.map(({ at }) => at).sort((a, b) => a - b));
        assert.ok(cues.findIndex(({ what }) => what === 'hoch') < cues.findIndex(({ what }) => what === 'cheer'));
    }
    const { tempo_bpm: bpm, sections } = JSON.parse(readFileSync(new URL('../data/music/hoch.json', import.meta.url), 'utf8'));
    assert.deepEqual([bpm, sections[0].startBeat], [HOCH.bpm, 0]);
    assert.ok(CHEERS.length === 3 && CHEERS.at(-1) < HOCH.beats);
    const plan = honoursOf();
    assert.equal(cheerAt(plan.hoch - 0.01, plan), null);
    assert.deepEqual([0, 4.1, 10.1].map((beat) => cheerAt(plan.hoch + (beat * 60) / HOCH.bpm, plan).i), [0, 1, 2]);
});

test('her hands bring the medal, and are gone before anybody hops for joy again', () => {
    assert.equal(handsAt(0), null);
    for (let since = HANDS.reach; since < HANDS.pat; since += 0.02) assert.ok(handsAt(since) === 1 && medalHeight(since) !== null);
    assert.equal(handsAt(HANDS.gone), null);
});

test('below a tablecloth nobody can be seen, but everybody can be guessed', () => {
    const shapes = new Set();
    for (const look of LOOKS) {
        const tops = outlineOf((ctx) => drawFrontFigure(ctx, look, 0, 0, { shadow: false, arms: 'rest' }));
        const cloth = drape(tops);
        assert.ok(tops.some((top) => top < -50), `${look.id} has an outline`);
        tops.forEach((top, i) => { if (top < 0) assert.ok(cloth[i] < top, `${look.id} looks out at ${i}`); });
        assert.ok(SPOTS[0].y + Math.min(...cloth) >= 21, `${look.id}: the tip is still to be seen`);
        shapes.add(cloth.join());
    }
    assert.equal(shapes.size, LOOKS.length, 'all of them different');
});

test('the echo has to get used to it', () => {
    assert.deepEqual([2, 1, 0].map((rank) => echoOf('ANNA', rank)[1]), ['WHO?', 'ANNA...', 'ANNA...']);
});

test('the cat goes from one side of the cloth to the other, and does not look under the innkeeper\'s note', () => {
    let before = Infinity;
    for (let time = CAT.below; time < CAT.out; time += 0.05) {
        const { x, y } = catAt(time);
        assert.ok(x <= before && x >= 50 && x <= 255, `x ${x}`);
        assert.ok(y - 15 > 105 || x - 25 > 228, `she is behind the note at ${time}`);
        before = x;
    }
    assert.ok(CAT.dives < CAT.below && CAT.below < CAT.out && CAT.out < CAT.knows);
});
