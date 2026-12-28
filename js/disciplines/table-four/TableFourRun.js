import DisciplineRun from '../DisciplineRun.js';
import Festzelt from '../../shared/tent/Festzelt.js';
import * as voices from '../../shared/tent/tentSounds.js';
import * as trickSounds from '../../shared/trickSounds.js';
import WarmUp from '../../shared/WarmUp.js';
import { getLook } from '../../shared/athlete/looks.js';
import { playBuzz } from '../../shared/inn/sounds.js';
import { perkIdOf } from '../../shared/athlete/perks.js';
import { whoShouts } from './company.js';
import { ROUNDS, seating, sides, toastFor } from './evening.js';
import { ANSWERS, TIPS, WELCOMES, hearsay } from './gossip.js';
import { guestBy } from './guests.js';
import { drawHud } from './hud.js';
import { TONES, drawScene } from './scene.js';
import * as sounds from './sounds.js';
import { ME } from './table.js';
import Toast, { DOES, EARLY, FUMBLE } from './Toast.js';
import * as noises from './trickNoises.js';
import { BEATS } from './trickPoses.js';
import { LINES, dueFor } from './tricks.js';

export const PHASE = { COMES: 'COMES', RITUAL: 'RITUAL', SWAY: 'SWAY', TOAST: 'TOAST', DOWN: 'DOWN', OVER: 'OVER' };

const SITS = 0.4;               // s until the next one has squeezed in
const SWAYS = [0.35, 0.95];      // s arm in arm at least; then the band stops at the next bar
const DOWNS = 1.0;              // s to put it down and hear what they say
const FINALE = 2.4;             // s until the card
const LINKS = 0.55;             // s after a toast until everybody is arm in arm again

// The song: "Trink, trink". It goes on where it has stopped, as if nothing had happened.
// Every round a little faster, and by the last one everybody has to hold on to everybody.
const SONG = { id: 'title_waltz', bpm: 170, bar: 3, beats: 192, quieter: 0.62, lookAhead: 0.25, hurries: 0.035 };
/** "Trink, trink, Brüderlein trink": the vowels of it, one for every note of the melody. That is all that can be understood of six people. */
const SUNG = 'iiieaiaoioeuau';
const GREETED = 1.35;           // s arm in arm at least when somebody sits down for the first time: one of them has something to say
const TIPSTERS = 2;             // from this round on (0 is the first) those behind the bench know better

const PROUD = 1.1;              // s that nothing else is put on the sign when somebody has had his big moment
const SNORES = 1.7;             // s from one to the next

// What a trick makes you hear, and when: [s after it has begun, play(synth, guest)]; and what the tent makes of it
const { playAngel, playClang, playFart, playSmooch, playSnore, playYodel } = trickSounds;
const plain = (play) => (synth) => play(synth); // most of them take a delay, and not a guest
const TRICK_CUES = {
    'regular straw': [[BEATS.up, plain(noises.playStraw)]],
    'turbo gulp': [[0, plain(noises.playGulpAll)], [BEATS.ice * 0.8, plain(noises.playIceDown)]],
    'charmer kiss': [[0, plain(playSmooch)], [BEATS.lands, (synth, { seat }) => noises.playSwoon(synth, (seat - ME) / 200)]],
    'fart custom': [[0, plain(playFart)], [0.08, plain(noises.playBackIn)], [0.5, plain(noises.playYikes)]],
    'fart push': [[0, plain(playFart)], [0.5, plain(noises.playYikes)]],
    'sleeper nods': [[0.1, plain(playSnore)]],
    'yodel call': [[0, plain(playYodel)]],
    'lucky early': [[0, plain(noises.playPsst)], [0.1, plain(playAngel)]],
    'lucky word': [[0, plain(noises.playPsst)], [0.1, plain(playAngel)]],
    'lucky custom': [[0, plain(playAngel)], [0.12, plain(noises.playBackIn)]],
    'liver clang': [[0, plain(playClang)], [0.06, plain(noises.playRattle)]]
};
const TENT = { regular: ['chant', 1.2], turbo: ['gasp', 1], charmer: ['swoon', 1.6], fart: ['nose', 1.8], yodel: ['duck', 0.9], lucky: ['gasp', 0.8], liver: ['jolt', 0.4] };

/** What they think of it: if all was well, if it was another language or too early, and if the custom was missed. */
export const SAYS = {
    hinnerk: ['LIKE IN HANNOVER!', 'NOT IN HANNOVER.', 'THAT WAS MY COAT.'], lan: ['YOU GET ICE!', 'YOU PAY DOUBLE.', 'HOW IS THE NOSE?'], giorgi: ['MY BROTHER!', 'MY SPEECH...', 'WHAT A NICE SHIRT.'],
    astrid: ['ONE MORE VERSE!', 'NO HERRING.', 'I WAS OVER HERE.'], tanaka: ['GOOD WOOD.', 'HM.', '...']
};

/** ...and what is on the sign when somebody has done it as it is done at home, or has not. */
export const SIGNS = {
    lage: ['BOTH AT ONCE!', 'KORN IN THE SLEEVE'], tumbler: ['ICE GOES BACK', 'ICE ON THE NOSE!'], kantsi: ['BLUBB!', 'WINE ON THE SHIRT!'], shot: ['EYE TO EYE!', 'YOU LOOKED AWAY!'], masu: ['THE CARPENTER NODS', 'DOWN TO THE WOOD!']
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
        this.stains = this.players.map(() => []); // colours on everybody's shirt
        this.whispers = false;   // the neighbour still has to say what it would have been
        this.welcome = null;     // [who, what] while somebody sits there for the first time
        this.prompt = null;      // what is called out from behind the bench: { who, says, from, until }
        this.sung = 0;           // notes so far
        this.note = null;        // ...and the last one of them
        this.coach = false;      // training: grandpa is somewhere else in the picture
        this.perks = this.players.map(perkIdOf);
        this.tricks = [...this.perks]; // those that are still to come: everybody has theirs once
        this.played = this.players.map(() => ({}));
        this.hiccups = this.players.map(() => false);
        this.show = null;        // the last trick: { id, how, at, first, answered }
        this.cues = [];          // [when, play(synth)]
        this.proud = 0;          // until when the sign belongs to it
        const { say } = this;
        this.say = (text, seconds) => { if (this.time >= this.proud) say(text, seconds); };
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
    /** How fast they play it. */
    get pace() { return 1 + this.round * SONG.hurries; }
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
        this.musicPlayer.setPace?.(this.pace);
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
        this.welcome = this.round === 0 && !this.again ? WELCOMES[look] ?? null : null;
        this.swayFor = this.welcome ? GREETED : SWAYS[0] + Math.random() * (SWAYS[1] - SWAYS[0]);
        this.prompt = null;
        this.toast = null;
        this.show = null;
        this.enter(PHASE.COMES);
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        this.age += dt;
        while (this.cues.length && this.cues[0][0] <= this.time) this.cues.shift()[1](this.synth);
        const song = this.playing && this.musicPlayer?.isPlaying && this.musicPlayer.currentTrackId === SONG.id ? this.musicPlayer : null;
        this.wasBeat = this.beat;
        if (song?.synth?.ctx) this.beat = song.getCurrentBeat();
        else if (this.playing) this.beat = (this.beat + (dt * SONG.bpm * this.pace) / 60) % SONG.beats;
        const notes = song?.getNotes() ?? null;
        if (this.arms) this.sing(notes);
        const { does } = this.toast ?? {};
        const drinks = this.phase === PHASE.TOAST && does === DOES.DRINK;
        this.tent.update(dt, { heat: drinks ? 0.62 : this.phase === PHASE.TOAST ? 0.05 : 0.2, notes: this.honks() ?? notes, beat: this.arms || this.phase === PHASE.RITUAL ? this.beat : null });
    }

    /** Everybody who is arm in arm sings along, more or less. */
    sing(notes) {
        const { melody = null } = notes ?? {};
        const same = !melody || (this.note && melody.midi === this.note.midi && melody.age >= this.note.age);
        this.note = melody && { midi: melody.midi, age: melody.age };
        if (same) return;
        sounds.playSing(this.synth, melody.midi, SUNG[this.sung % SUNG.length]);
        this.sung++;
    }

    /** The tuba on the stage has seen a horn. */
    honks() {
        const { feint, does, quiet } = this.phase === PHASE.TOAST && this.toast ? this.toast : {};
        return does === DOES.LURK && feint?.who === 'tuba' ? { low: { role: 'bass', inst: 'brass', midi: 41, age: (quiet - feint.at) % 0.5 } } : null;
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
        const trick = this.tricks[current];
        this.toast = new Toast(plan, {
            promille: this.player.promille, last: round === ROUNDS - 1, hiccups: this.hiccups[current],
            trick: dueFor(trick, { round, vessel: plan.guest.vessel }) ? trick : null
        });
        this.hiccups[current] = false;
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
            const { who, how } = toast.feint;
            if (who === 'tuba') sounds.playTuba(synth);
            else if (who === 'opa') sounds.playMumble(synth);
            else sounds.playFeint(synth, guestBy(who), how);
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
            sounds.playRises(synth);
            sounds.playCall(synth, guest);
            sounds.playServed(synth, guest.vessel);
            if (late) sounds.playMats(synth);
            if (toast.plan.fly !== null) playBuzz(synth, toast.plan.fly ? 0.2 : -0.2, 0.6);
            if (this.round >= TIPSTERS && !toast.asleep && toast.trick !== 'yodel') this.shoutFrom(hearsay(toast.plan.side), 0.55 + Math.random() * 0.25, 0.8);
            if (toast.asleep) sounds.playMumble(synth, 0.15);
        } else if (news === 'hic') {
            trickSounds.playHic(synth);
            noises.playHop(synth);
            tent.react('jolt', 0.3);
            this.say('HIC!', 0.6);
        } else if (news === 'trick') this.showTrick(toast.used);
        else if (news === 'wrong') {
            this.answered = mats[toast.answer].word;
            this.woken = this.time + 1.5;
            this.whispers = true;
            this.say(`THAT IS ${mats[toast.answer].tongue}!`, 1.5);
            tent.react('groan', 1.2);
            sounds.playWrong(synth);
            sounds.playMumble(synth, 0.3);
        } else if (news === 'slow') {
            this.say('SAY SOMETHING!', 1);
        } else if (news === 'beat') sounds.playBeat(synth, guest, toast.beat);
        else if (news === 'gold') {
            this.prompt = null; // "not yet" is over
            if (!toast.custom.counts || toast.does !== DOES.CLINK) trickSounds.playGold(synth);
        } else if (news === 'fumble') {
            sounds.playFumble(synth);
            this.say(`NOT YET! +${FUMBLE.toFixed(1)}`, 0.7);
        } else if (news === 'custom' || news === 'missed') this.judge(news === 'custom');
        else if (news === 'clink') {
            const own = getLook(this.player.look).body === 'dirndl' ? 370 : 208; // the same word, in whoever's voice it is
            const { id } = this.show ?? {};
            if (id === 'yodel') {
                this.show.answered = this.time;
                noises.playEchoes(synth);
                this.cue(1.5, noises.playMountain);
            } else if (id === 'sleeper') noises.playStart(synth);
            else if (!toast.custom.counts) sounds.playCall(synth, { voice: guest.voice.map(([vowel, , length, pause]) => [vowel, own, Math.min(0.12, length), pause]), seat: ME }, { volume: 0.18 });
            if (!toast.custom.counts && toast.used?.how !== 'clang') sounds.playClink(synth, guest.vessel, 0.13);
            tent.react('toast', 0.6);
            this.prompt = null;
            if (this.round && Math.random() < 0.5) this.shoutFrom(TIPS[guest.vessel], 0.75, 0.9);
            if (!toast.faults.wrong && toast.reacted !== null && toast.reacted < 0.6) this.say('LIKE A NATIVE!', 1);
        } else if (news === 'lifts') tent.react(null, 0);
        else if (news === 'empty') this.putDown();
    }

    /** Somebody's big moment. What it does has already happened in the Toast. */
    showTrick({ id, how }) {
        const { current, player, time, toast } = this;
        const first = !this.played[current][id];
        if (id !== 'liver') this.tricks[current] = null;
        this.played[current][id] = 1;
        this.show = { id, how, at: time, first, answered: null };
        if (first) {
            this.say(LINES[player.look], 1.5);
            this.proud = time + PROUD;
        }
        const { guest } = toast.plan;
        TRICK_CUES[`${id} ${how}`].forEach(([after, play]) => this.cue(after, (synth) => play(synth, guest)));
        if (TENT[id]) this.tent.react(...TENT[id]);
        if (id === 'turbo') this.hiccups[current] = true;
        else if (id === 'fart') this.shakeTimer = 0.25;
        else if (id === 'liver') this.thump = time;
        else if (id === 'sleeper') this.woken = time + 1.2; // that is grandpa's job
    }

    /** Something to be heard in so many seconds. */
    cue(after, play) {
        this.cues.push([this.time + after, play]);
        this.cues.sort(([a], [b]) => a - b);
    }

    /** The custom: kept or not. */
    judge(kept) {
        const { synth, tent, toast } = this;
        const { vessel } = toast.plan.guest;
        const counted = toast.result.during === DOES.CLINK; // Lan has two of them
        if (kept) {
            if (counted) sounds.playClink(synth, vessel);
            else sounds.playCustom(synth, vessel);
            this.say(counted ? 'LOWER THAN HERS!' : SIGNS[vessel][0], 0.9);
            tent.pulse();
            return;
        }
        sounds.playMissed(synth, counted ? 'lage' : vessel);
        this.say(counted ? 'OFF THE BEAT!' : SIGNS[vessel][1], 1);
        this.woken = this.time + 0.9;
        if (!counted && vessel !== 'shot') this.stains[this.current].push(TONES[vessel]);
        tent.react('groan', 0.5);
    }

    /** One of those who wait has an opinion: in so many seconds from now, and for so long. */
    shoutFrom(says, after, lasts) {
        const k = whoShouts(this.players.length - 1, this.toast.plan.guest);
        if (k === null) return;
        this.prompt = { who: `waits ${k}`, says, from: this.time + after, until: this.time + after + lasts, heard: false };
    }

    /** Everything around the toast that takes its time: shame, whispering, and every mouthful can be heard. */
    goAlong() {
        const { toast, prompt } = this;
        if (prompt && !prompt.heard && this.time >= prompt.from) {
            prompt.heard = true;
            sounds.playShout(this.synth, prompt.says);
        }
        if (this.shamed && this.time > this.shame) {
            this.shamed = false;
            this.tent.react('breath', Infinity);
        }
        if (toast.does === DOES.LURK && !this.tent.act) this.tent.react('breath', Infinity);
        if (toast.asleep && !this.cues.length) this.cue(SNORES, (synth) => { if (this.toast?.asleep) trickSounds.playSnore(synth); });
        if (toast.does === DOES.WRONG && this.whispers && toast.age > 0.75) {
            this.whispers = false;
            sounds.playCall(this.synth, { voice: toast.plan.guest.voice, seat: guestBy(this.friend).seat }, { soft: true });
        }
        if (toast.does !== DOES.DRINK) return;
        if (!toast.drinks) {
            if (toast.age > 0.35) this.say(toast.custom.hands === 2 ? 'HOLD [A] AND [B]!' : 'HOLD [A]: DRINK!', 0.2);
            return;
        }
        if (toast.custom.hands === 2 && toast.hands === 1 && toast.age > 0.25) this.say(toast.age < 1.1 ? 'HE SAYS NOTHING.' : 'HOLD [A] AND [B]!', 0.2); // that is bad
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
        const { early, wrong, slow, custom } = toast.faults;
        const good = !toast.mistakes;
        this.toasts[current].push({ guest: guest.id, seconds: toast.clock, early, wrong: wrong + slow, custom, reacted: toast.reacted });
        this.last = { guest, good, says: (good && ANSWERS[this.player.look]?.[guest.id]) || SAYS[guest.id][good ? 0 : custom ? 2 : 1], met: guest.vessel === 'shot' && toast.result?.what === 'custom' };
        this.thump = this.time;
        this.pretzels = 1 + ((this.turn + 2) % 3);
        if (!custom) this.say(`${toast.clock.toFixed(1)} s`, 1);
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
        return this.toasts.map((toasts, i) => {
            const value = Math.round(toasts.reduce((sum, { seconds }) => sum + seconds, 0) * 100) / 100;
            const early = toasts.reduce((sum, each) => sum + each.early, 0);
            const wrong = toasts.reduce((sum, each) => sum + each.wrong, 0);
            const rude = toasts.reduce((sum, each) => sum + each.custom, 0);
            return {
                value,
                score: scoreOf(value),
                mistakes: stainsOf(early + wrong + rude),
                rating: ratingOf(value, early, wrong, rude),
                details: early + wrong + rude ? `MIX-UPS ${early + wrong}  RUDE ${rude}` : 'AT HOME EVERYWHERE',
                tricks: this.played[i],
                toasts
            };
        });
    }

    get alarmed() { return this.shamed || this.toast?.does === DOES.WRONG; }

    controls() {
        if (this.phase === PHASE.RITUAL) return { mode: 'start', labels: { a: '—', start: 'SKIP', b: '—', aDim: true, bDim: true } };
        const does = this.phase === PHASE.TOAST ? this.toast?.does : null;
        const [calls, drinks] = [does === DOES.CALL, does === DOES.DRINK || does === DOES.CLINK];
        const { moment, custom } = this.toast ?? {};
        const both = drinks && custom.hands === 2;
        const golden = (thumb) => (does && moment && (moment.thumb === thumb || moment.thumb === 2) ? (moment.up ? 'LET GO' : moment.word) : null);
        return { mode: 'split', labels: { a: golden(0) ?? (calls ? 'LEFT' : drinks ? 'DRINK' : 'WAIT'), start: '—', b: golden(1) ?? (calls ? 'RIGHT' : both ? 'DRINK' : 'WAIT'), aDim: !calls && !drinks, startDim: true, bDim: !calls && !both && !golden(1) } };
    }

    render(ctx) {
        let at = null;
        this.withShake(ctx, () => { at = drawScene(ctx, this); });
        drawHud(ctx, this, at);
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

const BEST = 11.6;              // s for a ten
const FADES = 8;

/** What the jury holds against somebody: each of them has cost time already, so two count as one, and three are enough. */
export const stainsOf = (faults) => Math.min(3, Math.ceil(faults / 2));

/** 1.0 to 10.0 for the seconds of five toasts. */
export const scoreOf = (seconds) => Math.max(1, Math.min(10, Math.round((1.4 + 8.6 * Math.exp(-Math.max(0, seconds - BEST) / FADES)) * 10) / 10));

function ratingOf(seconds, early, wrong, rude) {
    if (early >= 3) return 'THEY WERE TALKING!';
    if (wrong >= 2) return 'ASK FOR THE BOOK.';
    if (rude >= 3) return 'WHAT A NICE SHIRT.';
    if (seconds <= 13) return 'BORN ON THAT BUS!';
    if (seconds <= 17) return 'MY BROTHER!';
    if (seconds <= 23) return 'THEY UNDERSTOOD.';
    return 'STILL TRANSLATING.';
}
