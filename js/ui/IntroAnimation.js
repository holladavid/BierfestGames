import { drawText } from '../render/PixelFont.js';
import BeerTent from '../shared/tent/BeerTent.js';
import BrassBand from '../shared/tent/BrassBand.js';
import SchunkelCrowd from '../shared/tent/SchunkelCrowd.js';
import { bayShifts, drawBays, drawPosts } from '../shared/tent/bays.js';
import { drawWaitress } from '../shared/tent/Waitress.js';
import { board } from '../shared/Hud.js';
import { playSlurp, playSmooch, playSnore } from '../shared/trickSounds.js';
import { playChant, playGasp, playGroan } from '../shared/tent/tentSounds.js';
import { view } from '../render/view.js';
import { box } from '../render/woodwork.js';
import { inLight } from '../render/light.js';
import Actor from './opening/Actor.js';
import { drawBubble, drawFeeling, drawKiss } from './opening/feelings.js';
import Hall from './opening/hall.js';
import { MAID, MASTER } from './opening/leads.js';
import Painting, { drawSmoke, inOval } from './opening/painting.js';
import { ENTRANCE, HER_PLACE, blushAfter, crossingAt, entranceAt, finaleAt, fountainAt, tappingAt } from './opening/script.js';
import {
    cutKeg, drawBather, drawClock, drawCow, drawOverflow, drawPostThings, drawSparrows
} from './opening/oddities.js';
import { playCuckoo, playHowl, playMoo } from './opening/sounds.js';

const INTRO_STATES = {
    OPENING: 'OPENING',
    RUN_IN: 'RUN_IN',
    CLIMB: 'CLIMB',
    STAGE_WALK: 'STAGE_WALK',
    TAP_CHALLENGE: 'TAP_CHALLENGE',
    FOUNTAIN: 'FOUNTAIN',
    FINALE: 'FINALE',
    TRANSITION: 'TRANSITION'
};

const PACE = 136 / ENTRANCE.RUN_IN; // pixels per second on the way to the stairs
/** Which light falls on whoever sits, plays or stands where (render/light.js), by mood; the leads have their own. */
const LIGHT = {
    calm: { hall: 'dusk', band: 'dusk', backdrop: 'dusk', edge: null, rim: 'dusk' },
    hush: { hall: 'night', band: 'night', backdrop: 'night', edge: 'night', rim: 'dusk' },
    party: { hall: 'gold', band: null, backdrop: 'dusk', edge: null, rim: null }
};

export default class IntroAnimation {
    constructor(renderer, synth, musicPlayer, assetLoader) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.assetLoader = assetLoader;
        this.master = new Actor(MASTER);
        this.maid = new Actor(MAID);

        // Calibrated directly to the barrel faucet spout in the 320x200 Bierzelt PNG
        this.layout = {
            startX: -20,
            floorY: 194,
            stairStartX: 116,
            stairEndX: 166,
            stageStartY: 134,
            standX: 260, // strike_0 mallet hits (standX + 18, stageY - 17) = (278, 109)
            stageY: 126,
            tapX: 278,   // Metal faucet spout center
            tapY: 109,
            mugX: 274,   // Masskrug centered directly under tapX (interior center = 278)
            mugY: 114,
            dirndlY: 121 // upstage, so that he passes in front of her
        };

        // Center line of the wooden staircase (between left and right handrails)
        this.stairSteps = [
            { x: 116, y: 194 },
            { x: 126, y: 182 },
            { x: 136, y: 170 },
            { x: 146, y: 158 },
            { x: 156, y: 146 },
            { x: 166, y: 134 }
        ];

// Real painted light fixtures in the 320x200 Bierzelt PNG
        // Main slanted string light right of the center timber pillar (3-step Polka chase)
        this.stringLights = [
            { x: 154, y: 47, group: 0 },
            { x: 166, y: 50, group: 1 },
            { x: 178, y: 53, group: 2 },
            { x: 190, y: 55, group: 0 },
            { x: 202, y: 57, group: 1 },
            { x: 214, y: 58, group: 2 },
            { x: 226, y: 59, group: 0 }
        ];

        // Left wrought-iron chandelier ring
        this.chandelierLights = [
            { x: 46,  y: 54, phase: 0.0 },
            { x: 64,  y: 57, phase: 1.7 },
            { x: 84,  y: 57, phase: 3.1 },
            { x: 100, y: 53, phase: 4.5 }
        ];

        // Dim back garland behind right side of stage
        this.backGarland = [
            { x: 252, y: 74, phase: 0.2 },
            { x: 268, y: 76, phase: 1.4 },
            { x: 286, y: 76, phase: 2.9 },
            { x: 302, y: 73, phase: 4.1 }
        ];

        this.isFinished = false;
        this.subState = INTRO_STATES.OPENING;
        this.stateTimer = 0;
        this.totalTimer = 0;

        this.runnerX = this.layout.startX;
        this.runnerY = this.layout.floorY;

        // Interactive tap mini-game state
        this.needlePhase = 0;
        this.hitCount = 0;
        this.tapProgress = 0;
        this.swingPhase = 'ready'; // 'ready' | 'swinging' | 'miss_recover'
        this.swingTimer = 0;
        this.pendingTapOpen = false;
        this.autoIdleTimer = 0;
        this.snareRollTimer = 0;
        this.feedbackText = '';
        this.ratingText = '';
        this.tapOpen = false;
        this.beerFill = 0;
        this.finaleLockTimer = 0;

        // Juice & particles
        this.shakeTimer = 0;
        this.flashAlpha = 0;
        this.foamSpawnTimer = 0;
        this.dustSpawnTimer = 0;
        this.particles = [];

        this.sfxNodes = [];
        this.activeMusicAsset = null;
        this.hall = new Hall();
        this.crowd = new SchunkelCrowd();
        this.band = new BrassBand();
        this.tent = new BeerTent();
        this.painting = new Painting();
        this.keg = null; // the painted one, cut out, for whoever looks over it
        this.sinceMiss = Infinity;
        this.sinceTap = Infinity;
        this.entranceTrack = null;
    }

    /** introMusicAsset plays once the keg is tapped, entranceTrack before that. */
    reset(introMusicAsset, entranceTrack = null) {
        this.stopAudio();

        this.isFinished = false;
        this.subState = INTRO_STATES.OPENING;
        this.stateTimer = 0;
        this.totalTimer = 0;

        this.runnerX = this.layout.startX;
        this.runnerY = this.layout.floorY;

        this.needlePhase = 0;
        this.hitCount = 0;
        this.tapProgress = 0;
        this.swingPhase = 'ready';
        this.swingTimer = 0;
        this.pendingTapOpen = false;
        this.autoIdleTimer = 0;
        this.snareRollTimer = 0;
        this.feedbackText = '';
        this.ratingText = '';
        this.tapOpen = false;
        this.beerFill = 0;
        this.finaleLockTimer = 0;

        this.shakeTimer = 0;
        this.flashAlpha = 0;
        this.foamSpawnTimer = 0;
        this.dustSpawnTimer = 0;
        this.particles = [];

        // the leads: who looks where, and what the scene is about (opening/script.js)
        Object.assign(this, { masterFlip: false, maidFlip: true, maidX: HER_PLACE, blush: 0, finale: null, sinceHit: Infinity, spot: { x: 214, y: 124 } });
        this.master.play('march');
        this.maid.play('tidy');
        this.hall.reset();

        this.activeMusicAsset = introMusicAsset;
        this.crowd.reset();
        this.band.reset();
        this.entranceTrack = entranceTrack;
        this.sinceMiss = Infinity;
        this.sinceTap = Infinity;
        this.nextSnore = 1.4;
        this.lastPhrase = null;
        const bgImg = this.assetLoader.get('stadium_bg');
        this.painting.prepare(bgImg);
        this.keg ||= bgImg ? { calm: cutKeg(this.painting.sheet('calm')), hush: cutKeg(this.painting.sheet('warm')), party: cutKeg(this.painting.sheet('bright')) } : null;
        if (this.musicPlayer && entranceTrack) {
            this.musicPlayer.playTrack(entranceTrack, 0.0, { loop: false });
        }
        this.trackNodes(this.tent.startMurmur(this.synth));
    }

    enterState(newState) {
        this.subState = newState;
        this.stateTimer = 0;

        if (newState === INTRO_STATES.TAP_CHALLENGE) {
            if (this.musicPlayer) this.musicPlayer.stop();
            this.runnerX = this.layout.standX;
            this.runnerY = this.layout.stageY;
            this.needlePhase = -1.2;
            this.hitCount = 0;
            this.tapProgress = 0;
            this.swingPhase = 'ready';
            this.swingTimer = 0;
            this.pendingTapOpen = false;
            this.autoIdleTimer = 0;
            this.snareRollTimer = 0;
            this.feedbackText = 'AIM FOR THE GREEN!';
        } else if (newState === INTRO_STATES.FOUNTAIN) {
            this.runnerX = this.layout.standX;
            this.runnerY = this.layout.stageY;
            this.tapOpen = true;
            this.sinceTap = 0;
            this.beerFill = 0;
            this.shakeTimer = 0.25;
            this.flashAlpha = 0.65;
            this.spawnFountainBurst();
            this.spawnConfettiBurst();
            this.playBierzeltTusch();
            this.crowd.cheer();
            this.hall.cheer();
            this.band.tusch();
            this.synth?.playCrowdCheerSFX?.(1.4);
        } else if (newState === INTRO_STATES.FINALE) {
            this.finaleLockTimer = 0.55;
            this.beerFill = 1;
            if (this.musicPlayer && this.activeMusicAsset) {
                this.musicPlayer.playTrack(this.activeMusicAsset, 0.0);
            }
        } else if (newState === INTRO_STATES.TRANSITION) {
            this.stopAudio({ keepMusic: true }); // the waltz plays on into the title screen
        }
    }

    stopAudio({ keepMusic = false } = {}) {
        if (this.musicPlayer && !keepMusic) {
            this.musicPlayer.stop();
        }
        this.sfxNodes.forEach(node => {
            try { node.stop(); } catch (_) {}
            try { node.disconnect(); } catch (_) {}
        });
        this.sfxNodes = [];
    }

    trackNodes(nodes) {
        if (!nodes) return;
        nodes.forEach(node => {
            this.sfxNodes.push(node);
            node.addEventListener('ended', () => {
                const idx = this.sfxNodes.indexOf(node);
                if (idx >= 0) this.sfxNodes.splice(idx, 1);
            }, { once: true });
        });
    }

    update(dt, input) {
        this.stateTimer += dt;
        this.totalTimer += dt;

        if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        this.sinceMiss += dt;
        this.sinceTap += dt;
        this.sinceHit += dt;
        if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);

        const anyAction =
            input.isJustPressed('START') ||
            input.isJustPressed('BUTTON_A') ||
            input.isJustPressed('BUTTON_B');

        // Quick skip-to-tap during entrance sequence
        if (
            anyAction &&
            this.totalTimer > 0.25 &&
            (this.subState === INTRO_STATES.OPENING ||
                this.subState === INTRO_STATES.RUN_IN ||
                this.subState === INTRO_STATES.CLIMB ||
                this.subState === INTRO_STATES.STAGE_WALK)
        ) {
            this.enterState(INTRO_STATES.TAP_CHALLENGE);
            return;
        }

        switch (this.subState) {
            case INTRO_STATES.OPENING:
                // On a wide screen he is in the picture long before he gets to the painted tent.
                this.runnerX = this.layout.startX - PACE * (ENTRANCE.OPENING - this.stateTimer);
                if (this.runnerX > view.left - 20) this.updateDustSpawner(dt, this.runnerX - 6, this.runnerY - 1);
                if (this.stateTimer >= ENTRANCE.OPENING) {
                    this.synth?.playCrowdCheerSFX?.(1.6);
                    this.enterState(INTRO_STATES.RUN_IN);
                }
                break;

            case INTRO_STATES.RUN_IN: {
                const p = Math.min(1, this.stateTimer / ENTRANCE.RUN_IN);
                this.runnerX = this.layout.startX + p * (this.layout.stairStartX - this.layout.startX);
                this.runnerY = this.layout.floorY;
                this.updateDustSpawner(dt, this.runnerX - 6, this.runnerY - 1);
                if (p >= 1) this.enterState(INTRO_STATES.CLIMB);
                break;
            }

            case INTRO_STATES.CLIMB: {
                const totalSteps = this.stairSteps.length - 1;
                const climbDur = ENTRANCE.CLIMB;
                const raw = Math.min(1, this.stateTimer / climbDur) * totalSteps;
                const idx = Math.min(totalSteps - 1, Math.floor(raw));
                const sub = raw - idx;
                const from = this.stairSteps[idx];
                const to = this.stairSteps[idx + 1];
                // Subtle hop arc per wooden stair step
                this.runnerX = from.x + (to.x - from.x) * sub;
                this.runnerY = from.y + (to.y - from.y) * sub - Math.sin(sub * Math.PI) * 3;
                if (this.stateTimer >= climbDur) {
                    this.enterState(INTRO_STATES.STAGE_WALK);
                }
                break;
            }

            case INTRO_STATES.STAGE_WALK: {
                const p = crossingAt(this.stateTimer);
                this.runnerX = this.layout.stairEndX + p * (this.layout.standX - this.layout.stairEndX);
                this.runnerY = this.layout.stageStartY + p * (this.layout.stageY - this.layout.stageStartY);
                if (p > 0 && p < 1) this.updateDustSpawner(dt, this.runnerX - 6, this.runnerY - 1);
                if (this.stateTimer >= ENTRANCE.STAGE_WALK) this.enterState(INTRO_STATES.TAP_CHALLENGE);
                break;
            }

            case INTRO_STATES.TAP_CHALLENGE:
                this.updateTapChallenge(dt, anyAction);
                break;

            case INTRO_STATES.FOUNTAIN:
                this.beerFill = Math.min(1, this.stateTimer / 1.35);
                this.updateFoamSpawner(dt, 0.035);
                if (this.stateTimer >= 1.65) {
                    this.enterState(INTRO_STATES.FINALE);
                }
                break;

            case INTRO_STATES.FINALE: {
                if (this.finaleLockTimer > 0) this.finaleLockTimer = Math.max(0, this.finaleLockTimer - dt);
                this.updateFoamSpawner(dt, 0.065);

                if (this.finaleLockTimer <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'))) {
                    this.synth.playConfirmSFX();
                    this.enterState(INTRO_STATES.TRANSITION);
                }
                break;
            }

            case INTRO_STATES.TRANSITION:
                if (this.stateTimer >= 0.45) {
                    this.isFinished = true;
                }
                break;
        }

        this.direct(dt);
        this.moveSpot(dt);
        this.hall.update(dt, this.waltz());
        this.crowd.update(dt, this.waltz());
        this.updateAnimals(dt);
        this.band.update(dt, { notes: this.musicPlayer?.getNotes?.(), beat: this.score().beat });
        if (this.subState !== INTRO_STATES.TRANSITION) this.trackNodes(this.tent.updateSounds(dt, this.synth));
        this.updateParticles(dt);
    }

    /** Tells the two leads what to do now, as it is in the script. */
    direct(dt) {
        const { subState, stateTimer, master, maid } = this;
        let cue;
        if (subState === INTRO_STATES.TAP_CHALLENGE) {
            cue = tappingAt({ time: stateTimer, marker: Math.sin(this.needlePhase), sinceMiss: this.sinceMiss, sinceHit: this.sinceHit });
            if (this.swingPhase === 'swinging') cue.he = 'strike';
            else if (this.swingPhase === 'miss_recover') cue.he = 'miss';
        } else if (subState === INTRO_STATES.FOUNTAIN) {
            cue = fountainAt(stateTimer);
        } else if (subState === INTRO_STATES.FINALE || subState === INTRO_STATES.TRANSITION) {
            const now = finaleAt(subState === INTRO_STATES.FINALE ? stateTimer : this.finaleTime ?? 0);
            if (subState === INTRO_STATES.FINALE) this.finaleTime = stateTimer;
            if (now.beat !== this.finale?.beat) this.soundOf(now);
            this.finale = now;
            cue = now;
        } else {
            cue = entranceAt(this.totalTimer);
        }
        master.play(cue.he, { once: cue.he === 'strike', loop: cue.he === 'miss' ? 1 : 0 }); // the mallet bounces only once
        maid.play(cue.she, { once: ['curtsy', 'drink'].includes(cue.she) });
        this.masterFlip = Boolean(cue.atHer);
        this.blush = blushAfter(this.blush, dt, this.masterFlip && cue.he !== 'empty');
        this.maidX = cue.x ?? HER_PLACE;
        // she never takes her eyes off him, unless she has what she wanted
        this.maidFlip = cue.back ?? this.runnerX < this.maidX;
        master.update(dt * (subState === INTRO_STATES.STAGE_WALK && cue.he === 'march' ? 1.3 : 1)); // he is thirsty
        maid.update(dt);
    }

    /** What the finale is about to sound like. The waltz goes on. */
    soundOf({ she, round }) {
        if (!this.synth?.ctx) return;
        if (she === 'kiss') playSmooch(this.synth, 0.3);
        if (she === 'drink') for (const [i, at] of [0, 0.7, 1.4].entries()) { playSlurp(this.synth, at + 0.1); playChant(this.synth, i - 1); }
        if (she === 'grab' && !round) playGasp(this.synth);
    }

    /** One snores through the drum roll, the cow greets the beer, and the dog sings every last bar. */
    updateAnimals(dt) {
        if (this.subState === INTRO_STATES.TAP_CHALLENGE && (this.nextSnore -= dt) <= 0) {
            this.nextSnore = 3.2;
            playSnore(this.synth);
        }
        if (this.sinceTap >= 1.5 && this.sinceTap - dt < 1.5) playMoo(this.synth);
        const { beat } = this.waltz();
        if (beat === undefined) return;
        const phrase = Math.floor((beat + 3) / 48);
        if (this.lastPhrase !== null && phrase > this.lastPhrase) playHowl(this.synth);
        this.lastPhrase = phrase;
    }

    /** What the oddities of the tent have to know (opening/oddities.js). */
    situation() {
        const mood = this.subState === INTRO_STATES.TAP_CHALLENGE ? 'hush' : this.crowd.party ? 'party' : 'calm';
        return {
            mood, time: this.totalTimer, beat: this.waltz().beat ?? null,
            sinceMiss: this.sinceMiss, sinceTap: this.sinceTap, runnerX: this.runnerX, flicker: Math.sin(this.totalTimer * 5) > 0.4
        };
    }

    /** Where the waltz is while the guests dance to it: from the finale on. */
    waltz() {
        if (this.subState !== INTRO_STATES.FINALE && this.subState !== INTRO_STATES.TRANSITION) return {};
        const player = this.musicPlayer;
        const bpm = this.activeMusicAsset?.tempo_bpm || 170;
        if (player?.isPlaying && this.synth?.ctx?.state === 'running') {
            return { beat: player.getCurrentBeat(), bpm };
        }
        // No sound yet (nobody has touched anything): they dance to the same tempo anyway.
        return { beat: (this.totalTimer * bpm) / 60, bpm };
    }

    /** What the conductor has in front of him: beat (null in silence) and meter. */
    score() {
        const waltz = this.waltz();
        if (waltz.beat !== undefined) return { beat: waltz.beat, meter: this.activeMusicAsset?.meter };
        if (this.musicPlayer?.isPlaying) {
            return { beat: this.musicPlayer.getCurrentBeat(), meter: this.entranceTrack?.meter };
        }
        return { beat: null };
    }

    updateTapChallenge(dt, anyAction) {
        if (this.swingPhase === 'ready') {
            // Drum roll tension
            this.snareRollTimer += dt;
            if (this.snareRollTimer >= 0.095) {
                this.snareRollTimer -= 0.095;
                this.playSnareTick();
            }

            // Oscillating timing needle
            const speed = 2.6 + (this.tapProgress * 0.55);
            this.needlePhase += dt * speed;
            this.autoIdleTimer += dt;

            if (anyAction) {
                const marker = Math.sin(this.needlePhase);
                this.evaluateTapStrike(Math.abs(marker), false);
            } else if (this.autoIdleTimer >= 6.0 && this.hitCount === 0) {
                // Hands-free attract-mode fallback
                this.evaluateTapStrike(0.0, true);
            }
        } else {
            this.swingTimer -= dt;
            if (this.swingTimer <= 0) {
                if (this.pendingTapOpen) {
                    this.enterState(INTRO_STATES.FOUNTAIN);
                } else {
                    this.swingPhase = 'ready';
                }
            }
        }
    }

    evaluateTapStrike(absDist, isAuto) {
        this.hitCount++;

        let quality = 'miss';
        if (isAuto || absDist <= 0.17) {
            quality = 'perfect';
            this.tapProgress = 2;
        } else if (absDist <= 0.44) {
            quality = 'good';
            this.tapProgress += 1;
        }

        // Guarantee opening on the 3rd attempt so nobody gets stuck
        if (this.hitCount >= 3 && this.tapProgress < 2) {
            quality = 'good';
            this.tapProgress = 2;
        }

        if (quality === 'miss') {
            this.swingPhase = 'miss_recover';
            this.swingTimer = 0.8;
            this.pendingTapOpen = false;
            this.feedbackText = 'BONK! TRY AGAIN!';
            this.sinceMiss = 0;
            this.playTapSFX('miss');
            playCuckoo(this.synth, 0.18); // everybody is a critic
            playGroan(this.synth);
            return;
        }

        this.swingPhase = 'swinging';
        this.pendingTapOpen = this.tapProgress >= 2;
        this.sinceHit = 0;

        if (this.pendingTapOpen) {
            this.swingTimer = 0.28; // the blow has to be seen; the flash comes with the beer
            this.shakeTimer = 0.28;
            this.spawnWoodSplinters(this.layout.tapX, this.layout.tapY, 12);
            this.playTapSFX('perfect');

            if (isAuto) {
                this.ratingText = 'AUTO-TAPPED! PROST!';
            } else if (this.hitCount === 1) {
                this.ratingText = 'MASTER TAPPER! (1 HIT)';
            } else if (this.hitCount === 2) {
                this.ratingText = 'SOLID TAPPING! (2 HITS)';
            } else {
                this.ratingText = 'THIRSTY WORK! (3 HITS)';
            }
            this.feedbackText = "O'ZAPFT IS!";
        } else {
            this.swingTimer = 0.28;
            this.shakeTimer = 0.12;
            this.spawnWoodSplinters(this.layout.tapX, this.layout.tapY, 6);
            this.feedbackText = 'NICE HIT! ONE MORE!';
            this.playTapSFX('good');
        }
    }

    // --- Sound Effects (all tracked for instant stop) ---
    playSnareTick() {
        this.band.roll();
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        this.trackNodes(this.synth.playDrum(260, now, 0.04, 0.14, null, 'snare'));
    }

    playTapSFX(quality) {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;

        if (quality === 'perfect') {
            this.trackNodes(this.synth.playTone(260, now, 0.06, 0.30, 0, 'bass'));
            this.trackNodes(this.synth.playTone(110, now + 0.04, 0.12, 0.30, 0, 'bass'));
            this.trackNodes(this.synth.playNoise(now + 0.05, 0.45, 0.18, null, 2400, 'highpass'));
            this.synth.playCorkPopFizzSFX();
        } else if (quality === 'good') {
            this.trackNodes(this.synth.playTone(210, now, 0.06, 0.30, 0, 'bass'));
            this.trackNodes(this.synth.playTone(840, now, 0.06, 0.30, 0, 'pluck', null, 0, { pan: 0 }));
            this.trackNodes(this.synth.playDrum(260, now, 0.06, 0.40, null, 'snare'));
        } else {
            this.trackNodes(this.synth.playTone(150, now, 0.09, 0.25, 0, 'lead'));
            this.trackNodes(this.synth.playTone(95, now + 0.07, 0.16, 0.25, 0, 'lead'));
        }
    }

    playBierzeltTusch() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;

        // Classic Bavarian brass Tusch in F major ("Ta-daa! Ta-daa! TA-DA-DAAA!")
        this.trackNodes(this.synth.playTone(523.25, now,        0.11, 0.20, 0, 'brass'));
        this.trackNodes(this.synth.playDrum(260,    now,        0.08, 0.14, null, 'snare'));
        this.trackNodes(this.synth.playTone(698.46, now + 0.14, 0.22, 0.24, 0, 'brass'));
        this.trackNodes(this.synth.playDrum(110,    now + 0.14, 0.12, 0.20, null, 'kick'));

        this.trackNodes(this.synth.playTone(523.25, now + 0.42, 0.11, 0.20, 0, 'brass'));
        this.trackNodes(this.synth.playDrum(260,    now + 0.42, 0.08, 0.14, null, 'snare'));
        this.trackNodes(this.synth.playTone(698.46, now + 0.56, 0.22, 0.24, 0, 'brass'));
        this.trackNodes(this.synth.playDrum(110,    now + 0.56, 0.12, 0.20, null, 'kick'));

        // Final F-major fanfare chord
        this.trackNodes(this.synth.playTone(523.25, now + 0.86, 0.65, 0.16, 0, 'brass'));
        this.trackNodes(this.synth.playTone(698.46, now + 0.86, 0.65, 0.20, 0, 'brass'));
        this.trackNodes(this.synth.playTone(880.00, now + 0.86, 0.65, 0.18, 0, 'brass'));
        this.trackNodes(this.synth.playDrum(260,    now + 0.86, 0.16, 0.18, null, 'snare'));
        this.trackNodes(this.synth.playDrum(110,    now + 0.86, 0.14, 0.22, null, 'kick'));
    }

    // --- Particle Systems ---
    updateDustSpawner(dt, x, y) {
        this.dustSpawnTimer += dt;
        if (this.dustSpawnTimer < 0.14) return;
        this.dustSpawnTimer = 0;
        if (this.particles.length >= 90) return;

        this.particles.push({
            x,
            y,
            vx: -10 - Math.random() * 14,
            vy: -12 - Math.random() * 10,
            gravity: 30,
            size: 2,
            life: 0.35,
            color: [5, 4, 2]
        });
    }

    updateFoamSpawner(dt, interval) {
        this.foamSpawnTimer += dt;
        while (this.foamSpawnTimer >= interval) {
            this.foamSpawnTimer -= interval;
            if (this.particles.length >= 90) break;
            this.particles.push({
                x: this.layout.tapX,
                y: this.layout.tapY,
                vx: -38 + Math.random() * 28,
                vy: -42 - Math.random() * 52,
                gravity: 135,
                size: Math.random() > 0.4 ? 2 : 3,
                life: 0.65 + Math.random() * 0.45,
                color: Math.random() > 0.3 ? [7, 7, 7] : [7, 6, 1]
            });
        }
    }

    spawnWoodSplinters(x, y, count) {
        for (let i = 0; i < count; i++) {
            if (this.particles.length >= 90) break;
            this.particles.push({
                x,
                y,
                vx: (Math.random() - 0.5) * 85,
                vy: -30 - Math.random() * 55,
                gravity: 170,
                size: 2,
                life: 0.4 + Math.random() * 0.3,
                color: Math.random() > 0.4 ? [5, 3, 1] : [7, 5, 0]
            });
        }
    }

    spawnFountainBurst() {
        for (let i = 0; i < 24; i++) {
            if (this.particles.length >= 90) break;
            this.particles.push({
                x: this.layout.tapX,
                y: this.layout.tapY,
                vx: -55 + Math.random() * 65,
                vy: -55 - Math.random() * 65,
                gravity: 130,
                size: Math.random() > 0.3 ? 3 : 2,
                life: 0.8 + Math.random() * 0.4,
                color: Math.random() > 0.25 ? [7, 7, 7] : [7, 6, 1]
            });
        }
    }

    spawnConfettiBurst() {
        const confettiColors = [[7, 7, 7], [2, 5, 7], [7, 6, 1]];
        for (let i = 0; i < 22 + view.wing / 4; i++) {
            if (this.particles.length >= 90) break;
            this.particles.push({
                x: view.left + 40 + Math.random() * (view.width - 80),
                y: 26 + Math.random() * 24,
                vx: (Math.random() - 0.5) * 32,
                vy: 14 + Math.random() * 22,
                gravity: 18,
                size: 2,
                life: 1.5 + Math.random() * 0.9,
                color: confettiColors[i % confettiColors.length]
            });
        }
    }

    updateParticles(dt) {
        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt;
        });
        this.particles = this.particles.filter(p => p.life > 0 && p.y < 200);
    }

    // --- Rendering ---
    render() {
        const ctx = this.renderer.ctx;
        const beat = this.musicPlayer && this.musicPlayer.isPlaying
            ? this.musicPlayer.getCurrentBeat()
            : this.totalTimer * 2;
        const beatPulse = (beat % 1.0) < 0.28;

        // Shake offset applies ONLY to world layer (UI stays razor sharp)
        const shakeX = this.shakeTimer > 0 ? Math.floor((Math.random() - 0.5) * 5) : 0;
        const shakeY = this.shakeTimer > 0 ? Math.floor((Math.random() - 0.5) * 4) : 0;

        ctx.save();
        ctx.translate(shakeX, shakeY);

        // 1. The painted tent in the light of the moment, with everything that is far away
        const now = this.situation();
        const light = LIGHT[now.mood];
        if (!this.painting.draw(ctx, now)) this.renderer.clear('#181008');
        this.renderSpotlights(ctx, now);
        inLight(ctx, light.edge, () => drawCow(ctx, now, this.keg?.[now.mood]));
        this.renderBand(ctx, now, light);

        // 2. The hall: mugs in the hands of the painted guests, the same again in every bay, whoever gets up
        // there, then the tables at the front, with the waitress in the aisle behind them, and hats
        inLight(ctx, light.hall, () => this.hall.drawMugs(ctx, { beat: now.beat, pulse: beatPulse && now.mood === 'calm', wild: this.subState === INTRO_STATES.FOUNTAIN, time: now.time }));
        drawBays(ctx, shakeX, shakeY);
        inLight(ctx, light.hall, () => this.hall.draw(ctx, now.beat));
        drawSmoke(ctx, this.totalTimer, now.mood === 'party');
        this.renderLanternGlow(ctx, beat, beatPulse);
        inLight(ctx, light.edge, () => {
            drawClock(ctx, now);
            drawSparrows(ctx, now);
        });
        inLight(ctx, light.hall, () => {
            this.crowd.draw(ctx, {
                beat: now.beat, march: this.marches() ? this.score().beat ?? this.totalTimer * 2 : null,
                mood: this.sinceMiss < 0.9 ? 'shock' : now.mood, betweenRows: () => drawWaitress(ctx, this.totalTimer)
            });
            this.hall.drawHats(ctx);
        });

        // 3. On the stage: the lady stands slightly upstage, behind the master of ceremonies
        this.renderLeads(ctx, now);

        // Masskrug under the faucet, in front of whoever stands at the keg, and where it runs over
        drawOverflow(ctx, now);
        this.renderBeerMugAndStream(ctx);
        inLight(ctx, light.edge, () => drawBather(ctx, now, this.painting.sheet(now.mood)));

        // 4. Particles (dust, wood splinters, beer foam, confetti)
        this.particles.forEach(p => {
            ctx.fillStyle = this.renderer.atari9BitToRgb(p.color);
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });

        // 5. Nearer than everything else: the posts between the bays
        const nearest = this.painting.sheet(now.mood === 'hush' ? 'dark' : 'plain');
        drawPosts(ctx, nearest);
        if (nearest) inLight(ctx, light.edge, () => drawPostThings(ctx, now));

        ctx.restore();

        this.renderFlash(ctx);

        // 6. Crisp UI Overlays (never shake)
        this.renderUI(ctx);

        // 7. Atari Scanline Wipe (Opening / Exit)
        this.renderWipeOverlay(ctx);
    }

    /** The band in the shade, and what of it is in the spotlight. */
    renderBand(ctx, { mood, beat }, light) {
        const play = (backdrop) => {
            this.tent.drawDecoration(ctx);
            this.band.draw(ctx, { ...this.score(), swaying: beat !== null, ready: mood === 'hush', backdrop });
        };
        inLight(ctx, light.band, () => play(light.backdrop));
        if (this.spot.x < 130) return;
        const [x, y] = [this.spot.x, this.spot.y - 24];
        if (light.rim !== light.backdrop) inOval(ctx, x, y, 24, 29, () => inLight(ctx, light.rim, () => play(light.rim))); // two steps: there is no soft edge without them
        inOval(ctx, x, y, 21, 26, () => inLight(ctx, null, () => play(null)));
        if (mood === 'hush') inOval(ctx, this.maidX, this.layout.dirndlY - 24, 14, 25, () => inLight(ctx, light.rim, () => play(light.rim)));
    }

    marches() {
        return [INTRO_STATES.OPENING, INTRO_STATES.RUN_IN, INTRO_STATES.CLIMB, INTRO_STATES.STAGE_WALK].includes(this.subState);
    }

    renderLeads(ctx, { mood, time }) {
        const { maid, master, maidX, runnerX, runnerY, finale } = this;
        const herY = this.layout.dirndlY + (maidX > HER_PLACE ? Math.round(((maidX - HER_PLACE) / 40) * 3) : 0); // she comes to the front
        this.painting.shadow(ctx, maidX, herY, 24, -2);
        if (runnerX > 0) this.painting.shadow(ctx, runnerX, runnerY, 26, -2);
        inLight(ctx, mood === 'hush' ? 'dusk' : null, () => maid.draw(ctx, maidX, herY, { flip: this.maidFlip }));
        master.draw(ctx, runnerX, runnerY, { flip: this.masterFlip, blush: this.blush });
        if (this.subState !== INTRO_STATES.FINALE || !finale) return;
        const { emote, she, part } = finale;
        if (emote) drawFeeling(ctx, emote, Math.round(runnerX) + 10, runnerY - 47, time); // where there is no trumpet
        if (she === 'kiss') drawKiss(ctx, [maidX + 18, herY - 28], [runnerX - 7, runnerY - 28], (part - 0.3) / 0.8);
        if (she === 'drink' && part % 0.7 < 0.5) drawBubble(ctx, 'EX!', 62, 92, [30, 90]); // the whole tent
        if (she === 'ahh') drawBubble(ctx, 'AAAH! NO OANE!', maidX + 2, herY - 40, [150, 248]);
    }

    /** The hit: every other pixel of the picture goes white, then every fourth. */
    renderFlash(ctx) {
        if (this.flashAlpha <= 0.08) return;
        const loose = this.flashAlpha < 0.35;
        this.flash ??= [0, 1].map((thin) => {
            const c = Object.assign(document.createElement('canvas'), { width: 4, height: 4 });
            const p = c.getContext('2d');
            p.fillStyle = this.renderer.atari9BitToRgb([7, 7, 5]);
            for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (thin ? (x + y * 2) % 4 === 0 : (x + y) % 2) p.fillRect(x, y, 1, 1);
            return ctx.createPattern(c, 'repeat');
        });
        ctx.fillStyle = this.flash[loose ? 1 : 0];
        ctx.fillRect(view.left, 23, view.width, 177);
    }

    /**
     * A follow spot, as in a circus: it waits on the stage, picks him up at the entrance, and never lets go of him until the
     * finale, where it belongs to whoever is more interesting just now. At the drum roll there is hardly anything else.
     */
    renderSpotlights(ctx, { mood, time }) {
        const { painting, spot, maidX } = this;
        const hers = [maidX, this.layout.dirndlY];
        if (mood === 'party') {
            const swing = Math.sin(Math.floor(time * 8) / 8 * 0.9);
            painting.spot(ctx, 176, 206 + swing * 30, 126, 44, { core: false });
            painting.spot(ctx, 268, 236 - swing * 34, 128, 44, { core: false });
        } else if (mood === 'hush') painting.spot(ctx, 200, ...hers, 24, { core: false });
        painting.spot(ctx, 236, spot.x, spot.y, mood === 'hush' ? 40 : 34);
    }

    /** The man at the spotlight has eyes and hands: he is quick, but not that quick. */
    moveSpot(dt) {
        const { spot, finale } = this;
        const target = this.subState === INTRO_STATES.FINALE && (finale?.beat > 9 || ['twirl', 'kiss'].includes(finale?.she)) ? [this.maidX, this.layout.dirndlY + 2]
            : this.runnerX > 4 ? [this.runnerX, this.runnerY] : [this.maidX, this.layout.dirndlY + 1];
        for (const [axis, to] of [['x', target[0]], ['y', target[1]]]) {
            const most = (axis === 'x' ? 190 : 90) * dt;
            spot[axis] += Math.max(-most, Math.min(most, to - spot[axis]));
        }
    }

    renderLanternGlow(ctx, beat, beatPulse) {
        const isParty = this.subState === INTRO_STATES.FOUNTAIN || this.subState === INTRO_STATES.FINALE;
        const chaseStep = Math.floor(beat * (isParty ? 2 : 1)) % 3;

        const dimHalo   = this.renderer.atari9BitToRgb([5, 2, 0]);
        const warmHalo  = this.renderer.atari9BitToRgb([7, 4, 0]);
        const brightTip = this.renderer.atari9BitToRgb([7, 7, 4]);
        const warmCore  = this.renderer.atari9BitToRgb([7, 6, 1]);

        // 1. Main string light along right rafter (pixel '+' halo + chase)
        this.stringLights.forEach(l => {
            const isActive = isParty
                ? (l.group === chaseStep || beatPulse)
                : (l.group === chaseStep);

            // Outer soft pixel halo cross
            ctx.fillStyle = isActive ? warmHalo : dimHalo;
            ctx.fillRect(l.x - 1, l.y, 3, 1);
            ctx.fillRect(l.x, l.y - 1, 1, 3);

            // Diagonal corner pixels only on active bright bulbs
            if (isActive) {
                ctx.fillStyle = dimHalo;
                ctx.fillRect(l.x - 2, l.y, 1, 1);
                ctx.fillRect(l.x + 2, l.y, 1, 1);
                ctx.fillRect(l.x, l.y - 2, 1, 1);
                ctx.fillRect(l.x, l.y + 2, 1, 1);
            }

            // Bulb core
            ctx.fillStyle = isActive ? brightTip : warmCore;
            ctx.fillRect(l.x, l.y, 1, 1);
        });

        // 2. Left chandelier candles (gentle organic flicker)
        const chandeliers = [0, ...bayShifts()].flatMap((shift) => this.chandelierLights
            .filter(({ x }) => !shift || (x < 93 && x + shift > view.left && x + shift < view.right))
            .map((l) => ({ ...l, x: l.x + shift })));
        chandeliers.forEach(l => {
            const flick = Math.sin(this.totalTimer * 7.5 + l.phase) > 0.25;
            ctx.fillStyle = flick ? warmHalo : dimHalo;
            ctx.fillRect(l.x - 1, l.y, 3, 1);
            ctx.fillRect(l.x, l.y - 1, 1, 3);
            ctx.fillStyle = flick ? brightTip : warmCore;
            ctx.fillRect(l.x, l.y, 1, 1);
        });

        // 3. Dim back garland twinkles (subtle depth layer)
        this.backGarland.forEach(l => {
            const glow = Math.sin(this.totalTimer * 4.2 + l.phase) > 0.1;
            ctx.fillStyle = glow ? warmCore : dimHalo;
            ctx.fillRect(l.x, l.y, 1, 1);
        });
    }

    renderBeerMugAndStream(ctx) {
        const mx = this.layout.mugX;
        const my = this.layout.mugY;

        // Show stream pouring from faucet into Masskrug once tapped
        if (this.tapOpen) {
            const wobble = Math.floor(Math.sin(this.totalTimer * 35) * 1);
            ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
            ctx.fillRect(this.layout.tapX - 1 + wobble, this.layout.tapY, 2, my - this.layout.tapY + 6);
            ctx.fillStyle = this.renderer.atari9BitToRgb([7, 7, 7]);
            ctx.fillRect(this.layout.tapX - 2, this.layout.tapY, 1, 2);
        }

        // Empty glass Masskrug frame sits under faucet once tapping starts
        if (
            this.subState === INTRO_STATES.TAP_CHALLENGE ||
            this.subState === INTRO_STATES.FOUNTAIN ||
            this.subState === INTRO_STATES.FINALE
        ) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(mx - 1, my - 1, 10, 12);
            ctx.fillStyle = this.renderer.atari9BitToRgb([5, 5, 5]);
            ctx.fillRect(mx, my, 8, 10);
            ctx.fillStyle = '#1a1208';
            ctx.fillRect(mx + 1, my + 1, 6, 8);
            // Small glass handle on the right side
            ctx.fillStyle = '#000000';
            ctx.fillRect(mx + 8, my + 2, 3, 6);
            ctx.fillStyle = this.renderer.atari9BitToRgb([5, 5, 5]);
            ctx.fillRect(mx + 8, my + 2, 2, 1);
            ctx.fillRect(mx + 9, my + 2, 1, 5);
            ctx.fillRect(mx + 8, my + 6, 2, 1);

            // Golden beer fill rising smoothly
            const fillH = Math.floor(this.beerFill * 8);
            if (fillH > 0) {
                ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
                ctx.fillRect(mx + 1, my + 9 - fillH, 6, fillH);
                // White foam head
                ctx.fillStyle = this.renderer.atari9BitToRgb([7, 7, 7]);
                const foamTop = Math.max(my - 1, my + 8 - fillH);
                ctx.fillRect(mx + 1, foamTop, 6, 2);
            }
        }
    }

    renderUI(ctx) {
        const [title, info] = {
            [INTRO_STATES.TAP_CHALLENGE]: ['OPENING CEREMONY', 'TAP THE KEG!'],
            [INTRO_STATES.FOUNTAIN]: ['BIERFEST GAMES', "O'ZAPFT IS!"],
            [INTRO_STATES.FINALE]: ['BIERFEST GAMES', "O'ZAPFT IS!"],
            [INTRO_STATES.TRANSITION]: ['BIERFEST GAMES', "O'ZAPFT IS!"]
        }[this.subState] ?? ['BIERFEST GAMES', '1988'];
        this.renderer.renderStatusHeader(title, info);

        const mobile = Boolean(window.app?.input?.isMobileMode());

        // Interactive Timing Bar during TAP_CHALLENGE
        if (this.subState === INTRO_STATES.TAP_CHALLENGE) {
            this.renderTimingBar(ctx);
            this.renderBottomBanner(ctx, mobile ? 'TAP TO SWING THE MALLET!' : 'SPACE: SWING MALLET!', '#00ff00');
            return;
        }

        // Rating badge & prompt in FINALE
        if (this.subState === INTRO_STATES.FINALE) {
            if (this.stateTimer < 4) { // then it has been read, and there is a scene behind it
                board(ctx, 82, 28, 156, 12);
                this.drawCenteredText(ctx, this.ratingText, 37, '#ffffff', 'bold 8px monospace');
            }
            this.renderBottomBanner(
                ctx,
                mobile ? 'TAP TO CONTINUE' : 'PRESS SPACE / START TO ENTER',
                Math.floor(this.totalTimer * 3) % 2 === 0 ? '#00ff00' : '#009224'
            );
            return;
        }

        // Entrance skip hint positioned cleanly on the RIGHT side so runner bottom-left stays visible
        if (
            this.subState === INTRO_STATES.OPENING ||
            this.subState === INTRO_STATES.RUN_IN ||
            this.subState === INTRO_STATES.CLIMB ||
            this.subState === INTRO_STATES.STAGE_WALK
        ) {
            if (Math.floor(this.totalTimer * 2.5) % 2 === 0) {
                board(ctx, 170, 183, 98, 10);
                ctx.fillStyle = '#00ff00';
                ctx.font = '7px monospace';
                ctx.textAlign = 'center';
                drawText(ctx, mobile ? 'TAP: JUMP TO KEG TAP' : 'SPACE: JUMP TO KEG TAP', 219, 191);
                ctx.textAlign = 'left';
            }
        }
    }

    /** A board with three enamelled fields, and a small mallet for a needle. */
    renderTimingBar(ctx) {
        const [x, y, wide, high] = [60, 29, 200, 9];
        board(ctx, x, y, wide, high);
        const field = (share, [r, g, b]) => { // light along the upper edge, shade along the lower one
            const w = Math.floor((wide * share) / 2) * 2;
            const left = x + (wide - w) / 2;
            box(ctx, [r, g, b], left, y, w, high);
            box(ctx, [r + 1, g + 1, b + 1], left, y, w, 1);
            box(ctx, [Math.max(0, r - 1), Math.max(0, g - 1), b], left, y + high - 2, w, 2);
            if (share < 1) for (const edge of [left - 1, left + w]) box(ctx, '#000000', edge, y, 1, high);
        };
        field(1, [5, 1, 0]);
        field(0.44, [6, 4, 0]);
        field(0.17, [2, 5, 1]);
        for (let i = 1; i < 20; i++) box(ctx, '#000000', x + i * 10, y + high - (i % 5 ? 2 : 4), 1, i % 5 ? 2 : 4);

        const at = x + 2 + Math.round(((Math.sin(this.needlePhase) + 1) / 2) * (wide - 5));
        box(ctx, '#000000', at - 6, y - 7, 13, 9);
        box(ctx, '#000000', at - 2, y, 5, high + 3);
        box(ctx, [6, 5, 3], at - 1, y, 3, high + 2);
        box(ctx, [4, 3, 1], at + 1, y, 1, high + 2);
        box(ctx, [5, 3, 1], at - 5, y - 6, 11, 7);
        box(ctx, [6, 4, 2], at - 5, y - 6, 11, 2);
        box(ctx, [3, 2, 0], at - 5, y, 11, 1);
        for (const band of [at - 4, at + 4]) box(ctx, [5, 5, 6], band, y - 6, 1, 7);

        if (!this.feedbackText) return;
        ctx.save(); // beside the clock: the cuckoo has something to say as well
        board(ctx, 156, y + 18, 114, 10);
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
        drawText(ctx, this.feedbackText, 213, y + 26);
        ctx.restore();
    }

    /** Beside the front table and the tub, which have something to show down there. */
    renderBottomBanner(ctx, text, color) {
        board(ctx, 104, 183, 168, 12);
        ctx.save();
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        drawText(ctx, text, 188, 192, 166);
        ctx.restore();
    }

    renderWipeOverlay(ctx) {
        const bandH = 10;
        let ratio = 0;

        if (this.subState === INTRO_STATES.OPENING) {
            ratio = Math.max(0, 1 - this.stateTimer / 0.75);
        } else if (this.subState === INTRO_STATES.TRANSITION) {
            ratio = Math.min(1, this.stateTimer / 0.42);
        }

        if (ratio <= 0) return;

        ctx.fillStyle = '#000000';
        const cover = Math.ceil(bandH * ratio);
        for (let y = 0; y < 200; y += bandH) {
            ctx.fillRect(view.left, y, view.width, cover);
        }
    }

    drawCenteredText(ctx, text, y, color, font = 'bold 8px monospace') {
        ctx.save();
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        drawText(ctx, text, 160, Math.floor(y));
        ctx.restore();
    }
}
