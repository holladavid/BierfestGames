import { drawMiniFlag } from '../shared/Flags.js';
import { board } from '../shared/Hud.js';
import { getLook } from '../shared/athlete/looks.js';
import { PERKS } from '../shared/athlete/perks.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import {
    direct, glanceOf, HOLD, LETTER, levelOf, PACES, reactionCues, thinkingCues, VARIANTS
} from '../shared/judges/director.js';
import { drawEffects, drawTrick } from '../shared/judges/effects.js';
import { CARD } from '../shared/judges/limbs.js';
import { lineFor } from '../shared/judges/lines.js';
import * as jury from '../shared/judges/sounds.js';
import { judgeSprite } from '../shared/judges/sprites.js';
import * as stage from '../shared/judges/stage.js';
import { formatValue } from '../shared/metrics.js';
import Festzelt from '../shared/tent/Festzelt.js';
import * as voices from '../shared/tent/tentSounds.js';
import { drawCall, drawSlates, drawTentSign, drawTug, HEAVE } from '../shared/tug/scene.js';
import { playHeave, playShove, playTumble } from '../shared/tug/sounds.js';
import TugOfWar from '../shared/tug/TugOfWar.js';
import { drawText } from '../render/PixelFont.js';
import Particles from '../shared/Particles.js';
import { playClink, playFart, playSmooch, playYodel } from '../shared/trickSounds.js';

// What the judges' desk shows and plays when a trick reaches one of them (perks.js, `judge`)
const TRICK_SOUNDS = { regular: playClink, charmer: playSmooch, fart: playFart, yodel: playYodel };

// The judges' pictures are 72 x 72 and sit behind the desk, whose top edge is at y 107
const PICTURE_TOP = 43;
const PICTURE_HALF = 36;

const SKIP_LOCK = 0.4;    // after a tap has turned all cards at once
const STAGGER = 0.4;      // then the judges react one after the other
const CLOCK = 0.5;        // the ticking between the cards
const CALL = 2.8;         // the first tug of war of an evening is explained first
const CALM = 0.9;         // after a tug of war the total stays at least so long
const ROPE_ROOM = [44, 290]; // whoever has a seat there in the first row is at the rope
const HANDS_OFF = { after: 0.4, until: 2.2 }; // whoever is still hammering does not mean "next", for a while

/** What the tent makes of a card, and of the total. */
const TENT = { wild: ['toast', 1.0], happy: ['polite', 0.8], fair: ['polite', 0.4], poor: ['groan', 0.8], awful: ['groan', 1.1] };

/**
 * The jury of three (Clara, Dieter, Svetlana) in front of the tent: they think it over, hold
 * up their cards one after the other and react to what they gave; then the total goes up the
 * high striker. Meanwhile everybody else pulls a rope over it (shared/tug/), which moves the total
 * by up to three tenths. Scores are worked out here; what the judges do when is in
 * shared/judges/director.js, how their stand looks in shared/judges/stage.js.
 */
export default class ScoringScreen {
    constructor(renderer, synth, input = null) {
        this.renderer = renderer;
        this.synth = synth;
        this.input = input;

        this.result = null;
        this.discipline = null;
        this.isLastPlayer = false;
        this.judges = [];
        this.juryScore = 0;      // what the three of them make of it
        this.finalScore = 0;     // ...and with what the tent adds
        this.tent = null;
        this.tug = null;         // null: nobody else is there

        this.timer = 0;
        this.revealedCount = 0;
        this.finalRevealed = false;
        this.finalSince = null;  // when the hammer came down on the high striker
        this.landed = false;     // ...and the puck has reached the score
        this.actionLock = 0;
        this.finished = false;
    }

    static tenths(v) { return Math.round(v * 10) / 10 || 0; }

    static round1(v) {
        return Math.round(Math.max(0, Math.min(10, v)) * 10) / 10;
    }

    static evaluate(result) {
        const base = Number(result?.calculated_score ?? 5.0);
        const mistakes = Number(result?.mistakes ?? 0);
        const bac = Number(result?.player_bac ?? 0);

        const cards = {
            clara: ScoringScreen.round1(base + (mistakes === 0 ? 0.5 : -mistakes * 0.9)),
            dieter: ScoringScreen.round1(base + 0.6 - mistakes * 0.25 + (bac >= 0.8 ? 0.4 : 0.0)),
            svetlana: ScoringScreen.round1(
                base >= 9.9 && mistakes === 0
                    ? 10.0
                    : base >= 9.7 && mistakes === 0
                        ? 9.6
                        : base - 0.9 - mistakes * 0.65
            )
        };

        // The player's trick may sway a judge
        const perk = PERKS[result?.perk];
        const swayed = perk?.judges ? perk.judges(cards, result) : cards;
        const [claraScore, dieterScore, svetlanaScore] = [swayed.clara, swayed.dieter, swayed.svetlana]
            .map(ScoringScreen.round1);
        const acts = perk && (!perk.onPlay || result.tricks?.[result.perk]);

        const finalScore = ScoringScreen.round1(
            claraScore * 0.35 + dieterScore * 0.35 + svetlanaScore * 0.30
        );

        const judge = (id, weight, x, score) => ({
            id, name: id.toUpperCase(), weight, x, score,
            bonus: Math.round((score - cards[id]) * 10) / 10,
            trick: acts && perk.judge === id ? result.perk : null,
            said: (acts && perk.says?.[id]) || null // instead of one of their usual lines
        });

        return {
            finalScore,
            judges: [
                judge('clara', '35%', 68, claraScore),
                judge('dieter', '35%', 160, dieterScore),
                judge('svetlana', '30%', 252, svetlanaScore)
            ]
        };
    }

    /**
     * @param {object} [mode]
     * @param {boolean} [mode.brisk] everybody knows the three by now: the short version
     * @param {boolean} [mode.crowd] there are others who want to have a say: the tug of war
     * @param {boolean} [mode.first] ...and they have to be told how that works
     */
    show(result, isLastPlayer, discipline, { brisk = false, crowd = false, first = false } = {}) {
        this.leave();
        this.result = result;
        this.discipline = discipline;
        this.isLastPlayer = isLastPlayer;
        const evaluation = ScoringScreen.evaluate(result);
        this.judges = evaluation.judges;
        this.juryScore = this.finalScore = evaluation.finalScore;
        const pace = PACES[brisk ? 'brisk' : 'full'];
        this.lead = crowd && first ? CALL : 0;
        this.cardsAt = pace.cards.map((at) => at + this.lead);
        this.totalAt = pace.total + this.lead;
        this.tug = crowd ? new TugOfWar({ from: pace.tug[0] + this.lead, to: pace.tug[1] + this.lead }) : null;
        this.heave = 0;          // the next "HAU" or "RUCK"
        this.flash = { left: 0, right: 0 };
        this.untouched = Infinity;
        this.shoved = true;
        this.tent = new Festzelt({ player: result });
        this.tent.hum.start(this.synth);
        this.particles = new Particles();

        // each judge picks one of their ways of thinking and a line; sounds wait for their moment
        this.cues = [];
        this.judges.forEach((judge, seat) => {
            judge.since = null;
            judge.level = levelOf(judge.score);
            judge.variant = Math.floor(Math.random() * VARIANTS);
            judge.comment = judge.said ?? lineFor(judge.id, judge.level, Math.random(), discipline?.judgeLines);
            thinkingCues(judge.id, judge.variant).filter(({ at }) => at < this.cardsAt[seat])
                .forEach((cue) => this.cues.push({ ...cue, thinking: true }));
        });
        const roll = this.cardsAt[2] - 0.9;
        // the clock is for the silence: a tent that pulls a rope has a beat of its own
        for (let step = 0, at = 0.3; at < roll && !this.tug; step++, at += CLOCK) {
            if (this.cardsAt.every((card) => at < card - 0.1 || at > card + 0.5)) {
                this.cues.push({ at, sound: 'clock', arg: step, thinking: true });
            }
        }
        this.cues.push({ at: roll, sound: 'drumroll', thinking: true });
        if (this.tug) this.cues.push({ at: this.tug.from - 0.2, sound: 'referee', thinking: true });

        this.timer = 0;
        this.revealedCount = 0;
        this.finalRevealed = false;
        this.finalSince = null;
        this.landed = false;
        this.actionLock = 0.35;
        this.finished = false;
    }

    /** The screen is left: the tent falls silent. */
    leave() {
        this.tent?.hum.stop();
    }

    onPause() {
        this.tent?.hum.setHeat(0);
    }

    /** A card turns over; a trick that reaches this judge starts here. */
    reveal(judge, { quiet = false, wait = 0 } = {}) {
        judge.since = this.timer;
        const seat = this.judges.indexOf(judge);
        this.synth?.playCardFlipSFX?.();
        if (!quiet) {
            jury.verdict(this.synth, 0.05, { seat, level: judge.level });
            jury.chatter(this.synth, 0.35, { id: judge.id, text: judge.comment });
            this.crowdSays(judge.level);
        }
        TRICK_SOUNDS[judge.trick]?.(this.synth, 0.25);
        this.cues.push({ at: this.timer + HOLD, sound: 'thud' });
        reactionCues(judge.id, judge.level, judge.trick).forEach(({ at, sound }) => {
            this.cues.push({ at: this.timer + HOLD + at + wait, sound });
        });
    }

    crowdSays(level) {
        const [act, seconds] = TENT[level];
        this.tent.react(act, seconds);
        this.tent.pulse();
        if (level === 'wild') voices.playOvation(this.synth, 0.25, 0.25);
        else if (level === 'poor' || level === 'awful') voices.playGroan(this.synth);
    }

    /** The hammer comes down on the high striker. */
    strike() {
        this.finalRevealed = true;
        this.finalSince = this.timer;
        this.endTug();
        jury.climb(this.synth, 0, this.juryScore);
    }

    /** The whistle: the ribbon is where it is, and that is what the tent has to say. */
    endTug() {
        if (!this.tug) return;
        this.tug.stop();
        this.finalScore = ScoringScreen.round1(this.juryScore + this.tug.points);
        this.shoved = this.finalScore === this.juryScore;
    }

    /** Tenths that count: nobody gets more than 10 or less than 0. */
    getTentPoints() { return ScoringScreen.tenths(this.finalScore - this.juryScore); }

    pullRope(dt, taps) {
        const { tug, flash } = this;
        const running = tug.running;
        for (const side of ['left', 'right']) {
            flash[side] = taps[side] > 0 ? 0.07 : Math.max(0, flash[side] - dt);
            if (taps[side] > 0) this.untouched = 0;
        }
        const was = tug.over;
        tug.update(dt, taps);
        if (!running) {
            this.heave = Math.floor(this.timer / HEAVE) + 1;
        } else if (this.timer >= this.heave * HEAVE) {
            const side = this.heave % 2;
            const strength = tug.strength[side ? 'right' : 'left'];
            if (strength > 0.6) playHeave(this.synth, side, Math.min(1, strength / 14));
            this.heave++;
        }
        if (tug.over && !was) {
            jury.referee(this.synth, 0);
            if (tug.points !== 0) playTumble(this.synth, tug.points);
        }
    }

    /** The puck has reached the score. */
    land() {
        this.landed = true;
        const score = this.finalScore;
        jury.total(this.synth, 0.05, score);
        const level = levelOf(score);
        if (level === 'wild') {
            jury.bell(this.synth);
            this.particles.confetti(46);
        }
        if (score >= 8) {
            voices.playOvation(this.synth, level === 'wild' ? 1 : 0.6, 0.3);
            this.tent.react('party', Infinity);
        } else if (score >= 5) {
            voices.playOvation(this.synth, 0.1, 0.3);
            this.tent.react('polite', 1.6);
        } else {
            voices.playGroan(this.synth);
            this.tent.react('groan', 1.6);
        }
    }

    isFinished() { return this.finished; }
    getFinalScore() { return this.finalScore; }
    getJudgeBreakdown() { return this.judges.map(j => ({ name: j.name, score: j.score })); }

    update(dt, input) {
        this.timer += dt;
        this.untouched += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);
        if (this.tug && !this.tug.over) this.pullRope(dt, input.takeTaps());

        while (this.revealedCount < 3 && this.timer >= this.cardsAt[this.revealedCount]) {
            this.reveal(this.judges[this.revealedCount]);
            this.revealedCount++;
        }
        if (!this.finalRevealed && this.timer >= this.totalAt) this.strike();
        const flying = this.finalRevealed ? this.timer - this.finalSince : 0;
        if (!this.shoved && this.finalRevealed && flying >= stage.shoveAt(this.juryScore)) {
            this.shoved = true;
            playShove(this.synth, this.finalScore - this.juryScore);
        }
        if (this.finalRevealed && !this.landed && flying >= stage.landsAt(this.juryScore, this.finalScore)) this.land();

        // hold your breath for the last card
        if (this.revealedCount === 2 && !this.finalRevealed && !this.tent.act && this.timer > this.cardsAt[2] - 0.9) {
            this.tent.react('gasp', 0.95);
        }
        this.tent.update(dt, { heat: this.finalRevealed ? 0.35 : 0.1 });
        this.particles.update(dt);

        // what is due now; three cards that land together make one thud
        const due = new Map(this.cues.filter((cue) => cue.at <= this.timer).map((cue) => [cue.sound, cue.arg]));
        this.cues = this.cues.filter((cue) => cue.at > this.timer);
        due.forEach((arg, sound) => jury[sound](this.synth, 0, arg));

        if (!input.isJustPressed('START') && !input.isJustPressed('BUTTON_A')) return;
        const hammering = this.stillHammering();
        this.untouched = 0;
        if (hammering) return;
        if (this.actionLock <= 0) {
            if (!this.finalRevealed) {
                this.cues = this.cues.filter((cue) => !cue.thinking);
                this.judges.slice(this.revealedCount)
                    .forEach((judge, i) => this.reveal(judge, { quiet: true, wait: i * STAGGER }));
                this.revealedCount = 3;
                this.actionLock = SKIP_LOCK;
                this.strike();
            } else {
                this.synth.playConfirmSFX();
                this.finished = true;
            }
        }
    }

    /** The rope is gone and the total is up, but the fingers have not noticed yet. */
    stillHammering() {
        if (!this.tug?.pulled || !this.finalRevealed) return false;
        const shown = this.timer - this.finalSince - stage.landsAt(this.juryScore, this.finalScore);
        return shown < CALM || (shown < HANDS_OFF.until && this.untouched < HANDS_OFF.after);
    }

    rgb(triplet) {
        return this.renderer.atari9BitToRgb(triplet);
    }

    render() {
        const ctx = this.renderer.ctx;
        stage.drawBackdrop(ctx, this.tent);
        this.renderer.renderStatusHeader('JUDGES PANEL', this.discipline?.name ?? '');
        this.renderPlayerStrip(ctx);
        this.renderLamps(ctx);

        // what every judge is doing right now
        const reveals = this.judges.map((judge) => judge.since);
        const cast = this.judges.map((judge, seat) => {
            const act = direct(judge, this.timer, judge.since, judge.variant, glanceOf(seat, reveals, this.timer));
            return { judge, ...act, left: judge.x - PICTURE_HALF, sprite: judgeSprite(judge.id, act.pose) };
        });

        cast.forEach(({ left, sprite }) => ctx.drawImage(sprite.back, left, PICTURE_TOP));
        stage.drawDesk(ctx);
        cast.forEach(({ judge, onDesk }) => {
            const turn = onDesk ? Math.min(1, (this.timer - judge.since - HOLD) / 0.08) : 1;
            stage.drawCard(ctx, judge.x, onDesk ? judge.score : null, turn);
            if (onDesk && judge.bonus) stage.drawBonusTag(ctx, judge.x + 22, judge.bonus);
            stage.drawNameSign(ctx, judge.x, judge.name, judge.weight);
        });
        // hands, mugs and cards are in front of the desk
        cast.forEach(({ judge, left, sprite, fx }) => {
            ctx.drawImage(sprite.front, left, PICTURE_TOP);
            if (sprite.card) this.drawHeldNumber(ctx, left + sprite.card.x, PICTURE_TOP + sprite.card.y, judge.score);
            drawEffects(ctx, left, PICTURE_TOP, fx);
        });
        this.judges.forEach((judge) => {
            if (judge.since !== null && judge.trick) drawTrick(ctx, judge.trick, judge.x, this.timer - judge.since);
        });

        const pulling = this.tug && !this.finalRevealed;
        if (pulling) drawTug(ctx, this.tug, this.timer, [reveals[0] !== null, reveals[2] !== null]);
        this.tent.drawFront(ctx, pulling ? ROPE_ROOM : null);
        this.judges.forEach((judge) => {
            if (judge.since === null) return;
            const letters = Math.floor((this.timer - judge.since - 0.35) / LETTER);
            if (letters > 0) stage.drawBubble(ctx, judge.x, judge.comment, this.finalRevealed ? Infinity : letters);
        });
        if (pulling) {
            drawSlates(ctx, this.tug, this.flash);
            if (this.timer < this.lead) drawCall(ctx, Boolean(this.input?.isMobileMode()));
            return;
        }
        const age = this.finalSince === null ? null : this.timer - this.finalSince;
        stage.drawStriker(ctx, this.finalScore, age, this.timer, this.juryScore);
        if (this.finalRevealed && this.shoved && this.getTentPoints() !== 0) drawTentSign(ctx, this.getTentPoints());
        this.particles.draw(ctx);
        stage.drawPrompt(ctx, this.prompt(), Math.floor(this.timer * 3) % 2 === 0);
    }

    /** What the touch buttons should offer: [mode, labels]. */
    controls() {
        // no button between the two: sooner or later somebody would hit it in the heat of the moment
        if (this.tug && !this.finalRevealed) return ['many', { a: 'CHEER', start: '—', b: 'BOO' }];
        return ['start', { a: '—', start: this.finalRevealed ? 'NEXT' : 'REVEAL', b: '—', aDim: true, bDim: true }];
    }

    prompt() {
        const mobile = Boolean(this.input?.isMobileMode());
        if (!this.finalRevealed) return mobile ? 'TAP TO SHOW ALL SCORES' : 'SPACE: REVEAL ALL SCORES';
        if (this.isLastPlayer) return mobile ? 'TAP FOR THE STANDINGS' : 'SPACE: VIEW STANDINGS';
        return mobile ? 'TAP: NEXT CHALLENGER' : 'SPACE: NEXT CHALLENGER';
    }

    /** The lamps search while they think, then stay on whoever holds up a card. */
    renderLamps(ctx) {
        if (this.finalRevealed) {
            this.judges.forEach((judge) => stage.drawLamp(ctx, judge.x, 0.8));
            return;
        }
        const latest = this.judges[this.revealedCount - 1];
        if (latest && this.timer - latest.since < HOLD) {
            stage.drawLamp(ctx, latest.x, 1.3);
            return;
        }
        stage.drawLamp(ctx, Math.round(160 + Math.sin(this.timer * 2.1) * 92), 0.9);
        stage.drawLamp(ctx, Math.round(160 - Math.sin(this.timer * 1.6 + 0.6) * 92), 0.9);
    }

    /** The number on the card a judge is holding up; (x, y) is the card's corner. */
    drawHeldNumber(ctx, x, y, score) {
        ctx.fillStyle = score >= 8.0 ? this.rgb([0, 4, 1]) : score >= 5.0 ? this.rgb([5, 3, 0]) : this.rgb([6, 0, 1]);
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, score.toFixed(1), x + Math.ceil(CARD.w / 2), y + 11);
        ctx.textAlign = 'left';
    }

    renderPlayerStrip(ctx) {
        if (!this.result) return;
        const r = this.result;
        board(ctx, 16, 28, 288, 11);

        drawPortrait(ctx, getLook(r.look), 19, 29);
        if (r.sponsor) drawMiniFlag(ctx, r.sponsor, 32, 31);

        ctx.fillStyle = r.sponsor?.ui_accent || '#FFDB00';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, r.player_name, 48, 37);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '7px monospace';
        ctx.textAlign = 'right';
        const value = formatValue(this.discipline.metric, r.raw_value);
        drawText(ctx,
            `${value}  BASE:${r.calculated_score.toFixed(1)}  ${this.discipline.mistakes}:${r.mistakes ?? 0}`,
            301,
            36
        );
        ctx.textAlign = 'left';
    }
}
