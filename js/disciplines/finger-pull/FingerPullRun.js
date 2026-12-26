import DisciplineRun from '../DisciplineRun.js';
import Festzelt from '../../shared/tent/Festzelt.js';
import * as voices from '../../shared/tent/tentSounds.js';
import Bout, { LIMIT } from './Bout.js';
import { drawGauge, drawHud, drawScore } from './hud.js';
import { drawTable } from './scene.js';
import SmithsHead from './smith.js';
import * as sounds from './sounds.js';

export const PHASE = { HOOK: 'HOOK', READY: 'READY', PULL: 'PULL', FAULT: 'FAULT', WON: 'WON' };

const TO_WIN = 2;               // rounds
const HOOK_TIME = 1.1;          // s: the fingers go into the strap
const READY_TIME = [0.8, 2.0];  // s from "Fertig" to the call: nobody can count on it
const FAULT_TIME = 1.6;
const WON_TIME = 2.6;           // s until the next round
const FINALE = 2.8;             // s until the card, after the last one
const STRAIN = 0.55;            // s between two creaks
const NEAR = 0.6;               // of the way to the edge: from here on everybody can hear a heart

const clamp = (v, from = 0, to = 1) => Math.max(from, Math.min(to, v));

/** Best of three at the table of the finger pullers. The rules of a round are in Bout.js. */
export default class FingerPullRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.time = 0;
        this.finale = FINALE;
        this.tent = new Festzelt({ player: this.player });
        this.tent.hum.start(this.synth);
        this.heads = this.players.map((player) => (player.house ? new SmithsHead() : null));
        this.wins = [0, 0];
        this.faults = [0, 0];
        this.kilos = [0, 0];
        this.lost = [];          // how each lost round went, for whoever lost it: { side, fight }
        this.acts = [null, null]; // what each has done last: { act, at, kilos }
        this.stale = [false, false]; // still pressed from before: does not count
        this.last = null;        // the last round: { winner, why }
        this.over = false;
        this.started = false;    // before that the two of them just sit there, behind the rules card
        this.newRound();
    }

    get round() { return this.wins[0] + this.wins[1] + 1; }

    newRound() {
        this.bout = new Bout(this.players);
        this.heads.forEach((head) => head?.nextRound());
        this.enter(PHASE.HOOK);
        this.strain = 0;
        this.heart = 0;
    }

    enter(phase) {
        this.phase = phase;
        this.age = 0;
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        this.age += dt;
        const { pull } = this.bout;
        this.tent.update(dt, { heat: this.phase === PHASE.PULL ? 0.35 + Math.abs(pull) * 0.6 : this.phase === PHASE.WON ? 0.7 : 0.12 });
    }

    begin() {
        this.started = true;
        this.age = 0;
        this.say('FINGERS IN THE STRAP!', HOOK_TIME);
        sounds.playHook(this.synth);
    }

    play(dt, input) {
        const pressed = this.whoPresses(dt, input);
        if (this.phase === PHASE.HOOK && this.age >= HOOK_TIME) this.callReady(pressed);
        else if (this.phase === PHASE.READY) this.wait(pressed);
        else if (this.phase === PHASE.FAULT && this.age >= FAULT_TIME) this.callReady(pressed);
        else if (this.phase === PHASE.PULL) this.pull(dt, pressed);
        else if (this.phase === PHASE.WON && this.age >= WON_TIME) {
            this.newRound();
            this.say(this.wins[0] === this.wins[1] ? 'THE LAST ONE DECIDES!' : `ROUND ${this.round}`, HOOK_TIME);
            sounds.playHook(this.synth);
        }
        return this.over;
    }

    /** What the two of them hold down now; a button that has been down since before the call does not count. */
    whoPresses(dt, input) {
        return ['BUTTON_A', 'BUTTON_B'].map((button, i) => {
            if (this.heads[i]) {
                return this.phase === PHASE.PULL && this.heads[i].decide(dt, this.bout.pullers[i], this.bout.pullers[1 - i]);
            }
            const down = input.isPressed(button);
            if (!down) this.stale[i] = false;
            return down && !this.stale[i];
        });
    }

    callReady(pressed) {
        this.stale = pressed.map((down, i) => down || this.stale[i]);
        this.enter(PHASE.READY);
        const [from, to] = READY_TIME;
        this.callAt = from + Math.random() * (to - from);
        this.say('FERTIG...', Infinity);
        this.tent.react('breath', this.callAt);
        sounds.playCall(this.synth, 0);
    }

    /** Hands still, until the call. */
    wait(pressed) {
        if (pressed.some(Boolean)) {
            this.falseStart(pressed);
            return;
        }
        if (this.age < this.callAt) return;
        this.enter(PHASE.PULL);
        this.say("ZIAGT'S!", 0.9);
        this.tent.react('chant', 1);
        sounds.playCall(this.synth, 1);
    }

    /** The first one is a warning, every further one costs the round. Both at once: only the warning. */
    falseStart(pressed) {
        sounds.playFault(this.synth);
        const both = pressed.every(Boolean);
        const warned = pressed.map((down, i) => down && this.faults[i] > 0);
        pressed.forEach((down, i) => { if (down) this.faults[i]++; });
        const culprit = pressed.indexOf(true);
        this.stale = pressed;
        if (!both && warned[culprit]) {
            this.win(1 - culprit, 'fault');
            return;
        }
        this.enter(PHASE.FAULT);
        this.faulty = pressed;
        this.say(both ? 'TOO SOON, BOTH OF YOU!' : `TOO SOON, ${this.players[culprit].name}!`, FAULT_TIME);
        this.tent.react('groan', 1);
        voices.playGroan(this.synth);
    }

    pull(dt, pressed) {
        const { bout, synth } = this;
        bout.update(dt, pressed).forEach((what, i) => { if (what) this.react(i, what); });
        this.kilos = this.kilos.map((best, i) => Math.max(best, bout.kilos[i]));

        const close = Math.abs(bout.pull);
        this.strain -= dt;
        if (this.strain <= 0 && bout.pullers.some(({ holding }) => holding)) {
            this.strain = STRAIN - close * 0.25;
            sounds.playStrain(synth, close);
        }
        this.heart -= dt;
        if (close > NEAR && this.heart <= 0) {
            this.heart = 0.62 - (close - NEAR) * 0.6;
            sounds.playHeart(synth);
        }
        if (bout.winner !== null) this.win(bout.winner, bout.timedOut ? 'time' : 'edge');
    }

    react(i, what) {
        this.acts[i] = { ...what, at: this.time };
        if (what.act === 'breathe') sounds.playPuff(this.synth, i);
        else if (what.act === 'pull') sounds.playThud(this.synth);
        else if (what.act === 'gasp') sounds.playDry(this.synth, i);
        else {
            const power = clamp((what.kilos - 50) / 50);
            sounds.playJerk(this.synth, i, power);
            if (!what.home) return;
            this.shakeTimer = 0.1 + power * 0.14;
            this.tent.pulse();
            if (power > 0.7) this.tent.react('jolt', 0.3);
        }
    }

    win(winner, why) {
        const { bout, synth } = this;
        this.wins[winner]++;
        this.last = { winner, why };
        this.lost.push({ side: 1 - winner, fight: why === 'fault' ? 0 : clamp(bout.time / LIMIT) * 0.6 + bout.ahead[1 - winner] * 0.4 });
        this.over = this.wins[winner] >= TO_WIN;
        this.enter(PHASE.WON);
        this.shakeTimer = why === 'edge' ? 0.3 : 0;
        const { name } = this.players[winner];
        this.say(`${why === 'fault' ? 'FAULT! ' : why === 'time' ? 'TIME! ' : ''}${name} TAKES IT!`, WON_TIME - 0.3);
        if (why === 'edge') sounds.playSlide(synth);
        this.tent.react(this.over ? 'party' : 'toast', this.over ? 4 : 1.8);
        voices.playOvation(synth, this.over ? 0.9 : 0.4, 0.25);
        if (this.over) this.particles.confetti(40);
    }

    outcome() {
        const winner = this.last.winner;
        return this.players.map((_, i) => {
            const [own, others] = [this.wins[i], this.wins[1 - i]];
            const power = clamp((this.kilos[i] - 60) / 50);
            const lost = this.lost.filter(({ side }) => side === i);
            const fight = lost.length ? lost.reduce((sum, round) => sum + round.fight, 0) / lost.length : 1;
            const won = i === winner;
            const score = won ? 7.3 + (others ? 0 : 0.9) + power * 1.6 : 3 + own * 1.6 + power * 1.2 + fight * 2;
            return {
                won,
                value: this.kilos[i],
                score: clamp(Math.round(score * 10) / 10, 1, 10),
                mistakes: this.faults[i],
                rating: won ? (others ? 'BY A FINGERNAIL!' : 'NO MERCY!') : own ? 'WHAT A FIGHT!' : 'BACK TO THE FARM.',
                details: `ROUNDS ${own}:${others}`
            };
        });
    }

    get alarmed() {
        return this.phase === PHASE.FAULT || (this.phase === PHASE.WON && this.last.why === 'fault');
    }

    controls() {
        const waits = this.phase !== PHASE.PULL;
        const label = waits ? 'WAIT' : 'PULL';
        return { mode: 'two', labels: { a: label, start: '—', b: label, aDim: waits, bDim: waits } };
    }

    render(ctx) {
        this.withShake(ctx, () => {
            this.tent.drawBack(ctx);
            drawTable(ctx, this);
            this.tent.drawFront(ctx);
        });
        this.particles.draw(ctx);
        if (!this.started) return;
        drawScore(ctx, this.wins, this.round, this.over);
        drawGauge(ctx, this);
        if (!this.over) drawHud(ctx, this);
    }

    onPause() {
        super.onPause();
        this.tent.hum.setHeat(0);
        this.stale = [true, true];
    }

    destroy() {
        this.tent.hum.stop();
    }
}
