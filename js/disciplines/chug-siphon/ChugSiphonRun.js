import DisciplineRun from '../DisciplineRun.js';
import Festzelt from '../../shared/tent/Festzelt.js';
import * as voices from '../../shared/tent/tentSounds.js';
import { drawActionButtons } from '../../shared/Hud.js';
import { playFooting } from '../../shared/athlete/footing.js';
import { getLook } from '../../shared/athlete/looks.js';
import { perkIdOf } from '../../shared/athlete/perks.js';
import { bodyAt } from '../../shared/promille.js';
import { LINES, SHOWERS, TRICKS } from './tricks.js';
import { drawTrickEffects, tintOf } from './effects.js';
import { LEAVES_AT, drawKarl, drawLeap } from './karl.js';
import { drawScaffold, drawFunnelAndHose, drawChugger, drawBurpBubble } from './scene.js';
import { drawTelemetry, drawSwallowBar } from './hud.js';
import * as sounds from './sounds.js';
import * as trickSounds from '../../shared/trickSounds.js';

/** s of a swallow by the beats of its note: first the red part, then the green one. */
const SWALLOWS = { 1: [0.21, 0.17], 3: [0.43, 0.19], 4: [0.52, 0.2] };
const BUBBLE = [0.62, 0.25];
const HURRY = 0.12;         // so much shorter are the red parts at the end of the song than at its start
const MOUTHFUL = { 1: 1, 3: 1.55, 4: 1.8 }; // a long note is a big gulp
const FLOW = 14;            // gulps in the green until it cannot run any better
const RUSH = 1.25;          // percent of the beer to a tap by then
const HICCUP = 0.35;        // s lost for tapping the same side twice in the rush
const QUICKEST = 0.065;     // s between two taps that count: thumbs, not a loose contact

/**
 * Chug Siphon: 1.5 litres through a funnel, against the clock.
 * - Two buttons in turn; wait while the bar is red, tap when it is green
 * - Every gulp plays the next note of the title waltz and is as long as that note. Gulp after gulp
 *   in the green gets the beer flowing; the band moves with it, and the tent claps, chants and
 *   groans along (shared/tent/Festzelt.js)
 * - Two air bubbles want patience, and when Karl leaves the funnel the rest goes down in one rush
 * - The belly grows, the burp at the end clears the room, and the Tusch brings it back
 */
export default class ChugSiphonRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.time = 0;          // since the rules card: drives the animations
        this.started = false;
        this.tookHold = null;   // when they walked up to the hose; null: they were there all along
        this.finishedFor = null; // seconds since the funnel ran dry
        this.tent = new Festzelt({ player: this.player, early: this.early });
        this.tent.hum.start(this.synth);
        this.tuneStep = 0;      // the note of the waltz the next gulp plays
        this.lastGulp = null;   // { step, at, perfect } for the band
        this.partyStarted = false;
        this.lineUntil = 0;

        // The player's trick (tricks.js): what it does, and what it did this turn
        this.perk = perkIdOf(this.player);
        this.trick = TRICKS[this.perk] ?? {};
        this.body = bodyAt(this.player.promille); // a rematch is not played sober
        this.played = {};
        this.napTimer = 0;
        this.sipTimer = 0;
        this.effect = null;
        this.effectTimer = 0;
        this.effectDuration = 0;
        this.flourished = false; // the toast, the sigh or the clang: once a turn, only for show
        this.hearts = [];

        // Liquid & wave physics. 100 is the 1.5 l everybody gets; a trick may cost more.
        this.maxLiquid = 100 * (1 + (this.trick.liters ?? 0) / 1.5);
        this.liquid = this.maxLiquid;
        this.displayLiquid = this.maxLiquid;
        this.waveEnergy = 0.15;
        this.wavePhase = 0;
        this.waveDir = 1;
        this.elapsed = 0;
        this.flowRate = 0;
        this.expectedButton = 'BUTTON_A';

        // The swallow that is going on
        this.swallowTimer = 0;
        this.swallowDuration = 0.38;
        this.holdRatio = 0.55;
        this.readyTickPlayed = true;
        this.isBubbleSwallow = false;

        // The last mouthfuls
        this.rush = null;       // taps since Karl has left; null before that
        this.rushedAt = -1;
        this.hiccup = 0;

        // Two air bubbles, in the same places for everybody
        this.bubbleTriggers = [36, 62];
        this.triggeredBubbles = 0;
        this.bubbleWarnTimer = 0;
        this.funnelShake = 0;

        // Stats & feedback
        this.gulpCount = 0;
        this.combo = 0;
        this.perfectCount = 0;
        this.chokeCount = 0;
        this.chokeTimer = 0;
        this.throatBob = 0;
        this.heartbeatTimer = 0;
        this.perfectFlash = 0;
        this.hosePulses = [];
        this.flashA = 0;
        this.flashB = 0;

        this.karlLeft = null; // when Karl moved out of the funnel

        // Finish burp animation state
        this.burpRumblePlayed = false;
        this.burpSfxPlayed = false;

        this.bubbles = Array.from({ length: 12 }, () => ({
            x: -24 + Math.random() * 48,
            y: Math.random(),
            speed: 0.22 + Math.random() * 0.40
        }));
    }

    /**
     * Base score for a run time: 10.0 up to 8 s, then -0.6 per second, from 12 s on only -0.35, and
     * never below 1.0: whoever does it for the first time has enough to cough about.
     * A flawless machine needs 6.8 s, so the 10.0 is for whoever has the song in their throat.
     */
    static scoreForTime(time) {
        const raw = 10.0 - Math.max(0, Math.min(4, time - 8)) * 0.6 - Math.max(0, time - 12) * 0.35;
        return Math.round(Math.max(1.0, raw) * 10) / 10;
    }

    get running() {
        return this.started && this.finishedFor === null;
    }

    get alarmed() {
        return this.chokeTimer > 0 || this.bubbleWarnTimer > 0 || this.napTimer > 0;
    }

    getDrunkProgress() {
        return Math.max(0, Math.min(1, 1 - this.liquid / this.maxLiquid));
    }

    getSwallowProgress() {
        if (this.swallowTimer <= 0 || this.swallowDuration <= 0) return 1;
        return Math.max(0, Math.min(1, 1 - this.swallowTimer / this.swallowDuration));
    }

    isSwallowLocked() {
        return (
            this.running &&
            this.chokeTimer <= 0 &&
            this.swallowTimer > 0 &&
            this.getSwallowProgress() < this.holdRatio
        );
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        if (this.funnelShake > 0) this.funnelShake = Math.max(0, this.funnelShake - dt);
        if (this.bubbleWarnTimer > 0) this.bubbleWarnTimer = Math.max(0, this.bubbleWarnTimer - dt);
        if (this.throatBob > 0) this.throatBob = Math.max(0, this.throatBob - dt * 3.0);
        if (this.perfectFlash > 0) this.perfectFlash = Math.max(0, this.perfectFlash - dt * 3.5);
        if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 4);
        if (this.flashB > 0) this.flashB = Math.max(0, this.flashB - dt * 4);
        if (this.effectTimer > 0) {
            this.effectTimer = Math.max(0, this.effectTimer - dt);
            if (this.effectTimer === 0) this.effect = null;
        }
        this.hearts = this.hearts.filter((h) => this.time - h.born < 1.4);
        const song = this.finishedFor !== null && this.musicPlayer?.isPlaying ? this.musicPlayer : null;
        this.tent.update(dt, {
            heat: this.heat(),
            notes: song ? song.getNotes() : this.bandNotes(),
            beat: song ? song.getCurrentBeat() : null
        });

        // Smooth beer surface catch-up & lively damped wave physics
        this.displayLiquid += (this.liquid - this.displayLiquid) * Math.min(1, dt * 8.5);
        if (this.karlLeft === null && this.liquid / this.maxLiquid <= LEAVES_AT) {
            this.karlLeft = this.time;
            sounds.playLeap(this.synth);
        }
        this.wavePhase += dt * (4.5 + this.waveEnergy * 5.2) * this.waveDir;
        this.waveEnergy = Math.max(0.08, this.waveEnergy - dt * 1.45);

        this.bubbles.forEach(b => {
            b.y += b.speed * dt * (this.bubbleWarnTimer > 0 ? 2.6 : 1.0);
            if (b.y > 1) {
                b.y = 0;
                b.x = -24 + Math.random() * 48;
            }
        });
        this.hosePulses.forEach(p => { p.t += dt * (p.isAir ? 2.1 : 3.2); });
        this.hosePulses = this.hosePulses.filter(p => p.t < 1.0);
    }

    /** Up to the hose, and the tent has liked what it saw. */
    takeHold() {
        this.tookHold = this.time;
        playFooting(this.synth, getLook(this.player?.look), 'mouth');
        this.tent.react('toast', 1.2);
        voices.playOvation(this.synth, 0.25);
    }

    get hold() { return { x: 176, y: 111 }; }

    /** The tent counts in: "Oans, zwoa, drei" ... */
    countIn(_step) {
        this.tent.pulse();
        this.waveEnergy = Math.max(this.waveEnergy, 0.4);
    }

    begin() { // ... "g'suffa!"
        this.started = true;
        this.waveEnergy = 0.7;
        this.say("G'SUFFA!!", 0.7);
        this.tent.react('toast', 0.9);
    }

    /** How excited the tent is, 0..1. */
    heat() {
        if (!this.started) return 0.14;
        if (this.finishedFor !== null) return 1;
        if (this.chokeTimer > 0) return 0.1;
        return Math.min(1, 0.14 + this.combo * 0.06 + this.getDrunkProgress() * 0.35);
    }

    /** What the band plays: the note of the last gulp, or the fanfare after the burp. */
    bandNotes() {
        if (this.finishedFor !== null) return sounds.fanfareNotes(this.finishedFor - 0.35);
        if (!this.lastGulp) return null;
        const { step, at, perfect, rush } = this.lastGulp;
        return sounds.gulpNotes(step, this.time - at, perfect, rush);
    }

    play(dt, input) {
        this.elapsed += dt;
        const pct = this.getDrunkProgress() * 100;

        // Rising adrenaline heartbeat kick after 35% consumed
        if (pct >= 35 && this.chokeTimer <= 0) {
            const hbInterval = pct >= 70 ? 0.48 : 0.72;
            this.heartbeatTimer += dt;
            if (this.heartbeatTimer >= hbInterval) {
                this.heartbeatTimer -= hbInterval;
                sounds.playHeartbeat(this.synth, pct >= 70 ? 0.13 : 0.08);
            }
        }

        // Choking recovery penalty
        if (this.chokeTimer > 0) {
            this.chokeTimer = Math.max(0, this.chokeTimer - dt);
            this.flowRate = 0;
            this.swallowTimer = 0;
            if (Math.random() < dt * 18) {
                this.spawnSprayParticle(158, 118, Math.random() > 0.5 ? 1 : -1);
            }
            return false;
        }

        if (this.napTimer > 0) return this.sleep(dt, input);

        // Update active swallow timer & audible ready tick
        if (this.swallowTimer > 0) {
            this.swallowTimer = Math.max(0, this.swallowTimer - dt);
            if (!this.readyTickPlayed && this.getSwallowProgress() >= this.holdRatio) {
                this.readyTickPlayed = true;
                sounds.playReadyTick(this.synth);
            }
        }

        // Continuous smooth flow momentum (gentle decay matching calmer pace)
        this.liquid = Math.max(0, this.liquid - this.flowRate * dt);
        this.flowRate = Math.max(0, this.flowRate - 12 * dt);
        if (this.liquid <= 0) return this.runDry();

        const justA = input.isJustPressed('BUTTON_A');
        const justB = input.isJustPressed('BUTTON_B');
        if (justA) this.flashA = 1;
        if (justB) this.flashB = 1;
        if (this.rush !== null) return this.gulpDown(dt, justA, justB);

        if (justA && justB) {
            this.triggerChoke('BOTH KEYS!');
            return false;
        }
        if (justA || justB) return this.press(justA ? 'BUTTON_A' : 'BUTTON_B');
        return false;
    }

    /** One clean press; returns true when it empties the funnel. */
    press(pressed) {
        // 1. Pressing ANY button while still swallowing in the red = CHOKE!
        if (this.swallowTimer > 0 && this.getSwallowProgress() < this.holdRatio) {
            this.triggerChoke(this.isBubbleSwallow ? 'BURP-CHOKE!' : 'TOO EARLY! COUGH!');
            return false;
        }

        // 2. Same button twice = CHOKE!
        if (pressed !== this.expectedButton) {
            this.triggerChoke('WRONG KEY! COUGH!');
            return false;
        }

        // 3. Clean gulp: in the green the beer keeps flowing, too late and it has to start again
        const hitPerfect = this.swallowTimer > 0 && this.getSwallowProgress() >= this.holdRatio;
        const prevBubble = this.isBubbleSwallow;

        this.expectedButton = pressed === 'BUTTON_A' ? 'BUTTON_B' : 'BUTTON_A';
        this.gulpCount++;
        this.combo = hitPerfect ? Math.min(FLOW, this.combo + 1) : 0;
        this.throatBob = 1.0;

        // Slosh beer waves dynamically left/right on every gulp!
        this.waveDir = pressed === 'BUTTON_A' ? -1 : 1;
        this.waveEnergy = Math.min(1.6, this.waveEnergy + (hitPerfect ? 0.95 : 0.62));

        const mouthful = MOUTHFUL[sounds.beatsOf(this.tuneStep)];
        let drainBurst = 1.7 * mouthful;
        if (hitPerfect) {
            this.perfectCount++;
            drainBurst = (2.05 + this.combo * 0.075) * mouthful + (prevBubble ? 1.6 : 0);
            this.flowRate = 3 + this.combo * 0.18;
            this.perfectFlash = 1.0;
            const praise = this.combo >= 3 ? `PERFECT x${this.combo}!` : 'PERFECT!';
            if (this.time >= this.lineUntil) this.say(prevBubble ? 'CLUTCH GULP!' : praise, 0.58);
            this.spawnFunnelSplash(3);
        } else {
            this.flowRate = 2.4;
            if (this.gulpCount > 1 && this.time >= this.lineUntil) this.say('TOO LATE!', 0.5);
            this.spawnFunnelSplash(1);
        }

        if (this.played.yodel) drainBurst *= this.trick.drain;
        this.liquid = Math.max(0, this.liquid - drainBurst);
        this.hosePulses.push({ t: 0.0, isAir: false });
        sounds.playGulp(this.synth, this.tuneStep, hitPerfect);
        this.lastGulp = { step: this.tuneStep, at: this.time, perfect: hitPerfect, rush: null };
        this.tuneStep = (this.tuneStep + 1) % sounds.TUNE.length;
        this.tent.pulse();
        if (this.tent.doing === 'chant' && this.gulpCount % 2 === 0) voices.playChant(this.synth, this.gulpCount % 4 ? -0.5 : 0.5);
        if (this.perk === 'turbo') trickSounds.playSlurp(this.synth);
        if (this.perk === 'charmer' && hitPerfect) this.blowHearts(2);

        if (this.combo === 6 && !this.tent.act) this.tent.call('EX! EX! EX!', 1.4);

        if (this.liquid > 0) this.playTrick();
        if (this.liquid <= 0) return this.runDry();
        if (this.liquid <= this.maxLiquid * LEAVES_AT && this.napTimer <= 0) this.startRush();
        else if (this.napTimer <= 0) this.startNextSwallow();
        return false;
    }

    /** Karl is out: no more waiting. */
    startRush() {
        this.rush = 0;
        this.rushedAt = this.time;
        this.swallowTimer = 0;
        this.isBubbleSwallow = false;
        this.say('EX!! AS FAST AS YOU CAN!', 1.6);
        this.lineUntil = this.time + 1.6;
        this.tent.act = null;
        this.tent.call('EX! EX! EX!', 2.4);
        voices.playChant(this.synth, 0);
    }

    /** One frame of the rush: left, right, left, right. */
    gulpDown(dt, justA, justB) {
        this.hiccup = Math.max(0, this.hiccup - dt);
        if (!(justA || justB) || this.hiccup > 0 || this.time - this.rushedAt < QUICKEST) return false;
        const right = this.expectedButton === 'BUTTON_A' ? justA : justB;
        if (!right) {
            this.hiccup = HICCUP;
            this.flowRate = 0;
            this.say('HIC! OTHER SIDE!', 0.5);
            trickSounds.playHic(this.synth);
            return false;
        }
        this.waveDir = this.expectedButton === 'BUTTON_A' ? -1 : 1;
        this.expectedButton = this.expectedButton === 'BUTTON_A' ? 'BUTTON_B' : 'BUTTON_A';
        this.gulpCount++;
        this.throatBob = 1;
        this.waveEnergy = Math.min(1.6, this.waveEnergy + 0.5);
        this.hosePulses.push({ t: 0.0, isAir: false });
        sounds.playRush(this.synth, this.rush);
        this.lastGulp = { step: this.tuneStep, at: this.time, perfect: true, rush: this.rush };
        this.rush++;
        this.rushedAt = this.time;
        this.tent.pulse();
        if (this.rush % 4 === 0) voices.playChant(this.synth, this.rush % 8 ? -0.5 : 0.5);
        this.liquid = Math.max(0, this.liquid - RUSH * (this.played.yodel ? this.trick.drain : 1));
        return this.liquid <= 0 && this.runDry();
    }

    /** After a gulp: is it time for the player's trick? */
    playTrick() {
        const { perk, trick, played } = this;
        const gone = this.getDrunkProgress() * 100;

        if (perk === 'regular' && !this.flourished && gone >= trick.toast) {
            this.flourish('toast', 1.5, trickSounds.playClink);
            this.tent.react('toast', 1.5, `PROST, ${this.player.name ?? ''}!`);
        } else if (perk === 'charmer' && !this.flourished && gone >= trick.sigh) {
            this.flourish('sigh', 1.6, trickSounds.playSmooch);
            this.tent.react('swoon', 2.0, '*SIGH*');
            this.blowHearts(8);
        } else if (perk === 'liver' && !this.flourished && gone >= trick.clang) {
            this.flourish('clang', 1.3, trickSounds.playClang);
            this.tent.react('jolt', 0.5);
        } else if (perk === 'turbo' && !this.flourished && gone >= trick.slurp) {
            this.flourish('slurp', 1.1, trickSounds.playDrain);
            this.tent.react('lean', 1.1, 'WHOOOA!');
        } else if (perk === 'fart') {
            if (gone >= trick.at[played.fart ?? 0]) this.fart();
        } else if (perk === 'yodel' && !played.yodel && gone >= trick.at) {
            this.yodel();
        } else if (perk === 'sleeper' && !played.sleeper) {
            if (gone >= trick.at) this.dozeOff();
            else if (gone >= trick.at - 12) this.say('*YAAAWN*', 0.6);
        }
    }

    showEffect(name, seconds) {
        this.effect = name;
        this.effectTimer = seconds;
        this.effectDuration = seconds;
    }

    /** A moment of showing off, once a turn: it changes nothing in the funnel. */
    flourish(effect, seconds, sound) {
        this.flourished = true;
        this.showEffect(effect, seconds);
        sound(this.synth);
        this.shine();
    }

    /** The moment belongs to this very figure: its own line, and whatever falls from the roof. */
    shine() {
        const { look } = this.player;
        if (LINES[look]) {
            this.say(LINES[look], 1.2);
            this.lineUntil = this.time + 1.1; // no praise over it
        }
        const shower = SHOWERS[look];
        if (!shower) return;
        for (let i = 0; i < shower.count; i++) {
            this.particles.push({
                x: 4 + Math.random() * 312, y: 26 + Math.random() * 40,
                vx: (Math.random() - 0.5) * 26, vy: 8 + Math.random() * 30, gravity: shower.gravity,
                size: Math.random() > 0.5 ? 2 : 1, life: 1.2 + Math.random() * 1.1,
                color: shower.colors[i % shower.colors.length]
            });
        }
    }

    /** Hearts rising left and right of the chugger. */
    blowHearts(count) {
        for (let i = 0; i < count; i++) {
            const n = this.hearts.length + this.gulpCount + i;
            const side = n % 2 === 0 ? -1 : 1;
            this.hearts.push({ x: 156 + side * (18 + (n * 11) % 29), born: this.time + i * 0.12 });
        }
    }

    fart() {
        this.played.fart = (this.played.fart ?? 0) + 1;
        this.liquid = Math.max(0, this.liquid - this.trick.push);
        this.showEffect('fart', 0.9);
        this.shakeTimer = 0.2;
        this.waveEnergy = 1.6;
        this.shine();
        trickSounds.playFart(this.synth);
        voices.playYuck(this.synth);
        this.tent.react('nose', 1.4, 'EEEWW!');

        for (let i = 0; i < 18; i++) {
            this.particles.push({
                x: 146 + Math.random() * 6,
                y: 146 + Math.random() * 6,
                vx: -18 - Math.random() * 45,
                vy: -6 - Math.random() * 22,
                gravity: -16,
                size: Math.random() > 0.4 ? 3 : 2,
                life: 0.6 + Math.random() * 0.6,
                color: [[2, 5, 1], [4, 6, 2], [5, 5, 1]][i % 3]
            });
        }
    }

    yodel() {
        this.played.yodel = 1;
        this.showEffect('yodel', 1.4);
        this.shine();
        trickSounds.playYodel(this.synth);
        voices.playOvation(this.synth, 0.4, 0.75);
        this.tent.react('pogo', 1.8, 'HOLLADIO!');
    }

    /** The beer keeps running; whoever taps now wakes the sleeper. */
    dozeOff() {
        this.played.sleeper = 1;
        this.napTimer = this.trick.nap;
        this.sipTimer = 0;
        this.swallowTimer = 0;
        this.isBubbleSwallow = false;
        this.say('SHHH! DO NOT TAP!', this.trick.nap);
        trickSounds.playSnore(this.synth);
        voices.playHush(this.synth);
        sounds.playLullaby(this.synth);
        this.tent.react('hush', this.trick.nap, 'PSSST!');
    }

    /** One frame asleep; returns true when the funnel runs dry. */
    sleep(dt, input) {
        const asleep = this.trick.nap - this.napTimer;
        this.napTimer = Math.max(0, this.napTimer - dt);
        this.flowRate = 0;
        this.liquid = Math.max(0, this.liquid - this.trick.flow * dt);
        this.sipTimer -= dt;
        if (this.sipTimer <= 0) {
            this.sipTimer = 0.25;
            this.hosePulses.push({ t: 0.0, isAir: false });
        }
        if (this.liquid <= 0) {
            this.napTimer = 0;
            return this.runDry();
        }

        // the first moment is grace: nobody stops a running rhythm at once
        const tapped = input.isJustPressed('BUTTON_A') || input.isJustPressed('BUTTON_B');
        if (tapped && asleep >= this.trick.grace) {
            this.napTimer = 0;
            this.triggerChoke('RUDE AWAKENING!');
        } else if (this.napTimer === 0) {
            this.say(LINES[this.player.look] ?? 'GOOD MORNING!', 0.9);
            this.tent.react('polite', 0.6);
        }
        return false;
    }

    startNextSwallow() {
        const pct = this.getDrunkProgress() * 100;
        const jitter = 0.16 * (1 - this.body.technique); // the throat loses the beat

        const nextBubble = this.bubbleTriggers[this.triggeredBubbles];
        if (nextBubble !== undefined && pct >= nextBubble) {
            this.triggeredBubbles++;
            this.isBubbleSwallow = true;
            this.setSwallow(...BUBBLE);
            this.bubbleWarnTimer = 0.85;
            this.funnelShake = 0.65;
            this.waveEnergy = 1.5;
            this.spawnFunnelSplash(5);
            this.say('BUBBLE! WAIT!', 0.82);
            this.hosePulses.push({ t: 0.0, isAir: true });
            sounds.playBubble(this.synth);
            voices.playGasp(this.synth);
            if (!this.tent.act) this.tent.react('gasp', 0.62);
        } else {
            this.isBubbleSwallow = false;
            const [red, green] = SWALLOWS[sounds.beatsOf(this.tuneStep)];
            this.setSwallow(red * (1 - HURRY * pct / 100) + (Math.random() - 0.5) * jitter, green);
        }

        if (this.trick.hold) this.shortenHold(this.trick.hold);
        this.swallowTimer = this.swallowDuration;
        this.readyTickPlayed = false;
    }

    /** `red` s in which nothing may be tapped, and `green` s in which it should be. */
    setSwallow(red, green) {
        this.swallowDuration = red + green;
        this.holdRatio = red / this.swallowDuration;
    }

    /** A quicker swallow: the red part gets shorter, the green window stays as it is. */
    shortenHold(factor) {
        const hold = this.swallowDuration * this.holdRatio;
        this.swallowDuration -= hold * (1 - factor);
        this.holdRatio = (hold * factor) / this.swallowDuration;
    }

    triggerChoke(reason) {
        if (this.trick.forgive && !this.played.lucky) {
            this.played.lucky = 1;
            this.showEffect('angel', 1.2);
            this.shine();
            trickSounds.playAngel(this.synth);
            this.tent.react('gasp', 1.0, 'A MIRACLE!');
            return;
        }
        this.chokeCount++;
        this.combo = 0;
        this.flowRate = 0;
        this.swallowTimer = 0;
        this.isBubbleSwallow = false;
        this.effect = null; // whatever was going on is over
        this.effectTimer = 0;
        this.chokeTimer = (this.trick.cough ?? 1.25) / this.body.stamina;
        this.shakeTimer = 0.25;
        this.waveEnergy = 1.1;
        this.say(reason, 1.15);
        sounds.playChoke(this.synth);
        voices.playGroan(this.synth);
        this.lastGulp = null; // the band falls apart, and the line starts again
        this.tuneStep = this.tuneStep < sounds.LINE ? 0 : sounds.LINE;
        this.tent.react(this.perk === 'turbo' ? 'duck' : 'groan', this.chokeTimer, this.perk === 'turbo' ? 'FIRE!!' : 'OOOH!');
        if (this.perk === 'turbo') {
            this.showEffect('siren', this.chokeTimer); // as long as the cough
            trickSounds.playSiren(this.synth);
        } else if (this.perk === 'liver') {
            this.showEffect('clang', this.chokeTimer);
            trickSounds.playClang(this.synth, 0.25); // after the cough
        } else {
            sounds.playWahWah(this.synth);
        }

        for (let i = 0; i < 12; i++) {
            this.spawnSprayParticle(158, 118, i % 2 === 0 ? 1 : -1);
        }
    }

    runDry() {
        this.liquid = 0;
        this.flowRate = 0;
        this.swallowTimer = 0;
        this.isBubbleSwallow = false;
        this.finishedFor = 0;
        this.tent.react('gasp', 0.35);
        return true;
    }

    outcome() {
        const value = Math.round(this.elapsed * 100) / 100;
        const score = ChugSiphonRun.scoreForTime(value);

        let rating = 'COUGHING CONTEST!';
        if (score >= 9.5) rating = 'LEGENDARY CHUGGER!';
        else if (score >= 8.0) rating = 'CLEAN SIPHON!';
        else if (score >= 6.0) rating = 'SOLID GULPING!';

        return {
            value,
            score,
            mistakes: this.chokeCount,
            rating,
            details: `PERF:${this.perfectCount}  ERR:${this.chokeCount}`,
            tricks: { ...this.played }
        };
    }

    /** The mega burp, and the party it starts. */
    celebrate(_dt, time) {
        this.finishedFor = time;

        if (!this.burpRumblePlayed) {
            this.burpRumblePlayed = true;
            sounds.playBellyRumble(this.synth);
        }

        if (time >= 0.35 && !this.burpSfxPlayed) {
            this.burpSfxPlayed = true;
            this.shakeTimer = 0.38;
            sounds.playMegaBurp(this.synth);

            // Comic green/white gas clouds drifting up & right from mouth
            for (let i = 0; i < 16; i++) {
                this.particles.push({
                    x: 162,
                    y: 112,
                    vx: 30 + Math.random() * 68,
                    vy: -36 + (Math.random() - 0.5) * 42,
                    gravity: -22,
                    size: Math.random() > 0.4 ? 3 : 2,
                    life: 0.70 + Math.random() * 0.45,
                    color: i % 3 === 0 ? [5, 7, 3] : (i % 3 === 1 ? [7, 7, 7] : [7, 7, 4])
                });
            }
            this.tent.react('duck', 1.05, 'WHOA!!');
        }
        if (time >= 1.4 && !this.partyStarted) this.startParty();
    }

    /** The room has aired: now everybody says what they think of it. */
    startParty() {
        this.partyStarted = true;
        const score = ChugSiphonRun.scoreForTime(this.elapsed);
        const [act, call, power] = score >= 9.5 ? ['party', 'LEGEND!!', 1]
            : score >= 8 ? ['party', 'BRAVO!!', 0.8]
                : score >= 6 ? ['polite', 'NOT BAD!', 0.4] : ['polite', 'WELL... PROST!', 0.15];
        this.tent.react(act, Infinity);
        this.tent.call(call, 3);
        voices.playOvation(this.synth, power);
        if (act === 'party') this.particles.confetti(score >= 9.5 ? 46 : 26);
    }

    /** The pause menu is open: silence. The next frame of play brings the voices back. */
    onPause() {
        super.onPause();
        this.tent.hum.setHeat(0);
    }

    destroy() {
        this.tent.hum.stop();
    }

    spawnFunnelSplash(count) {
        const fillRatio = Math.max(0.05, Math.min(1, this.displayLiquid / this.maxLiquid));
        const surfY = 42 + Math.floor(42 * (1 - fillRatio));
        const halfW = Math.max(6, Math.floor(32 * fillRatio));

        for (let i = 0; i < count; i++) {
            this.particles.add(() => ({
                x: 160 + (Math.random() - 0.5) * halfW * 1.4,
                y: surfY,
                vx: (Math.random() - 0.5) * 32 + this.waveDir * 12,
                vy: -22 - Math.random() * 24,
                gravity: 110,
                size: i === 0 ? 2 : 1,
                life: 0.35 + Math.random() * 0.2,
                color: i % 2 === 0 ? [7, 7, 7] : [7, 6, 1]
            }));
        }
    }

    spawnSprayParticle(x, y, dirX) {
        this.particles.add(() => ({
            x,
            y,
            vx: dirX * (28 + Math.random() * 55),
            vy: -25 - Math.random() * 35,
            gravity: 130,
            size: Math.random() > 0.4 ? 2 : 3,
            life: 0.45 + Math.random() * 0.3,
            color: Math.random() > 0.35 ? [7, 7, 7] : [7, 6, 1]
        }));
    }

    controls() {
        if (this.napTimer > 0) {
            return { mode: 'split', labels: { a: 'SHH', start: '—', b: 'SHH', aDim: true, startDim: true, bDim: true } };
        }
        if (this.isSwallowLocked()) {
            return { mode: 'split', labels: { a: 'WAIT', start: '—', b: 'WAIT', aDim: true, startDim: true, bDim: true } };
        }
        return super.controls();
    }

    render(ctx) {
        this.withShake(ctx, () => {
            this.tent.tint = tintOf(this);
            this.tent.drawBack(ctx);
            drawScaffold(ctx);
            drawFunnelAndHose(ctx, this);
            drawKarl(ctx, this);
            drawChugger(ctx, this);
            drawLeap(ctx, this);
            this.tent.drawFront(ctx);
            this.particles.draw(ctx);
            if (!this.warmUp?.acting) drawTrickEffects(ctx, this); // they belong to the place under the hose
        });

        drawTelemetry(ctx, this);

        if (this.warmUp) return; // nothing to press yet
        const asleep = this.napTimer > 0;
        const locked = this.isSwallowLocked() || asleep;
        drawActionButtons(ctx, {
            next: this.running && this.chokeTimer <= 0 && !locked ? this.expectedButton : null,
            locked,
            lockedLabel: asleep ? 'SHH' : 'WAIT',
            flashA: this.flashA,
            flashB: this.flashB,
            mobile: this.isMobile()
        });
        if (this.running) drawSwallowBar(ctx, this);

        // Burp bubble goes on top of particles and HUD so it can be read
        const t = this.finishedFor;
        if (t !== null && t >= 0.35 && t < 1.55) drawBurpBubble(ctx);
    }
}
