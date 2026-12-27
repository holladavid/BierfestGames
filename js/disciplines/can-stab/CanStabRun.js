import DisciplineRun from '../DisciplineRun.js';
import { TentHum, playOvation, playGroan } from '../../shared/tent/tentSounds.js';
import Head from './burgl.js';
import { BURP, FLATTENS, OWN, TOSSES } from './drinkers.js';
import { drawBoard, drawHud } from './hud.js';
import Round, { CANS } from './Round.js';
import { drawScene } from './scene.js';
import * as sounds from './sounds.js';

const TAKE = 1.1;               // s: one each from the pallet
const FLAT = 1.7;               // s after the second KLONK until the next one
const FINALE = 4.6;             // s until the card opens
const LAMP = [3.2, 3.75];       // s after the last can: it flickers, and that is that
const GLUG = 0.15;              // s between two of them
const STEP = 0.35;              // s between two steps on the gravel
const SONG = { id: 'landmann', quieter: 0.62, canvas: 750, open: 5200 }; // Hz that get through
const HUM = 0.32;                // how loud the tent is while it is open; else one only hears the band

const clamp = (v, from = 0, to = 1) => Math.max(from, Math.min(to, v));

/** What three cans in `total` seconds are worth, 1.0 to 10.0; whoever was faster than the other one gets something on top. */
export function scoreOf(total, won) {
    return clamp(Math.round((1.4 + 7.4 * Math.exp(-(total - 25) / 17) + (won ? 0.9 : 0)) * 10) / 10, 1, 10);
}

/** Three cans each at the trailer of the country youth. The rules of one are in Round.js. */
export default class CanStabRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.time = 0;
        this.finale = FINALE;
        this.started = false;       // before that it is only a nice evening
        this.over = false;
        this.winner = null;
        this.number = 0;            // of the can, from 0
        this.done = [[], []];       // s for each can so far
        this.faults = [0, 0];
        this.catches = 0;           // ...by the innkeeper: he does not always say the same
        this.stabbedAt = [0, 0];    // where the key went in, -1..1
        this.hooted = null;         // when it was, in this.time
        this.mooed = null;
        this.advised = false;       // training: the cow has come round to say what she thinks of it, and there is only one of her
        this.lamp = 1;              // what is left in the battery
        this.beat = 0;
        this.cues = [];             // [s into the phase, play]
        this.next = { glug: [0, 0], step: 0, steps: 0, cricket: 1.5 };
        this.heads = this.players.map((player) => (player.house ? new Head() : null));
        this.round = new Round(this.players, 0);
        this.hum = new TentHum();
        this.hum.start(this.synth);
        this.enter('IDLE');
    }

    enter(phase) {
        this.phase = phase;
        this.age = 0;
        this.cues = [];
    }

    /** How many are left on the pallet. */
    get pallet() { return this.started ? Math.max(0, (CANS - this.number - (this.phase === 'TAKE' && this.age < 0.45 ? 0 : 1)) * 2) : CANS * 2; }

    /** s for all cans of each of the two, the one in their hands included. */
    get totals() {
        const now = this.phase === 'CAN' ? this.round.times : [0, 0];
        return this.done.map((cans, side) => cans.reduce((sum, time) => sum + time, 0) + now[side]);
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        this.age += dt;
        while (this.cues[0]?.[0] <= this.age) this.cues.shift()[1](this.synth);
        if (this.phase !== 'CAN') this.round.patrol.goHome(dt);
        const song = this.musicPlayer;
        if (song && !this.over && !song.isPlaying) this.strikeUp();
        this.beat = song?.isPlaying && song.currentTrackId === SONG.id ? song.getCurrentBeat() : this.time * 1.8;
        this.hum.setHeat(HUM * this.round.patrol.open);
        this.next.cricket -= dt;
        if (this.next.cricket <= 0) {
            const mood = (this.time * 7.3) % 1;
            this.next.cricket = 2.2 + mood * 2.5;
            if (this.early) sounds.playChirp(this.synth, mood);
            else sounds.playCricket(this.synth, mood);
        }
    }

    /** Inside they play something for whoever comes home from the fields. Outside one hears the tuba. */
    strikeUp() {
        const track = this.musicPlayer.getTrack?.(SONG.id);
        if (track) this.musicPlayer.playTrack({ ...track, gain: (track.gain ?? 1) * SONG.quieter }, 0, { loop: true, muffled: SONG.canvas, lookAhead: 1 });
    }

    begin() {
        this.started = true;
        this.takeOne();
    }

    takeOne() {
        this.round = new Round(this.players, this.number);
        this.stabbedAt = [0, 0];
        this.enter('TAKE');
        this.cues = [[0.42, sounds.playTake]];
        const own = this.players.find(({ look }) => look === OWN); // three chords, and always a can about him
        this.say(own && !this.number ? `${own.name} HAS HIS OWN.` : ['ONE CAN EACH!', 'NUMBER TWO!', 'THE LAST ONE!'][this.number], TAKE);
    }

    play(dt, input) {
        if (this.phase === 'TAKE' && this.age >= TAKE) {
            this.enter('CAN');
            this.say('STAB THE BUBBLE!', 2);
        } else if (this.phase === 'CAN') this.drink(dt, input);
        else if (this.phase === 'FLAT' && this.age >= FLAT) {
            this.number++;
            this.takeOne();
        }
        return this.over;
    }

    drink(dt, input) {
        const { round, synth } = this;
        const bubbles = round.drinkers.map(({ bubble }) => bubble);
        const pressed = ['BUTTON_A', 'BUTTON_B'].map((button, side) => (this.heads[side] ? this.heads[side].decide(dt, round, side) : input.isPressed(button)));
        const { sides, news } = round.update(dt, pressed);
        sides.forEach((acts, side) => acts.forEach((act) => this.react(side, act, bubbles[side])));
        news.forEach((what) => this.hear(what));
        round.drinkers.forEach((drinker, side) => { // glug, glug, glug
            if (!drinker.held || drinker.up < 1) return;
            this.next.glug[side] -= dt;
            if (this.next.glug[side] > 0) return;
            this.next.glug[side] = GLUG;
            sounds.playGlug(synth, side, drinker.left, drinker.mouth);
        });
        if (round.patrol.way !== null) {
            this.next.step -= dt;
            if (this.next.step <= 0) {
                this.next.step = STEP;
                sounds.playStep(synth, round.patrol.who, round.patrol.way, this.next.steps++);
            }
        }
        if (round.over) this.allFlat();
    }

    /** What one of the two has done. */
    react(side, act, bubble) {
        const { synth, round } = this;
        const drinker = round.drinkers[side];
        const { name } = this.players[side];
        if (act === 'stab') {
            this.stabbedAt[side] = bubble;
            sounds.playStab(synth, side, drinker.hole);
            this.say(round.ready ? 'WAIT FOR THE HORN...' : drinker.hole > 0.85 ? `${name}: RIGHT IN IT!` : drinker.hole > 0.4 ? `${name}: GOOD ENOUGH.` : `${name}: IT ONLY DRIPS!`, round.ready ? Infinity : 1.2);
        } else if (act === 'early') {
            sounds.playShower(synth, side);
            this.say(`TOO SOON, ${name}!`, 1.4);
            playGroan(synth);
        } else if (act === 'gulp') sounds.playSwallow(synth, side, true);
        else if (act === 'sip') sounds.playSwallow(synth, side, false);
        else if (act === 'cough') {
            sounds.playCough(synth, side);
            this.say(`TOO MUCH, ${name}!`, 1.1);
        } else if (act === 'empty') sounds.playEmpty(synth, side);
        else if (act === 'crush') {
            sounds.playKlonk(synth, side);
            this.shakeTimer = 0.12;
            playOvation(synth, 0.1, 0.05); // on tiptoe
            this.cues.push([this.age + FLATTENS + TOSSES, (s) => sounds.playClatter(s, side)]);
            this.cues.sort(([a], [b]) => a - b);
            this.say(`${name}: ${drinker.time.toFixed(2)} s`, 1.4);
        }
    }

    /** What has happened around them. */
    hear(what) {
        const { synth, round, musicPlayer } = this;
        const { patrol } = round;
        if (what === 'moo') {
            this.mooed = this.time;
            sounds.playMoo(synth);
        } else if (what === 'hoot') {
            this.hooted = this.time;
            sounds.playHorn(synth);
            this.say("AUF GEHT'S!", 0.9);
        } else if (what === 'walks') {
            this.next.step = 0;
            this.say('SOMEBODY IS COMING...', patrol.seconds);
        } else if (what === 'opens') {
            sounds.playCanvas(synth, true);
            musicPlayer?.setMuffled?.(SONG.open);
        } else if (what === 'looks') {
            sounds.playHa(synth);
            if (patrol.back) musicPlayer?.setMuffled?.(SONG.open);
            this.whistle();
            this.say('NOBODY HAS A CAN!', patrol.seconds);
        } else if (what === 'stands') this.say({ waitress: 'ONLY THE WAITRESS!', grandpa: 'ONLY GRANDPA!', hare: 'ONLY A... WHAT?' }[patrol.who], 1.2);
        else if (what === 'turns') {
            sounds.playCanvas(synth, false);
            musicPlayer?.setMuffled?.(SONG.canvas * 1.8);
            this.say('IS HE GONE?', patrol.seconds);
        } else if (what === 'closes') {
            sounds.playCanvas(synth, false);
            musicPlayer?.setMuffled?.(SONG.canvas);
            if (patrol.who === 'host') sounds.playPhew(synth);
        } else if (what === 'caught') {
            this.catches++;
            sounds.playScolding(synth, patrol.scolds);
            const names = this.players.filter((_, side) => patrol.scolds[side]).map(({ name }) => name);
            this.say(names.length > 1 ? 'BOTH BUSTED!' : `BUSTED, ${names[0]}!`, patrol.seconds);
        }
    }

    /** Whoever has nothing in the mouth just now has never seen a can. */
    whistle() {
        const free = this.round.drinkers.findIndex(({ visible, mouth }) => !visible && mouth <= 0.05);
        if (free >= 0) this.cues.unshift([this.age + 0.15, (s) => sounds.playWhistling(s, free)]);
        this.cues.sort(([a], [b]) => a - b);
    }

    /** Both of them are through with this one. */
    allFlat() {
        const { round, synth } = this;
        round.times.forEach((time, side) => this.done[side].push(time));
        round.drinkers.forEach(({ mistakes }, side) => { this.faults[side] += mistakes; });
        const late = this.cues.map(([after, play]) => [after - this.age, play]);
        this.musicPlayer?.setMuffled?.(SONG.canvas);
        if (this.number < CANS - 1) {
            this.enter('FLAT');
            this.cues = late;
            const [a, b] = this.totals;
            const lead = Math.abs(a - b);
            this.say(lead < 0.1 ? 'NECK AND NECK!' : `${this.players[a < b ? 0 : 1].name} LEADS BY ${lead.toFixed(1)} s`, FLAT);
            playOvation(synth, 0.15, 0.1);
            return;
        }
        this.finish(late);
    }

    finish(late) {
        const { synth } = this;
        this.enter('OVER');         // from here on the last can is counted among the others
        const [a, b] = this.totals;
        const [bestA, bestB] = this.done.map((cans) => Math.min(...cans));
        this.winner = a === b ? (bestA <= bestB ? 0 : 1) : a < b ? 0 : 1;
        this.over = true;
        this.cues = [
            ...late,
            [BURP.blows, (s) => sounds.playBurp(s, 0)],
            [BURP.echoes[0], (s) => sounds.playBurp(s, 1)],
            [BURP.echoes[1], (s) => sounds.playBurp(s, 2)],
            [LAMP[0], sounds.playBattery],
            [LAMP[1] + 0.35, sounds.playMoo]
        ].sort(([x], [y]) => x - y);
        playOvation(synth, 0.45, 0.1);
        this.particles.confetti(30);
    }

    coached() {
        this.advised = true;
    }

    celebrate() {
        const [from, to] = LAMP;
        if (this.age < from) this.lamp = 1;
        else this.lamp = this.age >= to ? 0 : Math.floor((this.age - from) * 16) % 2 ? 0.4 : 0.9;
    }

    outcome() {
        const { totals, winner } = this;
        const lead = Math.abs(totals[0] - totals[1]);
        return this.players.map((_, side) => {
            const won = side === winner;
            const faults = this.faults[side];
            return {
                won,
                value: Math.min(...this.done[side]),
                score: scoreOf(totals[side], won),
                mistakes: faults,
                rating: won ? (lead < 1.5 ? 'BY ONE GULP!' : 'DRY AS A BARN!') : lead < 1.5 ? 'SO CLOSE!' : faults > 3 ? 'WET, BUT OUTSIDE.' : 'STILL THIRSTY.',
                details: `3 CANS ${totals[side].toFixed(1)}s`
            };
        });
    }

    get alarmed() {
        const { drinkers, patrol } = this.round;
        return this.phase === 'CAN' && (patrol.does === 'scolds' || drinkers.some(({ cough, does, shower }) => cough > 0 || (does === 'WAIT' && shower > 0)));
    }

    controls() {
        const word = (side) => {
            const { does } = this.round.drinkers[side];
            if (this.phase !== 'CAN') return ['WAIT', true];
            return { STAB: ['STAB', false], WAIT: ['STILL', true], DRINK: ['DRINK', false], EMPTY: ['CRUSH', false], DONE: ['DONE', true] }[does];
        };
        const [[a, aDim], [b, bDim]] = [word(0), word(1)];
        return { mode: 'two', labels: { a, start: '—', b, aDim, bDim } };
    }

    render(ctx) {
        this.withShake(ctx, () => {
            drawScene(ctx, this);
            drawBoard(ctx, this);
        });
        this.particles.draw(ctx);
        if (this.started && !this.over) drawHud(ctx, this);
    }

    onPause() {
        super.onPause();
        this.hum.setHeat(0);
        this.musicPlayer?.stop();   // animate() brings it back
        this.round.drinkers.forEach((drinker) => { drinker.was = true; drinker.held = false; });
    }

    destroy() {
        this.hum.stop();
        if (this.musicPlayer?.currentTrackId === SONG.id) this.musicPlayer.stop();
    }
}
