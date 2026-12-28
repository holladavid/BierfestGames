import DisciplineRun from '../DisciplineRun.js';
import { perkIdOf } from '../../shared/athlete/perks.js';
import Festzelt from '../../shared/tent/Festzelt.js';
import { playHic } from '../../shared/trickSounds.js';
import WarmUp from '../../shared/WarmUp.js';
import * as voices from '../../shared/tent/tentSounds.js';
import { ACTS, untilOf } from './acts.js';
import Finger from './Finger.js';
import { drawHud } from './hud.js';
import { afterStop, napsIn, whileSliding } from './moments.js';
import { drawScene } from './scene.js';
import * as sounds from './sounds.js';
import Table from './Table.js';
import { playSteelFlick, playWake } from './trickNoises.js';
import { LINES, TRICKS } from './tricks.js';

export const ROUNDS = 5;            // caps for everybody
export const PHASE = { COMES: 'COMES', RITUAL: 'RITUAL', AIM: 'AIM', SLIDE: 'SLIDE', TRICK: 'TRICK', COUNT: 'COUNT', OVER: 'OVER' };

const STEPS_UP = 0.5;               // s until the next one is at the table
const PUTS = 1.5;                   // s more if something has just been put on it
const COUNTS = 1.15;                // s to see where it lies
const LAUGHS = 1.7;                 // ...or that it does not
const FINALE = 2.2;                 // s until the card

/** What is said when something new comes onto the table, by its id. */
const NEWS = { puddle: 'WHO SPILLED THAT?', arm: 'A RADISH, AND GRANDPA', teeth: 'WHOSE TEETH ARE THESE?', hen: 'THE HEN GOES FIRST!' };

// The song: where it starts, where "alles ist hin" is, and the last round, up a tone
const SONG = { id: 'augustin', starts: 0, lost: 96, last: 174, quieter: 0.7, lookAhead: 0.4 };

/**
 * Up to four at one table. Everybody flicks one cap, then it is the next one's turn, five times round;
 * what lies there stays there. The rules of the table are in Table.js, those of the hand in Finger.js.
 * The tricks: moments.js says when one is worth it, acts.js what happens then.
 */
export default class BottleCapsRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.time = 0;
        this.finale = FINALE;
        this.tent = new Festzelt({ player: this.player, early: this.early });
        this.tent.hum.start(this.synth);
        this.table = new Table();
        this.perks = this.players.map(perkIdOf);
        this.tricks = [...this.perks];                  // those that are still to come: everybody has theirs once
        this.played = this.players.map(() => ({}));     // ...and those that have been seen
        this.hiccups = this.players.map(() => false);   // who has breathed in too much
        this.show = null;                               // the trick that is going on: { id, by, at, ...its plan }
        this.owes = 0;                                  // points the angel wants of the next cap
        this.fingers = this.players.map(({ promille }, i) => new Finger(promille ?? 0, Math.random, { steel: this.perks[i] === 'liver' }));
        this.turn = 0;           // flicks so far, by all of them
        this.cap = null;         // the one that slides
        this.last = null;        // how it went: { what: 'lies' | 'mug' | 'floor' | 'slip', points, x, z }
        this.puffed = 0;         // when somebody has blown last
        this.ritual = null;
        this.falling = [];       // caps on their way down
        this.splash = null;      // when one has gone into the Mass
        this.slides = 0;
        this.beat = 0;
        this.enter(PHASE.COMES);
    }

    get current() { return this.turn % this.players.length; }
    get round() { return Math.min(ROUNDS - 1, Math.floor(this.turn / this.players.length)); }
    get finger() { return this.fingers[this.current]; }
    /** What the header says while playing. */
    get headline() { return `${this.players[this.current].name.slice(0, 10)}  ${this.round + 1}/${ROUNDS}`; }

    /** The points of a player's caps, in the order they were flicked. */
    capsOf(i) { return this.table.caps.filter(({ owner }) => owner === i); }
    sumOf(i) { return this.capsOf(i).reduce((sum, { points }) => sum + points, 0); }

    enter(phase) {
        this.phase = phase;
        this.age = 0;
    }

    begin() {
        this.strikeUp(SONG.starts);
        this.nextTurn();
    }

    strikeUp(beat) {
        const track = this.musicPlayer?.getTrack?.(SONG.id);
        if (!track) return;
        this.musicPlayer.playTrack({ ...track, gain: (track.gain ?? 1) * SONG.quieter }, 0, { loop: true, startAtBeat: beat, lookAhead: SONG.lookAhead });
    }

    /** Somebody steps up; before a new round something may have been put on the table. */
    nextTurn() {
        this.finger.ready();
        for (const thing of this.table.things.filter(({ away }) => away)) Object.assign(thing, { away: false, since: this.table.time }); // the hen is back
        this.show = null;
        this.cap = null;
        this.comes = STEPS_UP;
        const { name, look } = this.players[this.current];
        if (this.current === 0) {
            const news = this.table.setRound(this.round);
            if (news.length) {
                this.comes += PUTS;
                this.say(NEWS[news.at(-1).id], this.comes);
                sounds.playPutDown(this.synth, news.at(-1).id);
                this.tent.react('gasp', 0.6);
            } else this.say(`${name} BEGINS!`, 1.4);
            if (this.round === ROUNDS - 1 && this.players.length > 1) this.strikeUp(SONG.last);
        } else if (this.turn > 0) this.say(`${name}!`, 1.2);
        this.ritual = this.round === 0 && look && !this.again ? new WarmUp({ look, kind: null, short: true, synth: this.synth }) : null;
        this.enter(PHASE.COMES);
        sounds.playStep(this.synth);
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        this.age += dt;
        const song = this.musicPlayer?.isPlaying && this.musicPlayer.currentTrackId === SONG.id ? this.musicPlayer : null;
        const beat = Math.floor(song?.getCurrentBeat() ?? 0);
        if (beat !== this.beat) {
            this.beat = beat;
            this.tent.pulse();
        }
        const speed = this.cap && !this.cap.gone ? Math.hypot(this.cap.vx, this.cap.vz) : 0;
        this.tent.update(dt, { heat: this.phase === PHASE.SLIDE ? 0.3 + speed * 0.3 : this.phase === PHASE.AIM ? 0.14 : 0.2, notes: song?.getNotes() ?? null });
        const beats = this.show ? ACTS[this.show.id].beats : [];
        while (this.show && this.time - this.show.at >= (beats[this.show.beat]?.[0] ?? Infinity)) beats[this.show.beat++][1](this, this.show);
        this.falling = this.falling.filter(({ leaves }) => this.time - leaves.seen < 0.7);
    }

    play(dt, input) {
        const pressed = input.isPressed('BUTTON_A');
        if (!pressed) this.fresh = true; // a button that is still down from before does not aim
        if (this.phase === PHASE.COMES) this.stepUp(dt, input);
        else if (this.phase === PHASE.RITUAL) this.goThrough(dt, input);
        else if (this.phase === PHASE.AIM) this.aim(dt, pressed && this.fresh);
        else if (this.phase === PHASE.SLIDE) this.slide(dt, input);
        else if (this.phase === PHASE.TRICK) this.perform(dt);
        else if (this.phase === PHASE.COUNT) {
            this.table.update(dt);
            this.report();
            if (this.age >= (this.last.points ? COUNTS : LAUGHS) && !this.table.moving) this.leave();
        }
        return this.phase === PHASE.OVER;
    }

    stepUp(dt) {
        this.table.update(dt);
        this.report();
        this.fresh = false;
        if (this.age < this.comes) return;
        if (this.ritual) {
            this.say(this.ritual.line, 2);
            this.enter(PHASE.RITUAL);
        } else this.takeAim();
    }

    /** What has to be done has to be done, but a tap will do as well. */
    goThrough(dt, input) {
        this.ritual.update(dt);
        this.table.update(dt);
        const skipped = this.age > 0.3 && ['BUTTON_A', 'BUTTON_B', 'START'].some((button) => input.isJustPressed(button));
        if (!skipped && this.ritual.acting) return;
        this.ritual = null;
        this.fresh = false;
        this.say('HOLD [A]!', 1.2);
        this.takeAim();
    }

    /** The hand is on the table: in some of them there is a trick already. */
    takeAim() {
        const { current, finger } = this;
        this.enter(PHASE.AIM);
        if (this.hiccups[current]) {
            this.hiccups[current] = false;
            finger.hiccup();
        }
        if (this.perks[current] === 'sleeper' && napsIn(this.round)) {
            finger.sleep();
            this.present('sleeper');
            this.tent.react('hush', 1.6);
        } else if (this.tricks[current] === 'liver') this.present('liver');
    }

    /** Everybody look here: that is a trick. `plan` is what moments.js has thought of. */
    present(id, plan = {}) {
        const { current, players } = this;
        this.show = { id, by: current, at: this.time, beat: 0, ...plan };
        if (this.tricks[current]) this.say(LINES[players[current].look], 1.7);
        this.tricks[current] = null;
        this.played[current][id] = 1;
    }

    /** ...and nothing else happens until it is over. */
    startTrick(plan) {
        this.present(this.tricks[this.current], plan);
        this.enter(PHASE.TRICK);
    }

    perform(dt) {
        const { show, table } = this;
        const act = ACTS[show.id];
        table.update(dt * (act.pace?.(this.age) ?? 1));
        this.report();
        act.move?.(this, show, this.age);
        if (this.age >= untilOf(show) && (show.id !== 'fart' || !table.moving)) act.then(this, show);
    }

    /** The angel has brought it back: that one has never happened. */
    flickAgain() {
        const { cap, finger, table } = this;
        table.caps = table.caps.filter((each) => each !== cap);
        this.cap = null;
        this.owes = TRICKS.lucky.share;
        finger.ready();
        finger.led = true;
        this.fresh = false;
        this.say('ONCE MORE!', 1.2);
        this.enter(PHASE.AIM);
    }

    aim(dt, pressed) {
        this.table.update(dt);
        this.report();
        const { finger } = this;
        const before = finger.locked;
        const was = Math.floor(finger.bent * 8);
        const calm = finger.jolt < 0.5;
        const flick = finger.aim(dt, pressed);
        if (calm && finger.jolt > 0.5) playHic(this.synth);
        if (before === null && finger.locked !== null) sounds.playTouch(this.synth);
        else if (Math.floor(finger.bent * 8) > was) sounds.playBend(this.synth, finger.bent);
        if (!flick) return;
        this.cap = this.table.flick(this.current, flick.angle, flick.metres);
        this.cap.share = this.owes;
        this.owes = 0;
        this.slipped = flick.slipped;
        this.say('', 0);
        if (flick.slipped) sounds.playSlip(this.synth);
        else sounds.playFlick(this.synth, flick.metres);
        if (finger.steel) playSteelFlick(this.synth);
        this.enter(PHASE.SLIDE);
    }

    slide(dt, input) {
        const { cap, finger, round, table, synth } = this;
        const trick = this.tricks[this.current];
        const now = whileSliding(trick, { table, cap, round });
        if (now) { this.startTrick(now); return; }
        const push = finger.puff(dt, input.isJustPressed('BUTTON_B') && !cap.gone);
        if (push && table.blow(cap, push)) {
            this.puffed = this.time;
            sounds.playPuff(synth, finger.breath);
        }
        table.update(dt);
        this.report();
        this.slides -= dt;
        const speed = Math.hypot(cap.vx, cap.vz);
        if (this.slides <= 0 && speed > 0.08) {
            this.slides = 0.07;
            sounds.playScrape(synth, speed);
        }
        if (this.age <= 0.3 || table.moving) return;
        const plan = afterStop(trick, { table, cap, round });
        if (plan) this.startTrick(plan);
        else this.count();
    }

    /** What the table has to tell since the last time. */
    report() {
        for (const event of this.table.take()) {
            const { what, cap, thing, hard = 0 } = event;
            if (what === 'click') sounds.playClick(this.synth, hard);
            else if (what === 'clack') { if (this.phase !== PHASE.COMES) sounds.playClack(this.synth); }
            else if (what === 'bite') { sounds.playBite(this.synth); this.tent.react('gasp', 0.6); }
            else if (what === 'spit') { sounds.playSpit(this.synth); this.shakeTimer = 0.1; }
            else if (what === 'lands') sounds.playClick(this.synth, 0.8);
            else if (what === 'bump') this.bumped(thing, hard);
            else { // over the edge
                cap.leaves.seen = this.time;
                this.falling.push(cap);
                if (what === 'mug') this.splash = this.time + 0.22;
                if (what === 'mug') sounds.playPling(this.synth);
                else sounds.playDrop(this.synth);
            }
        }
    }

    bumped(thing, hard) {
        if (thing.id === 'arm') {
            sounds.playSnort(this.synth);
            this.say('PSSST! GRANDPA!', 1.2);
            this.tent.react('hush', 1.2);
        } else if (thing.id === 'hen') {
            sounds.playCackle(this.synth);
            this.tent.react('jolt', 0.3);
        } else sounds.playThud(this.synth, hard);
    }

    /** It lies still, or somewhere else. */
    count() {
        const { cap, synth, tent } = this;
        const what = cap.gone === 'mug' ? 'mug' : cap.gone ? 'floor' : this.slipped ? 'slip' : 'lies';
        this.last = { what, points: cap.points, x: cap.gone ? cap.leaves.x : cap.x, z: cap.gone ? cap.leaves.z : cap.z };
        this.enter(PHASE.COUNT);
        if (this.finger.asleep) { // who, where, what?
            this.show = { ...this.show, wakes: this.time };
            playWake(synth);
        }
        if (what === 'mug') {
            this.say('INTO THE MASS!', 1.4);
            tent.react('party', 1.6);
            voices.playOvation(synth, 0.8, 0.1);
            this.particles.confetti(26);
            this.shakeTimer = 0.15;
        } else if (what === 'floor') {
            this.say('ALLES IST HIN!', 1.6);
            tent.react('groan', 1.2);
            voices.playGroan(synth);
            if (this.round < ROUNDS - 1) this.strikeUp(SONG.lost);
        } else {
            sounds.playPoints(synth, cap.points);
            if (cap.points >= 8) { tent.react('toast', 1.2); voices.playOvation(synth, 0.35, 0.1); }
            else if (cap.points >= 3) tent.react('polite', 0.8);
        }
    }

    leave() {
        this.turn++;
        if (this.turn >= ROUNDS * this.players.length) {
            this.turn--;
            this.tent.react('party', 3);
            voices.playOvation(this.synth, 0.8, 0.1);
            this.enter(PHASE.OVER);
        } else this.nextTurn();
    }

    coached() { this.table.things = this.table.things.filter(({ id }) => id !== 'arm'); }

    outcome() {
        return this.players.map((_, i) => {
            const caps = this.capsOf(i);
            const value = this.sumOf(i);
            const mugs = caps.filter(({ gone }) => gone === 'mug').length;
            return {
                value,
                score: scoreOf(value),
                mistakes: caps.filter(({ points }) => !points).length,
                tricks: this.played[i],
                rating: ratingOf(value, mugs),
                details: `CAPS ${caps.map(({ points }) => points || '-').join(' ')}`,
                caps: caps.map(({ points }) => points)
            };
        });
    }

    get alarmed() { return this.phase === PHASE.COUNT && this.last?.what === 'floor'; }

    controls() {
        const aims = this.phase === PHASE.AIM;
        const slides = this.phase === PHASE.SLIDE;
        if (this.phase === PHASE.RITUAL) return { mode: 'start', labels: { a: '—', start: 'SKIP', b: '—', aDim: true, bDim: true } };
        return { mode: 'split', labels: { a: aims ? 'HOLD' : 'WAIT', start: '—', b: 'BLOW', aDim: !aims, startDim: true, bDim: !slides } };
    }

    render(ctx) {
        this.withShake(ctx, () => drawScene(ctx, this));
        drawHud(ctx, this);
        this.particles.draw(ctx);
    }

    onPause() {
        super.onPause();
        this.tent.hum.setHeat(0);
        this.fresh = false;
    }

    destroy() {
        this.tent.hum.stop();
        if (this.musicPlayer?.currentTrackId === SONG.id) this.musicPlayer.stop();
    }
}

const SCORES = [[0, 1], [5, 3], [10, 5], [18, 7], [29, 8.8], [40, 10]]; // points on the table, score

/** 1.0 to 10.0 for the points of five caps. */
export function scoreOf(points) {
    const next = SCORES.findIndex(([at]) => at >= points);
    if (next < 0) return 10;
    if (next === 0) return SCORES[0][1];
    const [[x0, y0], [x1, y1]] = [SCORES[next - 1], SCORES[next]];
    return Math.round((y0 + ((points - x0) / (x1 - x0)) * (y1 - y0)) * 10) / 10;
}

function ratingOf(points, mugs) {
    if (mugs >= 3) return 'THE MASS IS FULL!';
    if (points >= 27) return 'A GOLDEN FINGER!';
    if (points >= 19) return 'NOT THE FIRST TIME.';
    if (points >= 10) return 'THE TABLE IS LONG.';
    return 'MIND THE GUESTS!';
}
