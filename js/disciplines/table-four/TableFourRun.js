import DisciplineRun from '../DisciplineRun.js';
import Festzelt from '../../shared/tent/Festzelt.js';
import * as voices from '../../shared/tent/tentSounds.js';
import WarmUp from '../../shared/WarmUp.js';
import { getLook } from '../../shared/athlete/looks.js';
import { ROUNDS, seating, sides, toastFor } from './evening.js';
import { guestBy } from './guests.js';
import { drawHud } from './hud.js';
import { drawScene } from './scene.js';
import * as sounds from './sounds.js';
import { ME } from './table.js';
import Toast, { DOES, EARLY } from './Toast.js';

export const PHASE = { COMES: 'COMES', RITUAL: 'RITUAL', SWAY: 'SWAY', TOAST: 'TOAST', DOWN: 'DOWN', OVER: 'OVER' };

const SITS = 0.4;               // s until the next one has squeezed in
const SWAYS = [0.35, 0.95];      // s arm in arm at least; then the band stops at the next bar
const DOWNS = 1.0;              // s to put it down and hear what they say
const FINALE = 2.4;             // s until the card
const LINKS = 0.55;             // s after a toast until everybody is arm in arm again

// The song: "Trink, trink". It goes on where it has stopped, as if nothing had happened.
const SONG = { id: 'title_waltz', bpm: 170, bar: 3, beats: 192, quieter: 0.62, lookAhead: 0.25 };

/** What they think of it: up to 16 letters. */
export const SAYS = {
    hinnerk: ['IN ONE HAND, TOO!', 'NOT IN HANNOVER.'], lan: ['YOU GET ICE!', 'YOU PAY DOUBLE.'], giorgi: ['MY BROTHER!', 'MY SPEECH...'],
    astrid: ['ONE MORE VERSE!', 'NO HERRING.'], tanaka: ['GOOD WOOD.', 'HM.']
};

/**
 * Up to four at one table, five toasts each. The band plays and everybody is arm in arm; it stops, nobody moves, and then
 * one of the five gets up and calls. Whoever's turn it is answers in the same language and empties what comes with it.
 * One toast is in Toast.js, who calls whom in evening.js, and what they do to each other meanwhile in company.js.
 */
export default class TableFourRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.time = 0;
        this.finale = FINALE;
        this.tent = new Festzelt({ player: this.player, early: this.early, without: ['drums'] }); // it would sit on Mr Tanaka
        this.tent.absent = ['dog'];                 // he is under this table
        this.tent.hum.start(this.synth);
        this.seats = seating(this.players.length);
        this.sides = this.players.map(() => sides());
        this.toasts = this.players.map(() => []); // what they have drunk: { guest, seconds, mistakes, early, wrong }
        this.turn = 0;           // toasts so far, of all of them
        this.toast = null;       // the one that is going on
        this.last = null;        // how it went: { guest, good, says }
        this.ritual = null;
        this.playing = false;    // the band
        this.beat = 0;           // where they are in the song
        this.shamed = false;     // everybody looks at whoever has answered too early
        this.answered = null;    // what has been said, right or not
        this.woken = 0;          // until when one of grandpa's eyes is open
        this.thump = 0;          // when somebody has hit the table
        this.pretzels = 3;
        this.pressed = [0, 0];
        this.gulps = 0;
        this.whispers = false;   // the neighbour still has to say what it would have been
        this.coach = false;      // training: grandpa is somewhere else in the picture
        this.enter(PHASE.COMES);
    }

    get current() { return this.turn % this.players.length; }
    get round() { return Math.min(ROUNDS - 1, Math.floor(this.turn / this.players.length)); }
    /** What the header says while playing. */
    get headline() { return `${this.players[this.current].name.slice(0, 10)}  ${this.round + 1}/${ROUNDS}`; }
    /** Who has got up, or null. */
    get caller() {
        if (this.phase === PHASE.DOWN) return this.last?.guest.id ?? null;
        return this.phase === PHASE.TOAST && this.toast && this.toast.does !== DOES.LURK ? this.toast.plan.guest.id : null;
    }
    get busy() { return this.phase === PHASE.TOAST || this.phase === PHASE.DOWN; }
    /** Who sits next to the free place and has nothing to do with it. */
    get friend() { return this.caller === 'giorgi' ? 'astrid' : this.caller === 'astrid' ? 'giorgi' : this.turn % 2 ? 'astrid' : 'giorgi'; }
    /** Everybody is arm in arm. */
    get arms() { return this.playing && (this.phase === PHASE.SWAY || this.phase === PHASE.COMES || (this.phase === PHASE.DOWN && this.age > LINKS)); }
    get strokes() { return this.toasts[this.current].length; }
    /** s that have been owed since before the call. */
    get owes() { return this.phase === PHASE.TOAST && this.toast?.does === DOES.LURK && this.toast.clock > 0; }

    secondsOf(i) {
        const now = i === this.current && this.phase === PHASE.TOAST && this.toast ? this.toast.clock : 0;
        return this.toasts[i].reduce((sum, { seconds }) => sum + seconds, now);
    }

    enter(phase) {
        this.phase = phase;
        this.age = 0;
    }

    begin() {
        this.strikeUp();
        this.nextTurn();
    }

    strikeUp() {
        this.playing = true;
        this.beat = (Math.floor(this.beat / SONG.bar) * SONG.bar) % SONG.beats; // from the top of the bar
        const track = this.musicPlayer?.getTrack?.(SONG.id);
        if (!track) return;
        this.musicPlayer.playTrack({ ...track, gain: (track.gain ?? 1) * SONG.quieter }, 0, { loop: true, startAtBeat: this.beat, lookAhead: SONG.lookAhead });
    }

    /** In the middle of the song, but never in the middle of a bar. */
    stopTheBand() {
        this.playing = false;
        if (this.musicPlayer?.currentTrackId === SONG.id) this.musicPlayer.stop();
        sounds.playStop(this.synth);
    }

    nextTurn() {
        const { look } = this.players[this.current];
        this.player = this.players[this.current];
        this.ritual = this.round === 0 && look && !this.again ? new WarmUp({ look, kind: null, short: true, synth: this.synth }) : null;
        if (this.players.length > 1) this.say(`${this.player.name.slice(0, 10)}, SIT DOWN!`, 1.4);
        this.swayFor = SWAYS[0] + Math.random() * (SWAYS[1] - SWAYS[0]);
        this.toast = null;
        this.enter(PHASE.COMES);
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        this.age += dt;
        const song = this.playing && this.musicPlayer?.isPlaying && this.musicPlayer.currentTrackId === SONG.id ? this.musicPlayer : null;
        this.wasBeat = this.beat;
        if (song?.synth?.ctx) this.beat = song.getCurrentBeat();
        else if (this.playing) this.beat = (this.beat + (dt * SONG.bpm) / 60) % SONG.beats;
        const { does } = this.toast ?? {};
        const drinks = this.phase === PHASE.TOAST && does === DOES.DRINK;
        this.tent.update(dt, { heat: drinks ? 0.62 : this.phase === PHASE.TOAST ? 0.05 : 0.2, notes: song?.getNotes() ?? null, beat: this.arms || this.phase === PHASE.RITUAL ? this.beat : null });
    }

    play(dt, input) {
        const pressed = [input.isPressed('BUTTON_A'), input.isPressed('BUTTON_B')];
        ['BUTTON_A', 'BUTTON_B'].forEach((button, i) => { if (input.isJustPressed(button)) this.pressed[i] = this.time; });
        if (this.phase === PHASE.COMES) {
            if (this.age >= SITS) this.sitDown();
        } else if (this.phase === PHASE.RITUAL) this.goThrough(dt, input);
        else if (this.phase === PHASE.SWAY) {
            const barOver = this.beat % SONG.bar < this.wasBeat % SONG.bar;
            if (this.age >= this.swayFor && (barOver || this.age > this.swayFor + 1.2)) this.lurk();
        } else if (this.phase === PHASE.TOAST) this.toast.update(dt, pressed).forEach((news) => this.report(news));
        else if (this.phase === PHASE.DOWN && this.age >= DOWNS) this.leave();
        if (this.phase === PHASE.TOAST) this.goAlong();
        return this.phase === PHASE.OVER;
    }

    sitDown() {
        if (!this.ritual) return this.enter(PHASE.SWAY);
        this.say(this.ritual.line, 2);
        return this.enter(PHASE.RITUAL);
    }

    /** What has to be done has to be done, but a tap will do as well. */
    goThrough(dt, input) {
        this.ritual.update(dt);
        const skipped = this.age > 0.3 && ['BUTTON_A', 'BUTTON_B', 'START'].some((button) => input.isJustPressed(button));
        if (!skipped && this.ritual.acting) return;
        this.ritual = null;
        this.enter(PHASE.SWAY);
    }

    /** Silence. One of them will get up. */
    lurk() {
        const { current, round, seats } = this;
        this.stopTheBand();
        const plan = toastFor({ guest: seats[round][current], round, side: this.sides[current][round] });
        this.toast = new Toast(plan, this.player);
        this.shamed = false;
        this.answered = null;
        this.gulps = 0;
        this.tent.react('breath', Infinity);
        this.say(round ? 'HUSH...' : 'WAIT FOR GOLD!', 1.3);
        if (!plan.late) sounds.playMats(this.synth);
        this.enter(PHASE.TOAST);
    }

    /** What has happened in this frame of the toast. */
    report(news) {
        const { synth, tent, toast } = this;
        const { guest, mats, late } = toast.plan;
        if (news === 'feint') {
            this.shamed = false;
            sounds.playFeint(synth, guestBy(toast.feint.who), toast.feint.how);
        } else if (news === 'early') {
            this.shamed = true;
            this.shame = this.time + 0.75;
            this.answered = `${late ? 'PROST' : mats[this.pressed[1] > this.pressed[0] ? 1 : 0].word.split(/[!,]/)[0]}?`;
            this.woken = this.time + 1.2;
            this.say(`EXCUSE ME! +${EARLY.toFixed(1)}`, 1.1);
            tent.react('gasp', 0.8);
            sounds.playEarly(synth);
        } else if (news === 'call') {
            this.shamed = false;
            this.say('', 0);
            tent.react('lean', 9);
            sounds.playGold(synth);
            sounds.playCall(synth, guest);
            sounds.playServed(synth, guest.vessel);
            if (late) sounds.playMats(synth);
        } else if (news === 'wrong') {
            this.answered = mats[toast.answer].word;
            this.woken = this.time + 1.5;
            this.whispers = true;
            this.say(`THAT IS ${mats[toast.answer].tongue}!`, 1.5);
            tent.react('groan', 1.2);
            sounds.playWrong(synth);
        } else if (news === 'slow') {
            this.say('SAY SOMETHING!', 1);
        } else if (news === 'clink') {
            const own = getLook(this.player.look).body === 'dirndl' ? 370 : 208; // the same word, in whoever's voice it is
            sounds.playCall(synth, { voice: guest.voice.map(([vowel, , length, pause]) => [vowel, own, Math.min(0.12, length), pause]), seat: ME }, { volume: 0.18 });
            sounds.playClink(synth, guest.vessel, 0.13);
            tent.react('toast', 0.6);
            if (!toast.faults.wrong && toast.reacted !== null && toast.reacted < 0.6) this.say('LIKE A NATIVE!', 1);
        } else if (news === 'lifts') tent.react(null, 0);
        else if (news === 'empty') this.putDown();
    }

    /** Everything around the toast that takes its time: shame, whispering, and every mouthful can be heard. */
    goAlong() {
        const { toast } = this;
        if (this.shamed && this.time > this.shame) {
            this.shamed = false;
            this.tent.react('breath', Infinity);
        }
        if (toast.does === DOES.LURK && !this.tent.act) this.tent.react('breath', Infinity);
        if (toast.does === DOES.WRONG && this.whispers && toast.age > 0.75) {
            this.whispers = false;
            sounds.playCall(this.synth, { voice: toast.plan.guest.voice, seat: guestBy(this.friend).seat }, { soft: true });
        }
        if (toast.does !== DOES.DRINK) return;
        if (!toast.drinks) {
            if (toast.age > 0.35) this.say('HOLD [A]: DRINK!', 0.2);
            return;
        }
        const gulps = Math.floor((1 - toast.left) * toast.takes * 5.5);
        if (gulps <= this.gulps) return;
        this.gulps = gulps;
        sounds.playGulp(this.synth, toast.left);
        if (gulps % 2) return;
        this.tent.pulse();
        voices.playChant(this.synth);
    }

    /** Empty. What do they say? */
    putDown() {
        const { current, synth, tent, toast } = this;
        const { guest } = toast.plan;
        const { early, wrong, slow } = toast.faults;
        const good = !toast.mistakes;
        this.toasts[current].push({ guest: guest.id, seconds: toast.clock, early, wrong: wrong + slow, reacted: toast.reacted });
        this.last = { guest, good, says: SAYS[guest.id][good ? 0 : 1] };
        this.thump = this.time;
        this.pretzels = 1 + ((this.turn + 2) % 3);
        this.say(`${toast.clock.toFixed(1)} s`, 1);
        sounds.playEmpty(synth, guest.vessel);
        sounds.playStroke(synth);
        sounds.playVerdict(synth, guest, good);
        if (good) sounds.playThump(synth, 0.05);
        tent.react(good ? 'toast' : 'polite', LINKS);
        if (good) voices.playOvation(synth, 0.3, 0.1);
        this.enter(PHASE.DOWN);
        this.strikeUp();
    }

    leave() {
        this.turn++;
        if (this.turn < ROUNDS * this.players.length) return this.nextTurn();
        this.turn--;
        this.tent.react('party', 4);
        voices.playOvation(this.synth, 0.8, 0.1);
        this.particles.confetti(26);
        return this.enter(PHASE.OVER);
    }

    coached() { this.coach = true; }

    outcome() {
        return this.toasts.map((toasts) => {
            const value = Math.round(toasts.reduce((sum, { seconds }) => sum + seconds, 0) * 100) / 100;
            const early = toasts.reduce((sum, each) => sum + each.early, 0);
            const wrong = toasts.reduce((sum, each) => sum + each.wrong, 0);
            return {
                value,
                score: scoreOf(value),
                mistakes: early + wrong,
                rating: ratingOf(value, early, wrong),
                details: early + wrong ? `EARLY ${early}  WRONG ${wrong}` : 'WORD PERFECT',
                toasts
            };
        });
    }

    get alarmed() { return this.shamed || this.toast?.does === DOES.WRONG; }

    controls() {
        if (this.phase === PHASE.RITUAL) return { mode: 'start', labels: { a: '—', start: 'SKIP', b: '—', aDim: true, bDim: true } };
        const does = this.phase === PHASE.TOAST ? this.toast?.does : null;
        const [calls, drinks] = [does === DOES.CALL, does === DOES.DRINK || does === DOES.CLINK];
        return { mode: 'split', labels: { a: calls ? 'LEFT' : drinks ? 'DRINK' : 'WAIT', start: '—', b: calls ? 'RIGHT' : 'WAIT', aDim: !calls && !drinks, startDim: true, bDim: !calls } };
    }

    render(ctx) {
        this.withShake(ctx, () => drawScene(ctx, this));
        drawHud(ctx, this);
        this.particles.draw(ctx);
    }

    onPause() {
        super.onPause();
        this.tent.hum.setHeat(0);
    }

    destroy() {
        this.tent.hum.stop();
        if (this.musicPlayer?.currentTrackId === SONG.id) this.musicPlayer.stop();
    }
}

const BEST = 10.5;              // s for a ten
const FADES = 7.5;

/** 1.0 to 10.0 for the seconds of five toasts. */
export const scoreOf = (seconds) => Math.max(1, Math.min(10, Math.round((1.4 + 8.6 * Math.exp(-Math.max(0, seconds - BEST) / FADES)) * 10) / 10));

function ratingOf(seconds, early, wrong) {
    if (early >= 3) return 'THEY WERE TALKING!';
    if (wrong >= 2) return 'ASK FOR THE BOOK.';
    if (seconds <= 12) return 'BORN ON THAT BUS!';
    if (seconds <= 16) return 'MY BROTHER!';
    if (seconds <= 21) return 'THEY UNDERSTOOD.';
    return 'STILL TRANSLATING.';
}
