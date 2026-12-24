import DisciplineRun from '../DisciplineRun.js';
import { drawPub } from '../../shared/Pub.js';
import { drawCrowd } from '../../shared/Crowd.js';
import { drawActionButtons } from '../../shared/Hud.js';
import { drawScaffold, drawFunnelAndHose, drawChugger, drawBurpBubble } from './scene.js';
import { drawTelemetry, drawSwallowBar } from './hud.js';
import * as sounds from './sounds.js';

/**
 * Chug Siphon v2.1
 * - Smooth, readable 2-button rhythm: alternate A/B, hold through red SWALLOW, hit green OK!
 * - Multi-harmonic reactive beer waves sloshing inside the funnel on every gulp
 * - Seamless metallic/rubber funnel-to-hose collar clamp
 * - Progressive beer-belly swell (0% -> 100% drunk) + Elk-Roar MEGA BURP finale!
 * - Relieved C-major victory jingle with full 2.55s pause before showing the score card
 */
export default class ChugSiphonRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.time = 0;          // since the rules card: drives the animations
        this.started = false;
        this.finishedFor = null; // seconds since the funnel ran dry

        // Liquid & wave physics
        this.maxLiquid = 100.0;
        this.liquid = 100.0;
        this.displayLiquid = 100.0;
        this.waveEnergy = 0.15;
        this.wavePhase = 0;
        this.waveDir = 1;
        this.elapsed = 0;
        this.flowRate = 0;
        this.expectedButton = 'BUTTON_A';

        // Calmer, smoother swallow-phase rhythm state
        this.swallowTimer = 0;
        this.swallowDuration = 0.42;
        this.holdRatio = 0.52;
        this.readyTickPlayed = true;
        this.isBubbleSwallow = false;

        // Scripted air-bubble traps in final 30%
        this.bubbleTriggers = [72, 88];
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
        this.crowdCheerPlayed = false;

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
     * Base score for a run time: 10.0 up to 4.0 s, then -0.6 per second, never below 1.0.
     * A flawless bot needs about 3.4 s, so the 10.0 takes real reflexes.
     */
    static scoreForTime(time) {
        const raw = time <= 4.0 ? 10.0 : 10.0 - (time - 4.0) * 0.6;
        return Math.round(Math.max(1.0, raw) * 10) / 10;
    }

    get running() {
        return this.started && this.finishedFor === null;
    }

    get alarmed() {
        return this.chokeTimer > 0 || this.bubbleWarnTimer > 0;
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

        // Smooth beer surface catch-up & lively damped wave physics
        this.displayLiquid += (this.liquid - this.displayLiquid) * Math.min(1, dt * 8.5);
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

    begin() {
        this.started = true;
        this.waveEnergy = 0.7;
        this.say('CHUG!!', 0.7);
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

        if (justA && justB) {
            this.triggerChoke('BOTH KEYS!');
            return false;
        }
        if (justA || justB) return this.press(justA ? 'BUTTON_A' : 'BUTTON_B');
        return false;
    }

    /** One clean press; returns true when it empties the funnel. */
    press(pressed) {
        // 1. Pressing ANY button while still swallowing in red HOLD zone = CHOKE!
        if (this.swallowTimer > 0 && this.getSwallowProgress() < this.holdRatio) {
            this.triggerChoke(this.isBubbleSwallow ? 'BURP-CHOKE!' : 'TOO EARLY! COUGH!');
            return false;
        }

        // 2. Same button twice = CHOKE!
        if (pressed !== this.expectedButton) {
            this.triggerChoke('WRONG KEY! COUGH!');
            return false;
        }

        // 3. Clean gulp: check PERFECT zone boost!
        const hitPerfect = this.swallowTimer > 0 && this.getSwallowProgress() >= this.holdRatio;
        const prevBubble = this.isBubbleSwallow;

        this.expectedButton = pressed === 'BUTTON_A' ? 'BUTTON_B' : 'BUTTON_A';
        this.gulpCount++;
        this.combo = Math.min(14, this.combo + 1);
        this.throatBob = 1.0;

        // Slosh beer waves dynamically left/right on every gulp!
        this.waveDir = pressed === 'BUTTON_A' ? -1 : 1;
        this.waveEnergy = Math.min(1.6, this.waveEnergy + (hitPerfect ? 0.95 : 0.62));

        let drainBurst = 5.4;
        if (hitPerfect) {
            this.perfectCount++;
            drainBurst = prevBubble ? 8.0 : 6.9;
            this.flowRate = Math.min(14, 8.2 + this.combo * 0.45);
            this.perfectFlash = 1.0;
            const praise = this.perfectCount >= 3 ? `PERFECT x${this.combo}!` : 'PERFECT!';
            this.say(prevBubble ? 'CLUTCH GULP!' : praise, 0.58);
            this.spawnFunnelSplash(3);
        } else {
            this.flowRate = Math.min(9, 4.8 + this.combo * 0.22);
            this.spawnFunnelSplash(1);
        }

        this.liquid = Math.max(0, this.liquid - drainBurst);
        this.hosePulses.push({ t: 0.0, isAir: false });
        sounds.playGulp(this.synth, this.combo, hitPerfect);

        if (!this.crowdCheerPlayed && this.getDrunkProgress() >= 0.8 && this.combo >= 4) {
            this.crowdCheerPlayed = true;
            this.synth?.playCrowdCheerSFX?.(1.0);
        }

        if (this.liquid <= 0) return this.runDry();
        this.startNextSwallow();
        return false;
    }

    startNextSwallow() {
        const pct = this.getDrunkProgress() * 100;
        const bacJitter = Math.min(0.08, (this.player.promille || 0) * 0.03);

        const nextBubble = this.bubbleTriggers[this.triggeredBubbles];
        if (nextBubble !== undefined && pct >= nextBubble) {
            this.triggeredBubbles++;
            this.isBubbleSwallow = true;
            this.swallowDuration = 0.85; // ~0.58s HOLD, ~0.27s golden clutch OK!
            this.holdRatio = 0.68;
            this.bubbleWarnTimer = 0.85;
            this.funnelShake = 0.65;
            this.waveEnergy = 1.5;
            this.spawnFunnelSplash(5);
            this.say('BUBBLE! HOLD!', 0.82);
            this.hosePulses.push({ t: 0.0, isAir: true });
            sounds.playBubble(this.synth);
        } else {
            this.isBubbleSwallow = false;
            if (pct < 35) {
                // Phase 1: Relaxed, super readable (~200ms green window)
                this.swallowDuration = 0.42;
                this.holdRatio = 0.52;
            } else if (pct < 70) {
                // Phase 2: Gentle variable rhythm (~150-220ms green)
                const wave = Math.sin(this.gulpCount * 1.4) * 0.08;
                this.swallowDuration = 0.46 + wave + (Math.random() - 0.5) * bacJitter;
                this.holdRatio = 0.60;
            } else {
                // Phase 3: Final crunch (~150-210ms green)
                const wave = Math.cos(this.gulpCount * 1.9) * 0.09;
                this.swallowDuration = 0.52 + wave + (Math.random() - 0.5) * bacJitter;
                this.holdRatio = 0.66;
            }
        }

        this.swallowTimer = this.swallowDuration;
        this.readyTickPlayed = false;
    }

    triggerChoke(reason) {
        this.chokeCount++;
        this.combo = 0;
        this.flowRate = 0;
        this.swallowTimer = 0;
        this.isBubbleSwallow = false;
        this.chokeTimer = 1.25;
        this.shakeTimer = 0.25;
        this.waveEnergy = 1.1;
        this.say(reason, 1.15);
        sounds.playChoke(this.synth);

        for (let i = 0; i < 12; i++) {
            this.spawnSprayParticle(158, 118, i % 2 === 0 ? 1 : -1);
        }
    }

    runDry() {
        this.liquid = 0;
        this.swallowTimer = 0;
        this.isBubbleSwallow = false;
        this.finishedFor = 0;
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
            details: `PERF:${this.perfectCount}  ERR:${this.chokeCount}`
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
            this.particles.confetti();
            this.synth?.playCrowdCheerSFX?.(1.3);
        }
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
        if (this.isSwallowLocked()) {
            return { mode: 'split', labels: { a: 'HOLD', start: '—', b: 'HOLD', aDim: true, startDim: true, bDim: true } };
        }
        return super.controls();
    }

    crowdMood() {
        const t = this.finishedFor;
        if (t !== null && t >= 0.35 && t < 1.45) return 'shock';
        if (this.chokeTimer > 0) return 'choke';
        if ((t !== null && t >= 1.45) || this.combo >= 5 || this.flowRate > 9) return 'wild';
        return this.running ? 'playing' : 'calm';
    }

    render(ctx) {
        this.withShake(ctx, () => {
            drawPub(ctx, this.player, this.time);
            drawScaffold(ctx);
            drawCrowd(ctx, this.crowdMood(), this.time);
            drawFunnelAndHose(ctx, this);
            drawChugger(ctx, this);
            this.particles.draw(ctx);
        });

        drawTelemetry(ctx, this);

        const locked = this.isSwallowLocked();
        drawActionButtons(ctx, {
            next: this.running && this.chokeTimer <= 0 && !locked ? this.expectedButton : null,
            locked,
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
