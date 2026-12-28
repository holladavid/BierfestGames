import DisciplineRun from '../DisciplineRun.js';
import Festzelt from '../../shared/tent/Festzelt.js';
import * as voices from '../../shared/tent/tentSounds.js';
import { playGold, playHic } from '../../shared/trickSounds.js';
import { HOOK_CUES, HOOKS } from '../../shared/athlete/closeUp.js';
import { getLook } from '../../shared/athlete/looks.js';
import { perkIdOf } from '../../shared/athlete/perks.js';
import Bout, { LIMIT, chanceOf } from './Bout.js';
import { levelAt } from './crew.js';
import { BACK } from './finale.js';
import { drawCloseUp, drawGauge, drawHud, drawScore, lungRoom } from './hud.js';
import { drawScene } from './scene.js';
import SmithsHead from './smith.js';
import * as sounds from './sounds.js';
import { BEATS } from './trickPoses.js';
import { LINES } from './tricks.js';

export const PHASE = { HOOK: 'HOOK', READY: 'READY', PULL: 'PULL', FAULT: 'FAULT', WON: 'WON' };

const TO_WIN = 2;               // rounds
const HOOK_TIME = 1.1;          // s: the fingers go into the strap
const CLOSE_UP = { from: 0.45, seconds: HOOKS.seconds + 0.45 }; // s of it that are seen from close up, before the first round
const READY_TIME = [0.8, 2.0];  // s from "Fertig" to the call: nobody can count on it
const FAULT_TIME = 1.6;
const WON_TIME = BACK.to + 0.1;  // s until the next round
const FINALE = 2.8;             // s until the card, after the last one
const STRAIN = 0.55;            // s between two creaks
const TIPS = 2;                 // jerks: until then the referee helps
const NEAR = 0.6;               // of the way to the edge: from here on everybody can hear a heart

// The march: every round starts with another part of it, and the closer somebody is to the edge, the faster it goes
const MARCH = { id: 'holzhackerbuam', starts: [1, 98, 65], faster: 0.45, follows: 3, lookAhead: 0.4, quieter: 0.75 }; // the breath of the other one has to be heard

// What a trick makes you hear, and when: [s after it has begun, play(synth, side)]; and what the tent makes of it
const plain = (play) => (synth) => play(synth); // the ones that everybody uses take a delay, and not a side
const TRICK_CUES = {
    regular: [[0, sounds.playKnock], [BEATS.toast, plain(sounds.playClink)], [BEATS.toast + 0.15, sounds.playProst]],
    turbo: [[0.12, sounds.playSchnapps], [BEATS.down, sounds.playFire]],
    charmer: [[0, plain(sounds.playSmooch)], [BEATS.lands + 0.05, sounds.playAww]],
    fart: [[0.12, plain(sounds.playFart)], [BEATS.arrives + 0.15, sounds.playStifled]],
    sleeper: [[0, sounds.playYawn], [0.18, sounds.playLock], [0.35, plain(sounds.playSnore)], [BEATS.bell, sounds.playCowbell]],
    yodel: [[0, plain(sounds.playYodel)], [0.75, plain(sounds.playHowl)]],
    lucky: [[0, sounds.playBraces], [0.12, plain(sounds.playAngel)], [BEATS.flies, sounds.playPhew]],
    liver: [[0, sounds.playCards], [0.14, plain(sounds.playClang)]]
};
const TENT = {
    regular: ['toast', 1.6], turbo: ['jolt', 0.3], charmer: ['swoon', 1.5], fart: ['nose', 2], sleeper: ['hush', BEATS.bell], yodel: ['duck', 1], lucky: ['gasp', 1.3], liver: ['chant', 0.8]
};

const clamp = (v, from = 0, to = 1) => Math.max(from, Math.min(to, v));

/**
 * What a duel is worth, 1.0 to 10.0: winning counts most, then how hard somebody has pulled, and a
 * loser who has put up a fight. `lost`: how good each lost round was, 0..1.
 */
export function scoreOf({ won, own, others, kilos, lost }) {
    const power = clamp((kilos - 60) / 50);
    const fight = lost.length ? lost.reduce((sum, round) => sum + round, 0) / lost.length : 1;
    const score = won ? 7.3 + (others ? 0 : 0.9) + power * 1.6 : 3 + own * 1.6 + power * 1.2 + fight * 2;
    return clamp(Math.round(score * 10) / 10, 1, 10);
}

/** How good a lost round was, 0..1: how long it took, and how close it came. */
export const fightOf = (bout, side) => clamp(bout.time / LIMIT) * 0.6 + bout.ahead[side] * 0.4;

/** Best of three at the table of the finger pullers. The rules of a round are in Bout.js. */
export default class FingerPullRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.time = 0;
        this.finale = FINALE;
        this.tent = new Festzelt({ player: this.player, early: this.early });
        this.tent.hum.start(this.synth);
        this.heads = this.players.map((player) => (player.house ? new SmithsHead() : null));
        this.perks = this.players.map((player) => (player.house ? null : perkIdOf(player)));
        this.tricks = [...this.perks]; // those that are still to come: everybody has theirs once
        this.played = [{}, {}];  // ...and those that were: for the judges
        this.shows = [null, null]; // the one that can be seen: { id, at }
        this.wins = [0, 0];
        this.faults = [0, 0];
        this.kilos = [0, 0];
        this.lost = [];          // how each lost round went, for whoever lost it: { side, fight }
        this.acts = [null, null]; // what each has done last: { act, at, kilos }
        this.stale = [false, false]; // still pressed from before: does not count
        this.last = null;        // the last round: { winner, why }
        this.over = false;
        this.started = false;    // before that the two of them just sit there, behind the rules card
        this.sleeper = Math.random() < 0.5 ? 0 : 1; // one of the two firemen has had a long day
        this.pretzel = null;     // { at, dir } once it has been swept off the table
        this.pace = 1;           // of the march
        this.beat = 0;
        this.cues = [];          // sounds of the close-up: [s into the phase, play]
        this.landed = [0, 0];    // jerks of each that have gone home
        this.open = [false, false]; // whether each could jerk the last time
        this.newRound();
    }

    get round() { return this.wins[0] + this.wins[1] + 1; }

    /** The first round: only then is there something new to see from close up. */
    get opening() { return this.round === 1 && !this.over; }

    /** Both fingers are in the strap. */
    get hooked() {
        if (this.rituals) return false;
        return this.phase !== PHASE.HOOK || this.age > (this.opening ? CLOSE_UP.from + HOOKS.tight : 0.55);
    }

    /** Seconds since the picture of the two fingers has opened, or null. */
    get closeUpAge() {
        if (this.phase !== PHASE.HOOK || !this.opening || !this.started) return null;
        const age = this.age - CLOSE_UP.from;
        return age >= 0 && age < CLOSE_UP.seconds ? age : null;
    }

    newRound() {
        this.bout = new Bout(this.players.map((player, i) => ({ ...player, trick: this.tricks[i], steel: this.perks[i] === 'liver' })));
        this.shows = [null, null];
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
        while (this.cues[0]?.[0] <= this.age) this.cues.shift()[1](this.synth);
        const { pull } = this.bout;
        const song = this.marching ? this.musicPlayer : null;
        const beat = Math.floor(song?.getCurrentBeat() ?? 0);
        if (beat !== this.beat) { // they clap along
            this.beat = beat;
            this.tent.pulse();
        }
        this.tent.update(dt, {
            heat: this.phase === PHASE.PULL ? 0.35 + Math.abs(pull) * 0.6 : this.phase === PHASE.WON ? 0.7 : 0.12,
            notes: song?.getNotes() ?? null
        });
    }

    get marching() { return Boolean(this.musicPlayer?.isPlaying && this.musicPlayer.currentTrackId === MARCH.id && this.phase === PHASE.PULL); }

    /** The band strikes up with the call; also when the game has been in a pocket meanwhile. */
    strikeUp() {
        const track = this.musicPlayer?.getTrack?.(MARCH.id);
        if (!track) return;
        this.pace = 1;
        this.musicPlayer.playTrack({ ...track, gain: (track.gain ?? 1) * MARCH.quieter }, 0, { loop: true, startAtBeat: MARCH.starts[(this.round - 1) % MARCH.starts.length], lookAhead: MARCH.lookAhead });
    }

    /** Faster and faster towards the edge. */
    keepPace(dt) {
        if (!this.musicPlayer) return;
        if (!this.musicPlayer.isPlaying) this.strikeUp();
        const wanted = 1 + MARCH.faster * Math.abs(this.bout.pull);
        this.pace += (wanted - this.pace) * Math.min(1, dt * MARCH.follows);
        this.musicPlayer.setPace?.(Math.round(this.pace * 50) / 50);
    }

    begin() {
        this.started = true;
        this.age = 0;
        this.say('FINGERS IN THE STRAP!', this.hookTime);
        this.cues = [[0.1, sounds.playSit], ...HOOK_CUES.map(([at, sound]) => [at + CLOSE_UP.from, sound])];
    }

    /** s until the referee has the word. */
    get hookTime() { return this.opening ? CLOSE_UP.from + CLOSE_UP.seconds : HOOK_TIME; }

    play(dt, input) {
        const pressed = this.whoPresses(dt, input);
        if (this.phase === PHASE.HOOK && this.age >= this.hookTime) this.callReady(pressed);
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
        this.strikeUp();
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
        this.keepPace(dt);
        const full = levelAt(bout.time);
        bout.update(dt, pressed).forEach((what, i) => { if (what) this.react(i, what); });
        this.callChances();
        bout.takeTricks().forEach(({ side, trick }) => this.showTrick(side, trick));
        this.kilos = this.kilos.map((best, i) => Math.max(best, bout.kilos[i]));

        if (levelAt(bout.time) < full) { // the innkeeper drinks, and that is the clock
            sounds.playGulp(synth);
            if (bout.time > LIMIT * 0.7) this.say(levelAt(bout.time) > 0 ? 'ONE GULP LEFT!' : 'MUG EMPTY!', 1);
        }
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

    /** Whoever breathes gives the other one a chance: that is to be heard, and until somebody has understood it, to be read as well. */
    callChances() {
        const { pullers, time } = this.bout;
        pullers.forEach((me, i) => {
            const chance = this.perks[1 - i] !== 'liver' && Boolean(chanceOf(me, pullers[1 - i]));
            if (chance && !this.open[i] && time > 0.5 && !this.heads[i]) {
                playGold(this.synth, sounds.panOf(i));
                if (this.landed[i] < TIPS && !this.shows.some(Boolean)) this.say(`${getLook(this.players[1 - i].look).body === 'dirndl' ? 'SHE' : 'HE'} PUFFS! ${me.holding ? 'LET GO, PULL!' : 'PULL NOW!'}`, 0.9);
            }
            this.open[i] = chance;
        });
    }

    /** Somebody's big moment. What it does has already happened in the Bout. */
    showTrick(side, id) {
        this.tricks[side] = null;
        this.played[side][id] = 1;
        this.shows[side] = { id, at: this.time };
        this.say(LINES[this.players[side].look], 1.5);
        this.tent.react(...TENT[id]);
        this.cues.push(...TRICK_CUES[id].map(([after, play]) => [this.age + after, (synth) => play(synth, side)]));
        this.cues.sort(([a], [b]) => a - b);
        if (id === 'fart') this.shakeTimer = 0.25;
        if (id === 'lucky') this.shakeTimer = 0.2;
    }

    react(i, what) {
        this.acts[i] = { ...what, at: this.time };
        const quiet = this.perks[i] === 'liver'; // nothing to be heard, either
        if (what.act === 'breathe') { if (!quiet) sounds.playPuff(this.synth, i); }
        else if (what.act === 'pull') sounds.playThud(this.synth);
        else if (what.act === 'gasp') { if (!quiet) sounds.playDry(this.synth, i); }
        else if (what.act === 'hiccup') playHic(this.synth, sounds.panOf(i));
        else if (what.act === 'wake') sounds.playWake(this.synth, i);
        else if (what.act === 'jerk') {
            const power = clamp((what.kilos - 50) / 50);
            sounds.playJerk(this.synth, i, power);
            if (!what.home) return;
            this.landed[i]++;
            this.shakeTimer = 0.1 + power * 0.14;
            this.tent.pulse();
            if (power > 0.7) this.tent.react('jolt', 0.3);
        }
    }

    win(winner, why) {
        const { bout, synth } = this;
        this.wins[winner]++;
        this.last = { winner, why };
        this.lost.push({ side: 1 - winner, fight: why === 'fault' ? 0 : fightOf(bout, 1 - winner) });
        this.over = this.wins[winner] >= TO_WIN;
        this.enter(PHASE.WON);
        this.shakeTimer = why === 'edge' ? 0.3 : 0;
        const { name } = this.players[winner];
        this.say(`${why === 'fault' ? 'FAULT! ' : why === 'time' ? 'TIME! ' : ''}${name} TAKES IT!`, WON_TIME - 0.3);
        this.musicPlayer?.stop();
        this.shows = [null, null];
        this.cues = [];
        if (why === 'edge') {
            this.pretzel ??= { at: this.time + 0.25, dir: winner ? 1 : -1 };
            this.cues = [[0, sounds.playSnap], [0.2, sounds.playSlide], [0.45, sounds.playCatch], ...(this.pretzel.at > this.time ? [[1.2, sounds.playBark]] : [])];
            if (!this.over) this.cues.push([BACK.from, sounds.playBack]);
        } else sounds.playTime(synth);
        this.tent.react(this.over ? 'party' : 'toast', this.over ? 4 : 1.8);
        voices.playOvation(synth, this.over ? 0.9 : 0.4, 0.25);
        if (this.over) this.particles.confetti(40);
    }

    outcome() {
        const winner = this.last.winner;
        return this.players.map((_, i) => {
            const [own, others] = [this.wins[i], this.wins[1 - i]];
            const won = i === winner;
            const lost = this.lost.filter(({ side }) => side === i).map(({ fight }) => fight);
            return {
                won,
                tricks: this.played[i],
                value: this.kilos[i],
                score: scoreOf({ won, own, others, kilos: this.kilos[i], lost }),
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
            this.tent.absent = drawScene(ctx, this) ? ['dog'] : [];
            this.tent.drawFront(ctx, this.started ? lungRoom() : null);
        });
        this.particles.draw(ctx);
        if (!this.started) return;
        drawGauge(ctx, this);
        const falling = this.phase === PHASE.WON && (this.over || this.age < BACK.from);
        if (!falling) drawHud(ctx, this); // nothing to press, and somebody needs the room
        if (this.closeUpAge === null) drawScore(ctx, this.wins, this.round, this.over);
        else drawCloseUp(ctx, this.players, this.closeUpAge, CLOSE_UP.seconds);
    }

    onPause() {
        super.onPause();
        this.tent.hum.setHeat(0);
        this.stale = [true, true];
        if (this.phase === PHASE.PULL) this.musicPlayer?.stop(); // the next frame of play brings it back
    }

    destroy() {
        this.tent.hum.stop();
        if (this.musicPlayer?.currentTrackId === MARCH.id) this.musicPlayer.stop();
    }
}
