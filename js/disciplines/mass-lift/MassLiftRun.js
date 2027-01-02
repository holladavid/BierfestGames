import { poured } from '../../render/occasion.js';
import DisciplineRun from '../DisciplineRun.js';
import Festzelt from '../../shared/tent/Festzelt.js';
import * as voices from '../../shared/tent/tentSounds.js';
import * as trickSounds from '../../shared/trickSounds.js';
import { drawActionButtons } from '../../shared/Hud.js';
import { playFooting } from '../../shared/athlete/footing.js';
import { getLook } from '../../shared/athlete/looks.js';
import { perkIdOf } from '../../shared/athlete/perks.js';
import Arm from './Arm.js';
import { BITE, CLINK_KICK, REFILL, WASP, nuisance } from './nuisances.js';
import { FINALE } from './timing.js';
import { LINES, TRICKS } from './tricks.js';
import { drawTrickEffects } from './effects.js';
import { hasMass } from './figure.js';
import { drawFigureAndMass, drawFinale, drawLevelPost, drawSet, drawSnail } from './scene.js';
import { drawDog, drawNeighbour, drawReferee, drawWaitress, drawWasp } from './visitors.js';
import { drawSausage, drawTelemetry } from './hud.js';
import * as sounds from './sounds.js';

export const BREATH = { every: 6, first: 2, relief: 0.10, hasty: 0.35, seconds: 1.0 };
const BEATS = 2;            // of the song in a second, so that the tent can count along
const SWAY_FOR = 8;         // seconds of high spirits
const HUSH_FROM = 21;       // then the tent holds its breath...
const COUNT_FROM = 25;      // ...and at last it counts every second out loud
const SMASH_AT = { x: 196, y: 168 };

/**
 * Mass Lift: a full Masskrug on a stretched arm, for as long as it goes.
 * - [A] lifts, letting go sinks; on the cord it costs the least strength (Arm.js)
 * - [B] is a breath: strength back, and whoever is a nuisance is blown away (nuisances.js)
 * - The tent starts with a song and gets quieter and quieter; it ends with a crash, and the
 *   last line of the song: "... oder i fall um!"
 */
export default class MassLiftRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.best = context.best ?? null;       // { value, name }: the longest hold tonight
        this.record = context.record ?? null;   // the world record in seconds
        this.random = context.random ?? Math.random;
        this.time = 0;          // since the rules card: drives the animations
        this.started = false;
        this.served = null;     // when the waitress set off with the Mass
        this.handed = false;    // it is in the hand
        this.raised = null;     // when the arm began to come up
        this.finishedFor = null;
        this.elapsed = 0;
        this.tent = new Festzelt({ player: this.player, early: this.early });
        this.tent.hum.start(this.synth);

        this.arm = new Arm({ promille: this.player.promille || 0, random: this.random });
        this.lifting = false;
        this.touched = false;   // have they found the button?
        this.power = 1;         // as the sausage shows it, a little behind
        this.cooldown = BREATH.first;
        this.breath = null;     // { age, good }
        this.breaths = 0;
        this.spills = 0;
        this.shock = 0;         // s of a face full of beer
        this.card = null;       // age of the yellow card
        this.flashB = 0;

        // The Mass itself: how full, and what is going on in and on it
        this.mass = { level: 1, wave: 0.2, phase: 0, foam: 0, heart: 0, kissed: false, snow: 0 };

        this.visitors = [];     // who is here right now, see nuisances.js
        this.nextVisitor = 0;

        // The player's trick (tricks.js): what it does, and what it did this turn
        this.perk = perkIdOf(this.player);
        this.trick = TRICKS[this.perk] ?? {};
        this.played = {};
        this.effect = null;
        this.effectAge = 0;
        this.effectFor = 0;
        this.shown = 0;         // how many of the trick's moments have begun
        this.hiccupAt = null;
        this.lineUntil = 0;
        this.hearts = [];
        if (this.trick.weight) this.arm.weight += this.trick.weight;

        this.heartTimer = 0;
        this.done = new Set();  // moments of the finale that are over
    }

    /** 1.0 to 4.0 in the first ten seconds, then 0.2 a second, 10.0 from 40 s on. */
    static scoreForTime(time) {
        const raw = time < 10 ? 1 + time * 0.3 : 4 + (time - 10) * 0.2;
        return Math.round(Math.max(1, Math.min(10, raw)) * 10) / 10;
    }

    get finale() { return FINALE.seconds; }

    /** The sign that counts in hangs higher here: the waitress should be seen. */
    get signY() { return 36; }

    get running() { return this.started && this.finishedFor === null; }

    get asleep() { return this.effect === 'nap'; }

    get alarmed() { return this.running && (this.arm.height < -0.8 || this.shock > 0 || this.arm.burn > 0.85); }

    /** Did the clock just pass `second`? */
    crossed(second, dt) { return this.elapsed >= second && this.elapsed - dt < second; }

    visitor(kind) { return this.visitors.find((one) => one.kind === kind && !one.gone); }

    // --- Every frame ----------------------------------------------------------

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        const { arm, mass } = this;
        for (const timer of ['shock', 'flashB']) this[timer] = Math.max(0, this[timer] - dt * (timer === 'flashB' ? 4 : 1));
        if (this.card !== null && (this.card += dt) > 1.5) this.card = null;
        if (this.breath && (this.breath.age += dt) > BREATH.seconds) this.breath = null;
        if (this.effect && (this.effectAge += dt) > this.effectFor) this.effect = null;
        this.hearts = this.hearts.filter((h) => this.time - h.born < 1.6);
        this.power += (1 - arm.burn - this.power) * Math.min(1, dt * 7);

        const stir = Math.min(1.6, 0.12 + Math.abs(arm.speed) * 0.5 + arm.tremor * 0.07);
        mass.wave += (stir - mass.wave) * Math.min(1, dt * 6);
        mass.phase += dt * (5 + mass.wave * 5);
        if (!this.handed && hasMass(this)) {
            this.handed = true;
            sounds.playClunk(this.synth);
            mass.wave = 1.2;
        }
        mass.foam = Math.max(0, mass.foam - dt * 0.7);
        mass.heart = Math.max(0, mass.heart - dt);

        this.visitors.forEach((one) => { one.age += dt; });
        this.visitors = this.visitors.filter((one) => one.age < one.seconds);

        const player = this.musicPlayer;
        const song = player?.isPlaying ? player : null;
        const beat = song?.getCurrentBeat() ?? null;
        const swaying = this.finishedFor !== null ? this.finishedFor > FINALE.party : this.elapsed < SWAY_FOR;
        this.tent.update(dt, {
            heat: this.heat(),
            notes: song ? song.getNotes() : sounds.lastLineNotes(this.finishedFor === null ? -1 : this.finishedFor - FINALE.sing),
            beat: swaying && (this.finishedFor !== null || !this.tent.act) ? beat : null
        });
        if (this.running) this.perspire(dt);
    }

    /** How loud and lively the tent is: this event gets quieter the longer it lasts. */
    heat() {
        if (!this.started) return 0.14;
        if (this.finishedFor !== null) return this.finishedFor < FINALE.smash ? 0 : 1;
        return Math.max(0.03, 0.5 - this.elapsed * 0.022);
    }

    /** Sweat, and steam when there is not much left. */
    perspire(dt) {
        const { burn } = this.arm;
        if (burn > 0.3 && this.random() < dt * (2 + burn * 12)) {
            const side = this.random() < 0.5 ? -1 : 1;
            this.particles.add(() => ({
                x: 139 + side * 9, y: 104 + this.random() * 6, vx: side * (12 + this.random() * 26), vy: -18 - this.random() * 22,
                gravity: 150, size: this.random() > 0.7 ? 2 : 1, life: 0.5, color: [3, 6, 7]
            }));
        }
        if (burn > 0.75 && this.random() < dt * 9) {
            this.particles.add(() => ({
                x: 134 + this.random() * 10, y: 92, vx: (this.random() - 0.5) * 8, vy: -16, gravity: -8,
                size: 2, life: 0.6, color: [6, 6, 6]
            }));
        }
    }

    // --- Before it starts -------------------------------------------------------

    countIn(step) {
        this.tent.pulse();
        if (step === 0) this.serve();
        else if (step === 2) {
            this.raised = this.time;
            sounds.playCreak(this.synth);
        }
    }

    /** Here comes the waitress, unless she has been here already. */
    serve() { this.served ??= this.time; }

    takeHold() {
        this.serve();
        playFooting(this.synth, getLook(this.player?.look), 'shoulders');
        this.tent.react('toast', 1.2);
        voices.playOvation(this.synth, 0.25);
    }

    get hold() { return this.anchors?.fist ?? null; }

    begin() {
        this.started = true;
        this.served ??= this.time - 1;
        this.raised ??= this.time - 1;
        this.mass.wave = 1;
        this.say('HOLD IT!', 0.9);
        this.lineUntil = this.time + 0.9;
        this.tent.react('toast', 0.9);
        this.playSong();
    }

    /** The band, from where the clock is: also after a pause and after a nap. */
    playSong() {
        const track = this.musicPlayer?.getTrack?.('mass_lift');
        if (track) this.musicPlayer.playTrack(track, 0, { startAtBeat: sounds.songBeat(track, this.elapsed * BEATS) });
    }

    // --- The turn ---------------------------------------------------------------

    play(dt, input) {
        this.elapsed += dt;
        this.cooldown = Math.max(0, this.cooldown - dt);
        if (this.musicPlayer && !this.musicPlayer.isPlaying && !this.asleep) this.playSong();

        this.lifting = input.isPressed('BUTTON_A');
        this.touched ||= this.lifting;
        if (!this.touched && this.crossed(0.8, dt)) this.announce('HOLD [A] TO LIFT!', 2.5);
        if (input.isJustPressed('BUTTON_B') && !this.asleep) this.breathe();

        this.receiveVisitors();
        this.playTrick(dt);
        this.keepTime(dt);

        const event = this.arm.update(dt, this.lifting);
        if (event === 'spill') this.spill();
        if (event !== 'down') return false;
        if (this.perk === 'lucky' && !this.played.lucky) {
            this.rescue();
            return false;
        }
        return this.drop();
    }

    /** What the clock brings by itself: the heart, the counting, and the times worth beating. */
    keepTime(dt) {
        const { burn } = this.arm;
        this.heartTimer -= dt;
        if (burn > 0.25 && this.heartTimer <= 0 && !this.asleep) {
            this.heartTimer = 0.95 - burn * 0.5;
            sounds.playHeart(this.synth, 0.05 + burn * 0.10);
        }
        if (this.elapsed < SWAY_FOR && this.crossed(Math.ceil(this.elapsed - dt), dt)) this.tent.pulse();
        if (this.elapsed >= HUSH_FROM && !this.tent.act) this.tent.react('breath', Infinity);

        const second = Math.floor(this.elapsed);
        if (second >= COUNT_FROM && this.crossed(second, dt) && (!this.tent.act || this.tent.act === 'breath')) {
            this.tent.react('count', 0.4, `${second}!`);
            this.tent.pulse();
            voices.playCount(this.synth, second - COUNT_FROM);
        }

        if (this.best && this.crossed(this.best.value, dt)) this.overtake(`${this.best.name} IS BEATEN!`, 'polite');
        if (this.record && this.crossed(this.record, dt)) {
            this.overtake('WORLD RECORD!', 'toast');
            this.particles.confetti(30);
        }
    }

    overtake(text, act) {
        this.announce(text, 1.4);
        this.tent.react(act, 1.3, act === 'toast' ? 'REKORD!' : 'JAWOLL!');
        sounds.playOvertake(this.synth, act === 'toast');
    }

    /** On the board, and nothing less important over it for as long. */
    announce(text, seconds) {
        this.say(text, seconds);
        this.lineUntil = this.time + seconds;
    }

    /** Small talk: only if nothing important is up there. */
    remark(text, seconds) {
        if (this.time >= this.lineUntil) this.say(text, seconds);
    }

    breathe() {
        this.flashB = 1;
        if (this.cooldown > 0) {
            sounds.playWheeze(this.synth);
            return;
        }
        const good = this.arm.steady;
        this.cooldown = BREATH.every;
        this.breaths++;
        this.breath = { age: 0, good };
        this.arm.breathe(BREATH.relief * (good ? 1 : BREATH.hasty) * (this.trick.breath ?? 1));
        sounds.playBreath(this.synth, good);
        this.remark(good ? 'DEEP BREATH!' : 'TOO HASTY!', 0.7);
        for (let i = 0; i < 12; i++) {
            this.particles.add(() => ({
                x: 148, y: 116, vx: 30 + this.random() * 60, vy: (this.random() - 0.6) * 22, gravity: -10,
                size: i % 3 ? 2 : 3, life: 0.35 + this.random() * 0.3, color: [7, 7, 7]
            }));
        }
        this.blowAway();
        if (this.perk === 'liver') this.letOffSteam();
    }

    /** Wasp and dog do not like it at all. */
    blowAway() {
        const wasp = this.visitor('wasp');
        const dog = this.visitor('dog');
        if (wasp && wasp.age > 0.5) {
            wasp.gone = wasp.age;
            wasp.done = true;
            this.arm.shakes = this.arm.shakes.filter((shake) => shake !== wasp.shake);
            this.announce('GONE WITH THE WIND!', 0.9);
        }
        if (dog && !dog.done && dog.age > 0.5) {
            dog.gone = dog.age;
            dog.done = true;
            sounds.playYelp(this.synth);
            this.announce('SHOO, WALDI!', 0.9);
        }
    }

    receiveVisitors() {
        for (let next = nuisance(this.nextVisitor); next.at <= this.elapsed; next = nuisance(this.nextVisitor)) {
            this.visitors.push({ ...next, age: this.elapsed - next.at, done: false, gone: null });
            this.nextVisitor++;
            this.greet(next.kind);
        }
        for (const one of this.visitors) {
            if (one.done || this.elapsed < one.at + one.hits) continue;
            one.done = true;
            this.suffer(one);
        }
    }

    /** They announce themselves. */
    greet(kind) {
        if (kind === 'neighbour') {
            this.tent.call('PROST, MATE!', 1.4);
            voices.playProst(this.synth);
        } else if (kind === 'wasp') {
            sounds.playBuzz(this.synth, 3.4);
            this.remark('A WASP! STAY CALM!', 1.2);
        } else if (kind === 'dog') {
            sounds.playBark(this.synth);
            this.announce('BLOW HIM AWAY! [B]', 2.0);
            this.tent.call('WALDI! NO!', 1.6);
        } else {
            this.tent.call('REFILL!', 1.2);
            sounds.playSteps(this.synth);
        }
    }

    /** They do what they came for. */
    suffer(one) {
        const { arm, mass } = this;
        if (one.kind === 'neighbour') {
            arm.kick(CLINK_KICK);
            mass.wave = 1.6;
            this.shakeTimer = 0.12;
            sounds.playHardClink(this.synth);
            this.splash(8, { x: 188, y: 118, up: 46 });
        } else if (one.kind === 'wasp') {
            arm.shake(WASP.seconds, WASP.shake);
            one.shake = arm.shakes.at(-1);
        } else if (one.kind === 'dog') {
            arm.burn = Math.min(1, arm.burn + BITE);
            sounds.playBite(this.synth);
            this.announce('HE GOT A PIECE!', 0.9);
        } else {
            arm.weight += REFILL.weight;
            arm.shake(REFILL.seconds, 1.3);
            mass.level = 1;
            mass.foam = 1.4;
            mass.wave = 1.4;
            sounds.playPour(this.synth);
            this.remark('IT IS ON THE HOUSE!', 1.0);
        }
    }

    splash(count, { x, y, up }) {
        for (let i = 0; i < count; i++) {
            this.particles.add(() => ({
                x: x + (this.random() - 0.5) * 16, y, vx: (this.random() - 0.5) * 60, vy: -up * (0.5 + this.random() * 0.7),
                gravity: 170, size: i % 3 === 0 ? 2 : 1, life: 0.5 + this.random() * 0.3, color: i % 2 ? poured([7, 6, 1]) : [7, 7, 7]
            }));
        }
    }

    spill() {
        this.spills++;
        this.shock = 0.5;
        this.card = 0;
        this.mass.level = Math.max(0.55, this.mass.level - 0.09);
        this.mass.wave = 1.6;
        this.splash(16, { x: 190, y: 116 - this.arm.height * 14, up: 70 });
        sounds.playSpill(this.synth);
        this.announce(['OVER THE RIM!', 'THAT WAS GOOD BEER!', 'YELLOW CARD!'][this.spills % 3], 0.9);
        if (!this.tent.act || this.tent.act === 'breath') this.tent.react('groan', 0.6, 'OHA!');
    }

    // --- The tricks ---------------------------------------------------------------

    show(effect, seconds) {
        this.effect = effect;
        this.effectAge = 0;
        this.effectFor = seconds;
    }

    /** The moment belongs to this very figure: its own line. */
    boast() {
        this.announce(LINES[this.player.look] ?? 'WATCH THIS!', 1.4);
    }

    playTrick(dt) {
        const { trick, perk } = this;
        const at = (second) => this.crossed(second, dt);
        if (perk === 'regular' && at(trick.at)) {
            this.show('toast', 2.4);
            this.boast();
            trickSounds.playClink(this.synth, 0.25);
            this.tent.react('toast', 1.8, `PROST, ${this.player.name ?? ''}!`);
        } else if (perk === 'charmer' && at(trick.at)) this.blowKiss();
        else if (perk === 'turbo') this.sip(at);
        else if (perk === 'fart') {
            for (const second of trick.at) {
                if (at(second - 0.5)) {
                    this.show('press', 0.5);
                    sounds.playStrain(this.synth);
                } else if (at(second)) this.fart();
            }
        } else if (perk === 'sleeper') this.sleep(at);
        else if (perk === 'yodel') this.yodel(at);
    }

    blowKiss() {
        this.show('kiss', 2.4);
        this.boast();
        this.mass.heart = 4;
        this.mass.kissed = this.player.look === 'zenzi';
        trickSounds.playSmooch(this.synth, 0.15);
        this.tent.react('swoon', 2.2, '*SIGH*');
        for (let i = 0; i < 9; i++) this.hearts.push({ x: 122 - (i * 13) % 80, y: 118 + (i * 7) % 16, born: this.time + 0.55 + i * 0.09 });
    }

    /** The neck goes out, the beer goes down, and then come the hiccups. */
    sip(at) {
        const { trick } = this;
        if (at(trick.at)) {
            this.show('slurp', 1.4);
            this.boast();
            sounds.playStretch(this.synth);
        } else if (at(trick.at + 0.5)) {
            this.played.turbo = 1;
            this.arm.weight -= trick.sip;
            this.mass.level = Math.max(0.5, this.mass.level - 0.16);
            trickSounds.playDrain(this.synth);
            this.tent.react('gasp', 0.9, 'HEY! NO SIPS!');
        } else if (at(trick.at + 1.5)) this.arm.shake(trick.hiccups, trick.shake);
        for (let i = 0; i < 4; i++) {
            if (!at(trick.at + 1.7 + i * 1.2)) continue;
            this.hiccupAt = this.time;
            this.mass.wave = 1.4;
            trickSounds.playHic(this.synth);
        }
    }

    fart() {
        const { trick } = this;
        this.played.fart = (this.played.fart ?? 0) + 1;
        this.arm.kick(trick.push);
        this.arm.lighten(trick.light, 0.6);
        this.show('jet', 1.9);
        this.shakeTimer = 0.3;
        this.mass.wave = 1.3;
        if (this.played.fart === 1) this.boast();
        trickSounds.playFart(this.synth);
        sounds.playJet(this.synth);
        voices.playYuck(this.synth);
        this.tent.react('nose', 1.7, 'EEEWW!');
        for (let i = 0; i < 26; i++) {
            const side = i % 2 ? 1 : -1;
            this.particles.push({
                x: 140 + side * this.random() * 8, y: 160 + this.random() * 8, vx: side * (14 + this.random() * 60), vy: -2 - this.random() * 14,
                gravity: -14, size: i % 3 ? 3 : 2, life: 0.6 + this.random() * 0.8, color: [[2, 5, 1], [4, 6, 2], [5, 5, 1]][i % 3]
            });
        }
    }

    /** "Stille, stille, kein Geräusch gemacht": the song of the event is a lullaby, really. */
    sleep(at) {
        const { trick } = this;
        if (at(trick.at - 0.9)) {
            this.show('yawn', 0.9);
            this.announce('*YAAAWN*', 0.8);
            sounds.playYawn(this.synth);
        } else if (at(trick.at)) {
            this.played.sleeper = 1;
            this.show('nap', trick.nap);
            this.arm.lockedFor = trick.nap;
            this.musicPlayer?.stop();
            sounds.playLullaby(this.synth);
            trickSounds.playSnore(this.synth, 0.4);
            voices.playHush(this.synth);
            this.announce('SHHH! THE ARM IS LOCKED.', trick.nap);
            this.tent.react('hush', trick.nap, 'PSSSST!');
        } else if (at(trick.at + trick.nap)) {
            this.effect = null;
            this.arm.kick(trick.jerk);
            this.show('wake', 0.9);
            this.boast();
            sounds.playPop(this.synth);
            this.tent.react('polite', 0.8);
        }
    }

    yodel(at) {
        const { trick } = this;
        if (at(trick.at)) {
            this.played.yodel = 1;
            this.arm.shake(trick.seconds, trick.shake);
            this.arm.slowBurn = { left: trick.seconds, factor: trick.burn };
            this.show('yodel', trick.seconds);
            this.boast();
            this.tent.react('pogo', 2.0, 'HOLLADIO!');
            voices.playOvation(this.synth, 0.35, 0.8);
        }
        for (const later of [0, 2.4, 4.8]) if (at(trick.at + later)) sounds.playYodelEcho(this.synth);
        if (this.effect === 'yodel' && this.player.look === 'mitzi') this.mass.snow = Math.min(1, this.effectAge / 3);
    }

    /** The guardian angel sat on the mug all the time. Now it has to work. */
    rescue() {
        this.played.lucky = 1;
        this.arm.rescue();
        this.arm.weight -= this.trick.weight;
        this.show('rescue', 1.8);
        this.boast();
        this.mass.wave = 1.4;
        trickSounds.playAngel(this.synth);
        this.tent.react('gasp', 1.2, 'A MIRACLE!');
    }

    letOffSteam() {
        this.show('steam', 1.2);
        sounds.playSteam(this.synth);
        if (this.breaths === 1) {
            this.boast();
            trickSounds.playClang(this.synth, 0.1);
            this.tent.react('jolt', 0.4);
        }
    }

    // --- The end ------------------------------------------------------------------

    drop() {
        this.finishedFor = 0;
        this.effect = null;
        this.breath = null;
        this.lifting = false;
        this.musicPlayer?.stop();
        this.tent.react('gasp', FINALE.sing);
        sounds.playFall(this.synth);
        return true;
    }

    get triumph() { return MassLiftRun.scoreForTime(this.elapsed) >= 8; }

    /** Runs `moment` once, as soon as the finale has got that far. */
    once(name, moment) {
        if (this.done.has(name) || this.finishedFor < FINALE[name]) return;
        this.done.add(name);
        moment();
    }

    celebrate(_dt, time) {
        this.finishedFor = time;
        this.once('smash', () => this.smash());
        this.once('sing', () => sounds.playLastLine(this.synth));
        const syllable = sounds.syllableAt(time - FINALE.sing);
        if (syllable && syllable !== this.sung) {
            this.sung = syllable;
            this.tent.react('count', 0.5, syllable);
            this.tent.pulse();
        }
        this.once('um', () => {
            if (this.triumph) {
                this.particles.confetti(46);
                return;
            }
            sounds.playThud(this.synth, 0.28);
            this.shakeTimer = 0.45;
        });
        this.once('party', () => this.startParty());
    }

    smash() {
        this.shakeTimer = 0.3;
        sounds.playSmash(this.synth);
        for (let i = 0; i < 34; i++) {
            const glass = i % 3 === 0;
            this.particles.push({
                x: SMASH_AT.x + (this.random() - 0.5) * 18, y: SMASH_AT.y - 4, vx: (this.random() - 0.5) * 150, vy: -50 - this.random() * 120,
                gravity: 330, size: glass ? 3 : i % 2 + 1, life: 0.5 + this.random() * 0.6, color: glass ? [5, 6, 7] : i % 2 ? poured([7, 6, 1]) : [7, 7, 7]
            });
        }
    }

    startParty() {
        const score = MassLiftRun.scoreForTime(this.elapsed);
        const [act, call, power] = score >= 9.5 ? ['party', 'LEGEND!!', 1]
            : score >= 8 ? ['party', 'BRAVO!!', 0.8]
                : score >= 6 ? ['polite', 'NOT BAD!', 0.4] : ['polite', 'WELL... PROST!', 0.15];
        this.tent.react(act, Infinity);
        this.tent.call(call, 3);
        voices.playOvation(this.synth, power);
    }

    outcome() {
        const value = Math.round(this.elapsed * 100) / 100;
        const score = MassLiftRun.scoreForTime(value);
        let rating = 'NOODLE ARM!';
        if (score >= 9.5) rating = 'ARM OF STEEL!';
        else if (score >= 8.0) rating = 'ROCK STEADY!';
        else if (score >= 6.0) rating = 'SOLID GRIP!';
        return {
            value, score, mistakes: this.spills, rating,
            details: `SPILLS:${this.spills}  BREATHS:${this.breaths}`,
            tricks: { ...this.played }
        };
    }

    /** The pause menu is open: silence. The next frame of play brings the song back. */
    onPause() {
        super.onPause();
        this.tent.hum.setHeat(0);
        if (this.running) this.musicPlayer?.stop();
    }

    destroy() {
        this.tent.hum.stop();
        if (this.musicPlayer?.currentTrackId === 'mass_lift') this.musicPlayer.stop();
    }

    controls() {
        const ready = this.cooldown <= 0 && !this.asleep;
        return {
            mode: 'split',
            labels: { a: this.asleep ? 'SHH' : 'LIFT', start: '—', b: ready ? 'BREATHE' : this.asleep ? 'SHH' : 'WAIT', aDim: this.asleep, startDim: true, bDim: !ready }
        };
    }

    render(ctx) {
        // whoever is on the stage is not at the tables at the same time
        this.tent.absent = this.visitors.some(({ kind }) => kind === 'dog') ? ['waitress', 'dog'] : ['waitress'];
        this.withShake(ctx, () => {
            this.tent.drawBack(ctx);
            drawSet(ctx);
            drawWaitress(ctx, this);
            if (this.finishedFor === null) drawFigureAndMass(ctx, this);
            else drawFinale(ctx, this);
            drawTrickEffects(ctx, this);
            drawNeighbour(ctx, this);
            drawReferee(ctx, this);
            this.tent.drawFront(ctx);
            this.particles.draw(ctx);
            drawWasp(ctx, this);
            drawLevelPost(ctx, this);
        });

        drawTelemetry(ctx, this);
        if (this.warmUp) return; // nothing to press yet
        const mobile = this.isMobile();
        drawActionButtons(ctx, {
            lit: {
                a: this.running && !this.asleep && this.arm.height + this.arm.speed * 0.2 < -0.1,
                b: this.running && !this.asleep && this.cooldown <= 0
            },
            locked: this.asleep,
            lockedLabel: 'SHH',
            flashA: this.lifting ? 1 : 0,
            flashB: this.flashB,
            subs: mobile ? ['HOLD: LIFT', 'BREATHE'] : ['[A] LIFT', '[D] BREATHE'],
            waiting: this.running ? this.cooldown / BREATH.every : 0,
            mobile
        });
        if (this.finishedFor === null) {
            drawSausage(ctx, this);
            drawSnail(ctx, this);
        }
        drawDog(ctx, this);
    }
}
