/**
 * After a go in training: the slate with the last tries, grandpa's opinion, given in his sleep, and
 * the jury. The jury is the cow, because nobody else is up yet.
 */
import { rgb } from '../../render/palette.js';
import { drawText, textWidth } from '../../render/PixelFont.js';
import { box, chalkDust, chalkLine } from '../../render/woodwork.js';
import { drawFooterButtons, hitFooterButton } from '../FooterButtons.js';
import { board } from '../Hud.js';
import { compareRaw, formatValue } from '../metrics.js';
import { bubble } from '../tent/pixelMaps.js';
import { COACH_HEAD, drawCoach, snoreAt } from '../tent/grandpa.js';
import { BEHIND, drawCowBehind, drawCowFront, drawCowpat, FRONT } from '../tent/cow.js';
import { playChalk } from '../inn/sounds.js';
import { playCowbells, playMoo, playSnoreIn, playSnoreWhistle, playSplat } from './sounds.js';

const SLATE = { x: 12, y: 32, w: 196, h: 83 };
const COACH = { x: 122, floor: 176 };
const COW = { x: 240, feet: 174 };
const THINKS = 1.1;     // s: she chews before she says anything
const BARS = { x: 8, bottom: 79, high: 24, wide: 9, step: 13 };

/** From which score on she does what. */
export const VERDICTS = [
    { from: 9, kind: 'proud', says: 'MUUUUUH!!', moo: 1 },
    { from: 7, kind: 'pleased', says: 'MUUUH!', moo: 0.6 },
    { from: 4.5, kind: 'polite', says: 'MUH.', moo: 0.15 },
    { from: 2.6, kind: 'turns', says: null, moo: 0 },
    { from: -Infinity, kind: 'drops', says: null, moo: 0 }
];
export const verdictOn = (score) => VERDICTS.find(({ from }) => score >= from);

/** For an event that has no coach.js yet. */
const STRANGE = {
    icon: [], boast: ['IN 58 THERE WAS', 'NO SUCH THING.'],
    mistakes: [['LESS HASTE.', 'IT IS STILL EARLY.']], low: [['ONCE MORE.', 'I WAS NOT LOOKING.']], high: [['NOT BAD.', 'DO NOT TELL ANYBODY.']]
};
export const coachOf = (discipline) => discipline.coach ?? STRANGE;
/** Pixels a line may have: in the dream on the card, and in the one at the beginning. */
export const DREAMS = { tip: 104, boast: 92 };

/** What grandpa makes of it; `n` counts the tries, so that he does not say the same thing twice. */
export function tipFor(coach, { score, mistakes }, n = 0) {
    const pool = mistakes > 0 && (score < 9 || n % 2) ? coach.mistakes : score >= 7 ? coach.high : coach.low;
    return pool[n % pool.length];
}

export const PRACTICE_BUTTONS = [
    { id: 'again', x: 102, w: 116, key: 'SPACE: ', label: 'AGAIN!', primary: true },
    { id: 'enough', x: 228, w: 84, key: 'B: ', label: 'ENOUGH' }
];
export const hitPractice = (vx, vy) => hitFooterButton(PRACTICE_BUTTONS, vx, vy);

/** What he dreams, in a cloud `w` pixels wide and a little more; two bubbles lead from its corner to (tx, ty). */
export function drawDream(ctx, lines, x, y, w, [tx, ty], age = 9) {
    const h = 9 + lines.length * 8;
    const puff = (cx, cy, r, colour) => {
        for (let dy = -r; dy <= r; dy++) {
            const half = Math.floor(Math.sqrt(r * r - dy * dy + 0.6));
            box(ctx, colour, cx - half, cy + dy, half * 2 + 1, 1);
        }
    };
    const from = [tx > x + w ? x + w + 3 : tx, ty > y + h ? y + h + 4 : y - 9];
    const edge = [];
    for (let i = 0; i <= Math.round(w / 13); i++) for (const side of [0, 1]) edge.push([x + Math.round((i * w) / Math.round(w / 13)), side ? y + h - 1 : y + 1, 5 + (i + side) % 2]);
    for (const side of [0, 1]) edge.push([side ? x + w : x, y + (h >> 1), 6]);
    for (const [grow, colour] of [[1, '#000000'], [0, '#FFFFFF']]) {
        edge.forEach(([cx, cy, r]) => puff(cx, cy, r + grow, colour));
        box(ctx, colour, x - grow, y - 2 - grow, w + grow * 2, h + 4 + grow * 2);
        for (const [p, r] of [[0.3, 3], [0.7, 2]]) puff(Math.round(from[0] + (tx - from[0]) * p), Math.round(from[1] + (ty - from[1]) * p), r + grow, colour);
    }
    ctx.save();
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb([1, 1, 4]);
    let left = Math.floor(age * 26); // he is slow
    lines.forEach((line, i) => {
        const part = line.slice(0, Math.max(0, left));
        left -= line.length;
        ctx.textAlign = 'left';
        if (part) drawText(ctx, part, x + Math.round((w - textWidth(line, ctx.font)) / 2), y + 11 + i * 8);
    });
    ctx.restore();
}

/** Every breath once: calls play(in) and play(out) when it is time. */
export function snoreAlong(time, dt, synth) {
    const [now, before] = [snoreAt(time), snoreAt(Math.max(0, time - dt))];
    if (now.out && !before.out) playSnoreWhistle(synth);
    else if (!now.out && before.out) playSnoreIn(synth);
}

export default class PracticeCard {
    /**
     * @param {object} go what has just happened
     * @param {object} go.note what core/Training.js has written down
     * @param {number|null} go.record the world record, which nobody can break in the morning
     */
    constructor({ discipline, players, results, outcomes, note, record, synth }) {
        Object.assign(this, { discipline, players, results, outcomes, note, record, synth });
        this.age = 0;
        this.opened = false;
        const [{ calculated_score: score, mistakes, raw_value: value }] = results;
        this.score = score;
        this.verdict = verdictOn(score);
        this.tip = tipFor(coachOf(discipline), { score, mistakes }, note.number);
        this.unseen = record !== null && compareRaw(discipline.metric, note.tries.at(-1).value, record) < 0 && Number.isFinite(value);
    }

    open() {
        this.opened = true;
        playChalk(this.synth, 0.1, 0.4);
    }

    close() { this.opened = false; }

    update(dt) {
        if (!this.opened) return;
        const before = this.age;
        this.age += dt;
        snoreAlong(this.age, dt, this.synth);
        const now = (at) => before < at && this.age >= at;
        const { kind, moo } = this.verdict;
        if (now(THINKS)) {
            if (moo) playMoo(this.synth, moo);
            if (kind === 'proud') playCowbells(this.synth, 0.4);
        }
        if (kind === 'drops' && now(THINKS + 0.92)) playSplat(this.synth);
    }

    draw(ctx, { mobile, blink }) {
        this.drawSlate(ctx, blink);
        this.drawJury(ctx);
        drawCoach(ctx, COACH.x, COACH.floor, this.age);
        drawDream(ctx, this.tip, 13, 142, DREAMS.tip, [COACH.x + COACH_HEAD.x - 4, COACH.floor + COACH_HEAD.y + 2], this.age - 0.5);
        drawFooterButtons(ctx, PRACTICE_BUTTONS, { mobile, blink });
    }

    drawSlate(ctx, blink) {
        const { x, y, w, h } = SLATE;
        const { players, results, outcomes, note, discipline } = this;
        const { metric } = discipline;
        const accent = players[0].sponsor?.ui_accent || '#FFDB00';
        board(ctx, x, y, w, h);
        chalkDust(ctx, x, y, w, h);
        const write = (text, dx, dy, colour, font = '7px monospace', align = 'left', wide = w - 12) => {
            ctx.font = font;
            ctx.textAlign = align;
            ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
            drawText(ctx, text, x + dx, y + dy, wide);
        };
        ctx.save();
        write(`${players[0].name}: TRY ${note.number}`, 6, 11, accent, 'bold 9px monospace', 'left', 110);
        const won = outcomes[0].won;
        if (won !== undefined) write(won ? 'HAS WON!' : 'LIES THERE.', w - 6, 10, won ? '#00FF00' : [7, 3, 2], 'bold 8px monospace', 'right', 76);
        write(formatValue(metric, results[0].raw_value, { gap: true }), 6, 28, '#FFFFFF', 'bold 12px monospace', 'left', 110);
        write(`SCORE ${this.score.toFixed(1)}`, w - 6, 27, [7, 6, 1], 'bold 10px monospace', 'right', 80);
        const line = this.unseen ? 'A WORLD RECORD! BUT NOBODY SAW IT.'
            : results.length > 1 ? `${players[1].name}: ${formatValue(metric, results[1].raw_value, { gap: true })}   SCORE ${results[1].calculated_score.toFixed(1)}`
                : `${outcomes[0].rating}  |  ${outcomes[0].details}`;
        write(line, 6, 39, this.unseen ? [7, 6, 1] : '#CCCCCC');
        chalkLine(ctx, x + 6, y + 44, w - 12, [4, 4, 4]);
        this.drawTries(ctx, blink);

        const right = w - 6;
        const { best, before, improved } = note;
        write(improved ? 'BETTER THAN' : 'YOUR BEST', right, 54, [5, 5, 5], '7px monospace', 'right', 50);
        write(improved ? 'EVER!' : formatValue(metric, best.value, { gap: true }), right, 64, improved && blink ? '#FFFFFF' : [7, 6, 1], 'bold 8px monospace', 'right', 50);
        const last = improved ? `WAS ${formatValue(metric, before.value)}` : this.record !== null ? `WR ${formatValue(metric, this.record)}` : '';
        if (last) write(last, right, 75, [5, 5, 5], '7px monospace', 'right', 50);
        ctx.restore();
    }

    /** A bar of chalk for each of the last tries, as high as its score; the new one grows. */
    drawTries(ctx, blink) {
        const { tries } = this.note;
        const best = Math.max(...tries.map(({ score }) => score));
        const [left, bottom] = [SLATE.x + BARS.x, SLATE.y + BARS.bottom];
        tries.forEach(({ score }, i) => {
            const last = i === tries.length - 1;
            const high = Math.max(2, Math.round((score / 10) * BARS.high * (last ? Math.min(1, this.age * 3) : 1)));
            const x = left + i * BARS.step;
            for (let dy = 0; dy < high; dy++) box(ctx, last ? '#FFFFFF' : dy % 2 ? [3, 3, 3] : [4, 4, 4], x + (dy % 3 === 1 ? 1 : 0), bottom - 1 - dy, BARS.wide - (dy % 4 === 2 ? 1 : 0), 1);
            if (score === best && (!last || this.age > 0.4)) { // a star over the best of today
                const top = bottom - high - 7;
                for (const [dx, dy, wide] of [[4, 0, 1], [3, 1, 3], [1, 2, 7], [2, 3, 5], [2, 4, 2], [5, 4, 2]]) box(ctx, last && blink ? '#FFFFFF' : [7, 6, 1], x + dx, top + dy, wide, 1);
            }
        });
        chalkLine(ctx, left - 2, bottom, BARS.step * 10, [5, 5, 5]);
    }

    drawJury(ctx) {
        const { x, feet } = COW;
        const { kind, says } = this.verdict;
        const age = this.age - THINKS;
        const turned = ['turns', 'drops'].includes(kind) && age > 0.35;
        box(ctx, [2, 1, 0], x + 2, feet - 1, FRONT.w - 4, 2); // her shadow
        if (turned) {
            const step = age < 0.5 ? 3 : 0;
            drawCowBehind(ctx, x + ((FRONT.w - BEHIND.w) >> 1) - step, feet - BEHIND.h, this.age);
            if (kind === 'drops') drawCowpat(ctx, x + 27, feet, age - 0.8);
        } else {
            const speaks = says && age > 0 && age < 0.5 + this.verdict.moo;
            drawCowFront(ctx, x, feet, this.age, {
                mood: speaks ? 'moos' : kind === 'proud' && age > 0 ? 'proud' : 'chews',
                flowers: kind === 'proud' && age > 0,
                swing: kind === 'proud' && age > 0.4 && age < 1.6 ? Math.round(Math.sin(age * 18)) : 0
            });
            if (says && age > 0 && age < 2.6) bubble(ctx, says, x + 6 - (says.length > 6 ? 8 : 0), feet - FRONT.h - 15, x + 26);
        }
        // the sign says what she is
        box(ctx, '#000000', x - 13, feet - 13, 26, 11);
        box(ctx, [6, 4, 1], x - 12, feet - 12, 24, 9);
        box(ctx, [7, 6, 3], x - 12, feet - 12, 24, 1);
        for (const dx of [-9, 6]) box(ctx, '#000000', x + dx, feet - 2, 3, 3);
        ctx.save();
        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        drawText(ctx, 'JURY', x, feet - 5);
        ctx.restore();
    }
}
