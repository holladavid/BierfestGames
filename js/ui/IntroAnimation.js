import AthleteAnimator from '../render/AthleteAnimator.js';
import { DEFAULT_LOOK } from '../shared/athlete/looks.js';
import { athleteSheet } from '../shared/athlete/sheet.js';
import { drawText } from '../render/PixelFont.js';
import BeerTent from '../shared/tent/BeerTent.js';
import BrassBand from '../shared/tent/BrassBand.js';
import SchunkelCrowd, { swayOffset } from '../shared/tent/SchunkelCrowd.js';
import { bayShifts, drawBays, drawPosts } from '../shared/tent/bays.js';
import { drawWaitress } from '../shared/tent/Waitress.js';
import { board } from '../shared/Hud.js';
import { playSnore } from '../shared/trickSounds.js';
import { view } from '../render/view.js';
import Painting, { drawSmoke } from './opening/painting.js';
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

/**
 * The entrance in seconds, cut to data/music/einzug.json (one bar per second): the call and the
 * run up while the tent is on show, then he marches in step until the last chord finds him at
 * the keg, where he stands for the rest of its bar.
 */
const ENTRANCE = { OPENING: 3, RUN_IN: 3.75, CLIMB: 2, STAGE_WALK: 3.25 };
const PACE = 136 / ENTRANCE.RUN_IN; // pixels per second on the way to the stairs
const LAST_CHORD = 1;
const MARCH_PACE = 0.4; // of the running animation: a step on every beat

/** Beer or Dirndl? Where he looks in the finale, in turn: [seconds, at her, emote]. */
export const GLANCES = [
    [1.9, false, null],
    [2.6, true, 'heart_red'],
    [1.0, false, 'heart_gold'],
    [1.1, true, 'question'],
    [0.6, false, 'question'],
    [2.8, true, 'heart_red'],
    [0.8, false, null]
];
const BLUSH_IN = 1.0; // seconds until his cheeks are red
const BLUSH_OUT = 0.6;

/** What he looks at `time` seconds into the finale. */
export function glanceAt(time) {
    let left = time % GLANCES.reduce((sum, [seconds]) => sum + seconds, 0);
    for (const [seconds, atHer, emote] of GLANCES) {
        if (left < seconds) return { atHer, emote };
        left -= seconds;
    }
    return { atHer: false, emote: null };
}

export default class IntroAnimation {
    constructor(renderer, synth, musicPlayer, assetLoader) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.assetLoader = assetLoader;
        this.athleteFlipX = false;
        this.dirndlFlipX = true; // Faces left while athlete approaches from the left
        this.finaleEmote = null; // null | 'heart_red' | 'heart_gold' | 'question'
        this.blush = 0; // 0..1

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
            dirndlX: 194, // Upstage beside the mic stand (athlete runs cleanly in front)
            dirndlY: 121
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

        // Hand-placed directly on real guest hands / silhouettes across 3 depth layers
        this.crowdMugs = [
        // Foreground (native 4x5 scale, warm outline, bright beer)
        { x: 44, y: 133, size: 'fg', phase: 0.5,  sway: false }, // Seated guest at front-left table
        { x: 57, y: 111, size: 'fg', phase: 0.0,  sway: true  }, // Raised fist of cheering guest in vest
            // Mid-ground (slightly muted gold)
            { x: 34,  y: 112, size: 'md', phase: 0.8,  sway: true  },
            { x: 88,  y: 108, size: 'md', phase: 0.35, sway: true  },

            // Far smoky silhouettes (subtle atmospheric tint)
            { x: 162, y: 84,  size: 'sm', phase: 0.15, sway: true  }, // Waving silhouette behind stage (left hand)
            { x: 201, y: 96,  size: 'sm', phase: 0.9,  sway: true  }, // Silhouette left of mic stand (above stage edge)
            { x: 28,  y: 95,  size: 'sm', phase: 0.4,  sway: true  },
            { x: 58,  y: 97,  size: 'sm', phase: 0.95, sway: true  },
            { x: 105, y: 94,  size: 'sm', phase: 0.2,  sway: true  }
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
        this.animator = null;

        this.dirndlAnimator = null;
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
    reset(introMusicAsset, dirndlJson = null, entranceTrack = null) {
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

        this.athleteFlipX = false;
        this.dirndlFlipX = true;
        this.finaleEmote = null;
        this.blush = 0;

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
        this.keg ||= bgImg ? cutKeg(bgImg) : null;

        const athlete = athleteSheet(DEFAULT_LOOK);
        this.animator = new AthleteAnimator(this.renderer.ctx, athlete.image, athlete.data);
        this.animator.setAnimation('run');

        const dirndlImg = this.assetLoader.get('dirndl_sheet');
        if (dirndlImg && dirndlJson) {
            this.dirndlAnimator = new AthleteAnimator(this.renderer.ctx, dirndlImg, dirndlJson);
            this.dirndlAnimator.spriteWidth = 32;
            this.dirndlAnimator.spriteHeight = 48;
            this.dirndlAnimator.setAnimation('cheer');
        } else {
            this.dirndlAnimator = null;
        }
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
            this.animator.setAnimation('windup');
            this.dirndlAnimator?.setAnimation('tense');
        } else if (newState === INTRO_STATES.FOUNTAIN) {
            this.runnerX = this.layout.standX;
            this.runnerY = this.layout.stageY;
            this.tapOpen = true;
            this.sinceTap = 0;
            this.beerFill = 0;
            this.shakeTimer = 0.25;
            this.flashAlpha = 0.65;
            this.dirndlAnimator?.setAnimation('clap');
            this.animator.setAnimation('triumph');
            this.spawnFountainBurst();
            this.spawnConfettiBurst();
            this.playBierzeltTusch();
            this.crowd.cheer();
            this.band.tusch();
            this.synth?.playCrowdCheerSFX?.(1.4);
        } else if (newState === INTRO_STATES.FINALE) {
            this.finaleLockTimer = 0.55;
            this.beerFill = 1;
            this.animator.setAnimation('triumph');
            this.dirndlAnimator?.setAnimation('clap');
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
                this.animator.setAnimation('run');
                const p = Math.min(1, this.stateTimer / ENTRANCE.RUN_IN);
                this.runnerX = this.layout.startX + p * (this.layout.stairStartX - this.layout.startX);
                this.runnerY = this.layout.floorY;
                this.updateDustSpawner(dt, this.runnerX - 6, this.runnerY - 1);
                if (p >= 1) this.enterState(INTRO_STATES.CLIMB);
                break;
            }

            case INTRO_STATES.CLIMB: {
                this.animator.setAnimation('climb');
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
                const p = Math.min(1, this.stateTimer / (ENTRANCE.STAGE_WALK - LAST_CHORD));
                this.animator.setAnimation(p < 1 ? 'run' : 'idle');
                this.runnerX = this.layout.stairEndX + p * (this.layout.standX - this.layout.stairEndX);
                this.runnerY = this.layout.stageStartY + p * (this.layout.stageY - this.layout.stageStartY);
                if (p < 1) this.updateDustSpawner(dt, this.runnerX - 6, this.runnerY - 1);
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

                // Comic indecisive double-take: beer vs. Dirndl lady, who makes him blush
                const { atHer, emote } = glanceAt(this.stateTimer);
                this.athleteFlipX = atHer;
                this.finaleEmote = emote;
                this.dirndlAnimator?.setAnimation(atHer ? 'cheer' : 'clap');
                this.blush = Math.max(0, Math.min(1, this.blush + (atHer ? dt / BLUSH_IN : -dt / BLUSH_OUT)));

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

        if (this.animator) {
            const marching = [INTRO_STATES.OPENING, INTRO_STATES.RUN_IN, INTRO_STATES.CLIMB, INTRO_STATES.STAGE_WALK].includes(this.subState);
            this.animator.update(marching ? dt * MARCH_PACE : dt);
        }

        // Dirndl lady tracks the athlete: look left until he passes her, then turn right
        this.dirndlFlipX = this.runnerX < this.layout.dirndlX;

        if (this.dirndlAnimator) {
            this.dirndlAnimator.update(dt);
        }

        this.crowd.update(dt, this.waltz());
        this.updateAnimals(dt);
        this.band.update(dt, { notes: this.musicPlayer?.getNotes?.(), beat: this.score().beat });
        if (this.subState !== INTRO_STATES.TRANSITION) this.trackNodes(this.tent.updateSounds(dt, this.synth));
        this.updateParticles(dt);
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
            sinceMiss: this.sinceMiss, sinceTap: this.sinceTap, runnerX: this.runnerX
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
                    this.dirndlAnimator?.setAnimation('tense');
                    this.swingPhase = 'ready';
                    this.animator.setAnimation('windup');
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
            this.swingTimer = 0.42;
            this.pendingTapOpen = false;
            this.animator.setAnimation('miss');
            this.feedbackText = 'BONK! TRY AGAIN!';
            this.sinceMiss = 0;
            this.playTapSFX('miss');
            playCuckoo(this.synth, 0.18); // everybody is a critic
            return;
        }

        this.swingPhase = 'swinging';
        this.pendingTapOpen = this.tapProgress >= 2;
        this.animator.setAnimation('strike');

        if (this.pendingTapOpen) {
            this.swingTimer = 0.22;
            this.shakeTimer = 0.22;
            this.flashAlpha = 0.55;
            this.spawnWoodSplinters(this.layout.tapX, this.layout.tapY, 12);
            this.playTapSFX('perfect');

            if (isAuto) {
                this.ratingText = 'AUTO-TAPPED! PROST!';
            } else if (this.hitCount === 1) {
                this.ratingText = 'MASTER TAPPER! (1 HIT)';
                this.dirndlAnimator?.setAnimation('clap');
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
        const bgImg = this.assetLoader ? this.assetLoader.get('stadium_bg') : null;
        const now = this.situation();
        if (!this.painting.draw(ctx, now)) this.renderer.clear('#181008');
        this.renderSpotlights(ctx, beat, now.mood);
        drawCow(ctx, now, this.keg);
        this.tent.drawDecoration(ctx);
        this.band.draw(ctx, {
            ...this.score(),
            swaying: this.waltz().beat !== undefined,
            ready: this.subState === INTRO_STATES.TAP_CHALLENGE
        });

        // 2. The hall: mugs in the hands of the painted guests, the same again in every bay, then
        // the tables at the front, with the waitress in the aisle behind them
        this.renderCrowdCheers(ctx, beat, beatPulse);
        drawBays(ctx, shakeX, shakeY);
        drawSmoke(ctx, this.totalTimer, now.mood === 'party');
        this.renderLanternGlow(ctx, beat, beatPulse);
        drawClock(ctx, now);
        drawSparrows(ctx, now);
        this.crowd.draw(ctx, { beat: now.beat, betweenRows: () => drawWaitress(ctx, this.totalTimer) });

        // 3. On the stage: the Dirndl lady stands slightly upstage, behind the athlete
        if (this.dirndlAnimator) {
            this.dirndlAnimator.draw(this.layout.dirndlX, this.layout.dirndlY, this.dirndlFlipX);
        }

        if (this.animator) {
            this.animator.draw(this.runnerX, this.runnerY, this.athleteFlipX);
            this.renderBlush(ctx);
            this.renderAthleteEmote(ctx);
        }

        // Masskrug under the faucet, in front of whoever stands at the keg, and where it runs over
        drawOverflow(ctx, now);
        this.renderBeerMugAndStream(ctx);
        drawBather(ctx, now, this.painting.sheet(now.mood));

        // 4. Particles (dust, wood splinters, beer foam, confetti)
        this.particles.forEach(p => {
            ctx.fillStyle = this.renderer.atari9BitToRgb(p.color);
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });

        // 5. Nearer than everything else: the posts between the bays
        drawPosts(ctx, bgImg);
        if (bgImg) drawPostThings(ctx, now);

        ctx.restore();

        this.renderFlash(ctx);

        // 6. Crisp UI Overlays (never shake)
        this.renderUI(ctx);

        // 7. Atari Scanline Wipe (Opening / Exit)
        this.renderWipeOverlay(ctx);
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

    /** On the stage, behind the band: the painting in brighter light. */
    renderSpotlights(ctx, beat, mood) {
        if (mood === 'party') {
            this.painting.beam(ctx, 178, 12, 224 + Math.cos(beat * 0.785 + 0.6) * 34, 64, 140);
            this.painting.beam(ctx, 262, 12, 262 + Math.sin(beat * 0.785) * 24, 74, 146);
        } else if (mood === 'hush') this.painting.beam(ctx, 266, 10, 268, 68, 146);
        else this.painting.beam(ctx, 274, 10, 276, 54, 140);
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

    renderCrowdCheers(ctx, beat, beatPulse) {
        const isCheering = this.subState === INTRO_STATES.FOUNTAIN;
        const danceBeat = this.waltz().beat; // from the finale on, the whole tent sways with the guests

        this.crowdMugs.forEach(c => {
            // Compact bounce so mugs stay naturally anchored to hands
            const amp = c.size === 'sm' ? 1 : 2;
            let lift = isCheering
                ? Math.floor(Math.abs(Math.sin(this.totalTimer * 8.0 + c.phase * 6.28)) * (amp + 0.5))
                : (beatPulse ? 1 : 0);
            let swayX = 0;
            if (danceBeat !== undefined) {
                // Rows lean against each other, like benches in a real tent
                swayX = c.sway ? swayOffset(danceBeat, 1, c.size === 'md' ? Math.PI : 0) : 0;
                lift = 0;
            }

            const mx = Math.floor(c.x + swayX);
            const my = Math.floor(c.y - lift);

            if (c.size === 'fg') {
                // Warm dark-brown outline matching the painted Bierzelt ink
                ctx.fillStyle = this.renderer.atari9BitToRgb([2, 1, 0]);
                ctx.fillRect(mx - 1, my - 1, 6, 6);
                // Small handle pixel on the right
                ctx.fillStyle = this.renderer.atari9BitToRgb([5, 5, 5]);
                ctx.fillRect(mx + 4, my + 1, 1, 2);
                // Beer body + amber shade + glass highlight
                ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
                ctx.fillRect(mx, my, 4, 4);
                ctx.fillStyle = this.renderer.atari9BitToRgb([6, 4, 0]);
                ctx.fillRect(mx + 3, my, 1, 4);
                ctx.fillStyle = this.renderer.atari9BitToRgb([7, 7, 5]);
                ctx.fillRect(mx + 1, my + 1, 1, 2);
                // Bottom glass rim
                ctx.fillStyle = this.renderer.atari9BitToRgb([5, 5, 5]);
                ctx.fillRect(mx, my + 4, 4, 1);
                // Foam cap + cream shadow
                ctx.fillStyle = this.renderer.atari9BitToRgb([7, 7, 7]);
                ctx.fillRect(mx - 1, my - 1, 5, 1);
                ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 4]);
                ctx.fillRect(mx, my, 3, 1);
            } else if (c.size === 'md') {
                // Slightly dimmer mid-ground mug
                ctx.fillStyle = this.renderer.atari9BitToRgb([2, 1, 0]);
                ctx.fillRect(mx - 1, my - 1, 5, 5);
                ctx.fillStyle = this.renderer.atari9BitToRgb([4, 4, 4]);
                ctx.fillRect(mx + 3, my + 1, 1, 2);
                ctx.fillStyle = this.renderer.atari9BitToRgb([6, 5, 1]);
                ctx.fillRect(mx, my, 3, 3);
                ctx.fillStyle = this.renderer.atari9BitToRgb([5, 3, 0]);
                ctx.fillRect(mx + 2, my, 1, 3);
                ctx.fillStyle = this.renderer.atari9BitToRgb([4, 4, 4]);
                ctx.fillRect(mx, my + 3, 3, 1);
                ctx.fillStyle = this.renderer.atari9BitToRgb([6, 6, 5]);
                ctx.fillRect(mx, my - 1, 3, 1);
            } else {
                // Far smoky silhouettes: soft atmospheric tint (no neon pop)
                ctx.fillStyle = this.renderer.atari9BitToRgb([4, 3, 1]);
                ctx.fillRect(mx, my, 3, 3);
                ctx.fillStyle = this.renderer.atari9BitToRgb([5, 5, 4]);
                ctx.fillRect(mx, my - 1, 3, 1);
                ctx.fillStyle = this.renderer.atari9BitToRgb([3, 2, 1]);
                ctx.fillRect(mx + 1, my + 3, 1, 1);
            }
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

    /** Red cheeks, laid over the face of the 'triumph' frames. */
    renderBlush(ctx) {
        if (this.blush < 0.25) return;
        const deep = this.blush > 0.65;
        const width = deep ? 3 : 2;
        const column = deep ? 23 : 24; // in the 48 x 48 cell, whose foot pivot is (24, 47)
        const row = 19 - this.animator.currentFrame;
        const x = this.athleteFlipX ? this.runnerX + 24 - column - width : this.runnerX - 24 + column;
        ctx.fillStyle = this.renderer.atari9BitToRgb(deep ? [7, 2, 2] : [7, 3, 2]);
        ctx.fillRect(Math.floor(x), Math.floor(this.runnerY) - 47 + row, width, 2);
    }

    renderAthleteEmote(ctx) {
        if (!this.finaleEmote) return;

        const bob = Math.floor(Math.sin(this.totalTimer * 8) * 1.5);
        const ex = Math.floor(this.runnerX - 3);
        const ey = Math.floor(this.runnerY - 47 + bob);

        if (this.finaleEmote === 'question') {
            // Crisp 3x5 retro pixel '?'
            const ink = '#000000';
            const fg = this.renderer.atari9BitToRgb([7, 7, 7]);
            ctx.fillStyle = ink;
            ctx.fillRect(ex + 1, ey - 1, 5, 7);
            ctx.fillStyle = fg;
            ctx.fillRect(ex + 2, ey, 3, 1);
            ctx.fillRect(ex + 4, ey + 1, 1, 1);
            ctx.fillRect(ex + 3, ey + 2, 1, 1);
            ctx.fillRect(ex + 3, ey + 4, 1, 1);
            return;
        }

        // Crisp 5x4 retro pixel heart (red for Dirndl, gold for beer!)
        const heartColor = this.finaleEmote === 'heart_red'
            ? this.renderer.atari9BitToRgb([7, 0, 1])
            : this.renderer.atari9BitToRgb([7, 6, 1]);

        ctx.fillStyle = '#000000';
        ctx.fillRect(ex, ey - 1, 7, 6);

        ctx.fillStyle = heartColor;
        ctx.fillRect(ex + 1, ey, 2, 2);
        ctx.fillRect(ex + 4, ey, 2, 2);
        ctx.fillRect(ex + 1, ey + 1, 5, 2);
        ctx.fillRect(ex + 2, ey + 3, 3, 1);
        ctx.fillRect(ex + 3, ey + 4, 1, 1);

        // Specular shine pixel
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 7, 7]);
        ctx.fillRect(ex + 1, ey, 1, 1);
    }

    renderUI(ctx) {
        // Top header strip
        ctx.fillStyle = '#000000';
        ctx.fillRect(view.left, 0, view.width, 22);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
        ctx.fillRect(view.left, 22, view.width, 1);

        const mobile = Boolean(window.app?.input?.isMobileMode());

        if (this.subState === INTRO_STATES.FOUNTAIN || this.subState === INTRO_STATES.FINALE) {
            this.drawCenteredText(ctx, "O'ZAPFT IS! - BIERFEST GAMES", 14, this.renderer.atari9BitToRgb([7, 6, 1]), 'bold 9px monospace');
        } else if (this.subState === INTRO_STATES.TAP_CHALLENGE) {
            this.drawCenteredText(ctx, 'OPENING CEREMONY - TAP THE KEG!', 14, '#ffffff', 'bold 8px monospace');
        } else {
            this.drawCenteredText(ctx, 'BIERFEST GAMES 1988', 14, '#ffffff', 'bold 9px monospace');
        }

        // Interactive Timing Bar during TAP_CHALLENGE
        if (this.subState === INTRO_STATES.TAP_CHALLENGE) {
            this.renderTimingBar(ctx);
            this.renderBottomBanner(ctx, mobile ? 'TAP TO SWING THE MALLET!' : 'SPACE: SWING MALLET!', '#00ff00');
            return;
        }

        // Rating badge & prompt in FINALE
        if (this.subState === INTRO_STATES.FINALE) {
            board(ctx, 82, 28, 156, 12);
            this.drawCenteredText(ctx, this.ratingText, 37, '#ffffff', 'bold 8px monospace');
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

    renderTimingBar(ctx) {
        const bx = 60;
        const by = 28;
        const bw = 200;
        const bh = 10;

        // Outer frame
        board(ctx, bx, by, bw, bh);

        // Red miss background
        ctx.fillStyle = this.renderer.atari9BitToRgb([6, 0, 0]);
        ctx.fillRect(bx, by, bw, bh);

        // Amber good zone (+-44%)
        const goodW = Math.floor(bw * 0.44);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 4, 0]);
        ctx.fillRect(bx + Math.floor((bw - goodW) / 2), by, goodW, bh);

        // Green sweet spot (+-17%)
        const perfW = Math.floor(bw * 0.17);
        ctx.fillStyle = this.renderer.atari9BitToRgb([0, 6, 1]);
        ctx.fillRect(bx + Math.floor((bw - perfW) / 2), by, perfW, bh);

        // Moving marker needle
        const marker = Math.sin(this.needlePhase);
        const mx = bx + Math.floor(((marker + 1) / 2) * (bw - 4));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx, by - 3, 4, bh + 6);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
        ctx.fillRect(mx + 1, by - 2, 2, bh + 4);

        // Feedback label beneath bar
        if (this.feedbackText) {
            ctx.save(); // beside the clock: the cuckoo has something to say as well
            ctx.fillStyle = '#000000';
            ctx.fillRect(152, by + 16, 122, 11);
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
            drawText(ctx, this.feedbackText, 213, by + 25);
            ctx.restore();
        }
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
