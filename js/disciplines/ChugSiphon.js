import BaseDiscipline from './BaseDiscipline.js';

/**
 * Discipline 1: Chug Siphon v2.1 ("Trichter-Exen")
 * - Smooth, readable 2-button rhythm: alternate A/B, hold through red SWALLOW, hit green OK!
 * - Multi-harmonic reactive beer waves sloshing inside the funnel on every gulp
 * - Seamless metallic/rubber funnel-to-hose collar clamp
 * - Progressive beer-belly swell (0% -> 100% drunk) + Elk-Roar MEGA BURP finale!
 * - Relieved C-major victory jingle with full 2.55s pause before showing the score card
 */
const PHASE = {
    INTRO: 'INTRO',
    COUNTDOWN: 'COUNTDOWN',
    PLAYING: 'PLAYING',
    FINISHED: 'FINISHED'
};

const GULP_SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];

export default class ChugSiphon extends BaseDiscipline {
    constructor(renderer, synth, musicPlayer = null, lobby = null) {
        super(
            'trichter_exen',
            'CHUG SIPHON',
            'Alternate A/B! Wait out red HOLD, hit green OK!',
            0.4
        );
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.lobby = lobby;

        this.resetState();
        this.hosePoints = this.buildHosePoints();
    }

    resetState() {
        this.phase = PHASE.INTRO;
        this.phaseTimer = 0;
        this.totalTimer = 0;
        this.actionLock = 0.3;
        this.lastCountdownNum = 4;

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
        this.bubbles = [];
        this.particles = [];
        this.shakeTimer = 0;
        this.flashA = 0;
        this.flashB = 0;
        this.statusCallout = '';
        this.calloutTimer = 0;
        this.ratingText = '';
        this.finalScore = 0;

        // Finish burp animation state
        this.burpSfxPlayed = false;
        this.burpRumblePlayed = false;
        this.crowdCheerPlayed = false;
    }

    init(players, currentActivePlayerIndex = 0) {
        super.init(players, currentActivePlayerIndex);
        this.musicPlayer?.stop();
        this.resetState();
        this.spawnInitialBubbles();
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
            this.phase === PHASE.PLAYING &&
            this.chokeTimer <= 0 &&
            this.swallowTimer > 0 &&
            this.getSwallowProgress() < this.holdRatio
        );
    }

    isPerfectWindow() {
        return (
            this.phase === PHASE.PLAYING &&
            this.chokeTimer <= 0 &&
            this.swallowTimer > 0 &&
            this.getSwallowProgress() >= this.holdRatio
        );
    }

    spawnInitialBubbles() {
        this.bubbles = [];
        for (let i = 0; i < 12; i++) {
            this.bubbles.push({
                x: -24 + Math.random() * 48,
                y: Math.random(),
                speed: 0.22 + Math.random() * 0.40
            });
        }
    }

    buildHosePoints() {
        const pts = [];
        const pushLine = (x0, y0, x1, y1) => {
            const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
            for (let i = 0; i <= steps; i++) {
                const t = i / steps;
                pts.push({
                    x: Math.round(x0 + (x1 - x0) * t),
                    y: Math.round(y0 + (y1 - y0) * t)
                });
            }
        };
        // Starts slightly inside the funnel clamp collar (y = 82) for a seamless joint
        pushLine(160, 82, 160, 89);
        pushLine(160, 89, 170, 91);
        pushLine(170, 91, 176, 96);
        pushLine(176, 96, 176, 112);
        pushLine(176, 112, 172, 116);
        pushLine(172, 116, 162, 116);
        return pts;
    }

    update(dt, input) {
        this.phaseTimer += dt;
        this.totalTimer += dt;

        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);
        if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.funnelShake > 0) this.funnelShake = Math.max(0, this.funnelShake - dt);
        if (this.bubbleWarnTimer > 0) this.bubbleWarnTimer = Math.max(0, this.bubbleWarnTimer - dt);
        if (this.throatBob > 0) this.throatBob = Math.max(0, this.throatBob - dt * 3.0);
        if (this.perfectFlash > 0) this.perfectFlash = Math.max(0, this.perfectFlash - dt * 3.5);
        if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 4);
        if (this.flashB > 0) this.flashB = Math.max(0, this.flashB - dt * 4);
        if (this.calloutTimer > 0) {
            this.calloutTimer = Math.max(0, this.calloutTimer - dt);
            if (this.calloutTimer <= 0) this.statusCallout = '';
        }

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
        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt;
        });
        this.particles = this.particles.filter(p => p.life > 0 && p.y < 200);

        if (this.phase === PHASE.INTRO) {
            if (this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'))) {
                this.synth.playSelectSFX();
                this.phase = PHASE.COUNTDOWN;
                this.phaseTimer = 0;
                this.lastCountdownNum = 4;
            }
            return;
        }

        if (this.phase === PHASE.COUNTDOWN) {
            const remaining = Math.ceil(2.4 - this.phaseTimer);
            if (remaining < this.lastCountdownNum && remaining >= 1) {
                this.lastCountdownNum = remaining;
                this.playCountdownBeep(false);
            }
            if (this.phaseTimer >= 2.4) {
                this.playCountdownBeep(true);
                this.phase = PHASE.PLAYING;
                this.phaseTimer = 0;
                this.waveEnergy = 0.7;
                this.statusCallout = 'CHUG!!';
                this.calloutTimer = 0.7;
            }
            return;
        }

        if (this.phase === PHASE.PLAYING) {
            this.updatePlaying(dt, input);
            return;
        }

        if (this.phase === PHASE.FINISHED) {
            this.updateFinishedBurp(dt);
            if (this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'))) {
                this.synth.playConfirmSFX();
                this.finished = true;
            }
        }
    }

    updatePlaying(dt, input) {
        this.elapsed += dt;
        const pct = this.getDrunkProgress() * 100;

        // Rising adrenaline heartbeat kick after 35% consumed
        if (pct >= 35 && this.chokeTimer <= 0) {
            const hbInterval = pct >= 70 ? 0.48 : 0.72;
            this.heartbeatTimer += dt;
            if (this.heartbeatTimer >= hbInterval) {
                this.heartbeatTimer -= hbInterval;
                this.playHeartbeatSFX(pct >= 70 ? 0.13 : 0.08);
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
            return;
        }

        // Update active swallow timer & audible ready tick
        if (this.swallowTimer > 0) {
            this.swallowTimer = Math.max(0, this.swallowTimer - dt);
            if (!this.readyTickPlayed && this.getSwallowProgress() >= this.holdRatio) {
                this.readyTickPlayed = true;
                this.playReadyTickSFX();
            }
        }

        // Continuous smooth flow momentum (gentle decay matching calmer pace)
        this.liquid = Math.max(0, this.liquid - this.flowRate * dt);
        this.flowRate = Math.max(0, this.flowRate - 12 * dt);

        if (this.liquid <= 0) {
            this.finishRun();
            return;
        }

        const justA = input.isJustPressed('BUTTON_A');
        const justB = input.isJustPressed('BUTTON_B');
        if (justA) this.flashA = 1;
        if (justB) this.flashB = 1;

        if (justA && justB) {
            this.triggerChoke('BOTH KEYS!');
            return;
        }

        if (justA || justB) {
            const pressed = justA ? 'BUTTON_A' : 'BUTTON_B';

            // 1. Pressing ANY button while still swallowing in red HOLD zone = CHOKE!
            if (this.swallowTimer > 0 && this.getSwallowProgress() < this.holdRatio) {
                this.triggerChoke(this.isBubbleSwallow ? 'BURP-CHOKE!' : 'TOO EARLY! COUGH!');
                return;
            }

            // 2. Same button twice = CHOKE!
            if (pressed !== this.expectedButton) {
                this.triggerChoke('WRONG KEY! COUGH!');
                return;
            }

            // 3. Clean gulp — check PERFECT zone boost!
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
                this.statusCallout = prevBubble
                    ? 'CLUTCH GULP!'
                    : (this.perfectCount >= 3 ? `PERFECT x${this.combo}!` : 'PERFECT!');
                this.calloutTimer = 0.58;
                this.spawnFunnelSplash(3);
            } else {
                this.flowRate = Math.min(9, 4.8 + this.combo * 0.22);
                this.spawnFunnelSplash(1);
            }

            this.liquid = Math.max(0, this.liquid - drainBurst);
            this.hosePulses.push({ t: 0.0, isAir: false });
            this.playGulpSFX(this.combo, hitPerfect);

            if (!this.crowdCheerPlayed && this.getDrunkProgress() >= 0.8 && this.combo >= 4) {
                this.crowdCheerPlayed = true;
                this.synth?.playCrowdCheerSFX?.(1.0);
            }

            if (this.liquid <= 0) {
                this.finishRun();
                return;
            }

            this.startNextSwallow();
        }
    }

    startNextSwallow() {
        const pct = this.getDrunkProgress() * 100;
        const playerBac = this.getActivePlayer().promille || 0;
        const bacJitter = Math.min(0.08, playerBac * 0.03);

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
            this.statusCallout = 'BUBBLE! HOLD!';
            this.calloutTimer = 0.82;
            this.hosePulses.push({ t: 0.0, isAir: true });
            this.playBubbleSFX();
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

    /**
     * Base score for a run time: 10.0 up to 4.0 s, then -0.6 per second, never below 1.0.
     * A flawless bot needs about 3.4 s, so the 10.0 takes real reflexes.
     */
    static scoreForTime(time) {
        const raw = time <= 4.0 ? 10.0 : 10.0 - (time - 4.0) * 0.6;
        return Math.round(Math.max(1.0, raw) * 10) / 10;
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
        this.statusCallout = reason;
        this.calloutTimer = 1.15;
        this.playChokeSFX();

        for (let i = 0; i < 12; i++) {
            this.spawnSprayParticle(158, 118, i % 2 === 0 ? 1 : -1);
        }
    }

    finishRun() {
        this.phase = PHASE.FINISHED;
        this.phaseTimer = 0;
        this.actionLock = 2.65; // Full pause to enjoy Elk-Roar Burp + Victory Jingle!
        this.liquid = 0;
        this.swallowTimer = 0;
        this.isBubbleSwallow = false;
        this.statusCallout = '';
        this.burpRumblePlayed = false;
        this.burpSfxPlayed = false;

        const time = Math.round(this.elapsed * 100) / 100;
        this.finalScore = ChugSiphon.scoreForTime(time);

        if (this.finalScore >= 9.5) this.ratingText = 'LEGENDARY CHUGGER!';
        else if (this.finalScore >= 8.0) this.ratingText = 'CLEAN SIPHON!';
        else if (this.finalScore >= 6.0) this.ratingText = 'SOLID GULPING!';
        else this.ratingText = 'COUGHING CONTEST!';

        const player = this.getActivePlayer();
        this.scores[player.id] = this.finalScore;
        this.lastResult = {
            player_id: player.id,
            player_name: player.name,
            sponsor: player.sponsor,
            raw_value: time,
            unit: 'seconds',
            calculated_score: this.finalScore,
            chokes: this.chokeCount,
            perfects: this.perfectCount,
            promille_added: this.promilleDelta
        };
        this.results.push(this.lastResult);
    }

    updateFinishedBurp() {
        const t = this.phaseTimer;

        if (!this.burpRumblePlayed) {
            this.burpRumblePlayed = true;
            this.playBellyRumbleSFX();
        }

        if (t >= 0.35 && !this.burpSfxPlayed) {
            this.burpSfxPlayed = true;
            this.shakeTimer = 0.38;
            this.playMegaBurpSFX();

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
            this.spawnConfetti();
            this.synth?.playCrowdCheerSFX?.(1.3);
        }
    }

    // --- Sound Effects (100% WebAudio YM2149) ---
    playCountdownBeep(isGo) {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        if (isGo) {
            this.synth.playTone(880, now, 0.25, 0.26, 0, 'trumpet');
            this.synth.playTone(1174, now + 0.03, 0.22, 0.16, 0, 'lead');
        } else {
            this.synth.playTone(440, now, 0.10, 0.70, 0, 'lead');
        }
    }

    playGulpSFX(combo, isPerfect) {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        const note = GULP_SCALE[Math.min(GULP_SCALE.length - 1, Math.floor(combo / 2))];
        // The bass is the "glug"; the pluck an octave up is what a phone speaker can play.
        this.synth.playTone(note * 0.7, now, 0.06, isPerfect ? 0.20 : 0.24, 0, 'bass');
        this.synth.playTone(note * 2, now + 0.015, 0.07, isPerfect ? 0.30 : 0.24, 0, 'pluck', null, 0, { echo: 0, pan: 0 });
        if (isPerfect) {
            this.synth.playTone(note, now + 0.02, 0.09, 0.30, 0, 'marimba');
            this.synth.playTone(note * 1.5, now + 0.04, 0.07, 0.20, 0, 'whistle');
        }
    }

    playReadyTickSFX() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        // "You may tap again": the most important sound of the run, so short, high and loud.
        this.synth.playTone(1568, now, 0.045, 0.70, 0, 'lead', null, 0, { echo: 0 });
    }

    playBubbleSFX() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        this.synth.playTone(250, now, 0.06, 0.20, 0, 'marimba');
        this.synth.playTone(360, now + 0.07, 0.06, 0.22, 0, 'marimba');
        this.synth.playTone(490, now + 0.14, 0.08, 0.24, 0, 'marimba');
    }

    playHeartbeatSFX(vol = 0.12) {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        // Phone speakers drop the kick, so each beat also gets a mid-range knock.
        [[0, 95, 0.09, vol], [0.14, 85, 0.07, vol * 0.65]].forEach(([delay, freq, length, level]) => {
            this.synth.playDrum(freq, now + delay, length, level * 1.8, null, 'kick');
            this.synth.playNoise(now + delay, 0.04, level * 2.2, null, 750, 'bandpass', 2);
        });
    }

    playChokeSFX() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        this.synth.playTone(160, now, 0.14, 0.26, 0, 'lead');
        this.synth.playTone(110, now + 0.10, 0.20, 0.26, 0, 'lead');
        this.synth.playNoise(now, 0.28, 0.20, null, 1400, 'bandpass');
    }

    playBellyRumbleSFX() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        this.synth.playTone(88, now, 0.28, 0.22, 0, 'bass', null, 0.8);
    }

    playMegaBurpSFX() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;

        const ctx = this.synth.ctx;
        const now = ctx.currentTime;
        const dest = this.synth.masterInput || this.synth.masterGain || ctx.destination;

        // 1. Authentic guttural "Elk-Roar" Burp (0.00 -> 0.56s)
        const voice = ctx.createOscillator();
        voice.type = 'sawtooth';
        voice.frequency.setValueAtTime(142, now);
        voice.frequency.exponentialRampToValueAtTime(82, now + 0.22);
        voice.frequency.exponentialRampToValueAtTime(56, now + 0.54);

        const rattle = ctx.createOscillator();
        rattle.type = 'triangle';
        rattle.frequency.setValueAtTime(34, now);
        rattle.frequency.linearRampToValueAtTime(24, now + 0.52);
        const rattleGain = ctx.createGain();
        rattleGain.gain.setValueAtTime(26, now);
        rattleGain.gain.linearRampToValueAtTime(16, now + 0.50);
        rattle.connect(rattleGain);
        rattleGain.connect(voice.frequency);

        const formant = ctx.createBiquadFilter();
        formant.type = 'bandpass';
        formant.Q.setValueAtTime(5.2, now);
        formant.frequency.setValueAtTime(340, now);
        formant.frequency.linearRampToValueAtTime(640, now + 0.16);
        formant.frequency.exponentialRampToValueAtTime(250, now + 0.54);

        const burpEnv = ctx.createGain();
        burpEnv.gain.setValueAtTime(0.001, now);
        burpEnv.gain.linearRampToValueAtTime(0.55, now + 0.045);
        burpEnv.gain.setValueAtTime(0.46, now + 0.30);
        burpEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

        const sub = ctx.createOscillator();
        sub.type = 'square';
        sub.frequency.setValueAtTime(71, now);
        sub.frequency.exponentialRampToValueAtTime(42, now + 0.50);
        const subGain = ctx.createGain();
        subGain.gain.setValueAtTime(0.18, now);
        sub.connect(subGain);
        subGain.connect(formant);

        voice.connect(formant);
        formant.connect(burpEnv);
        burpEnv.connect(dest);

        voice.onended = () => {
            [voice, sub, rattle, rattleGain, subGain, formant, burpEnv].forEach(n => {
                try { n.disconnect(); } catch (_) {}
            });
        };

        voice.start(now);
        sub.start(now);
        rattle.start(now);
        voice.stop(now + 0.58);
        sub.stop(now + 0.56);
        rattle.stop(now + 0.58);

        this.synth.playNoise(now + 0.02, 0.50, 0.18, dest, 520, 'bandpass', 2.2);

        // 2. Relieved joyful C-major victory jingle (0.68 -> 2.31s)
        const t = now + 0.68;
        this.synth.playTone(392.00, t + 0.00, 0.10, 0.18, 0, 'trumpet');
        this.synth.playTone(523.25, t + 0.11, 0.10, 0.20, 0, 'trumpet');
        this.synth.playTone(659.25, t + 0.22, 0.10, 0.20, 0, 'trumpet');

        this.synth.playTone(783.99, t + 0.33, 0.22, 0.24, 0, 'trumpet');
        this.synth.playTone(261.63, t + 0.33, 0.22, 0.18, 0, 'bass');
        this.synth.playDrum(110,    t + 0.33, 0.12, 0.20, null, 'kick');
        this.synth.playDrum(260,    t + 0.33, 0.08, 0.14, null, 'clap');

        this.synth.playTone(659.25, t + 0.57, 0.10, 0.18, 0, 'whistle');
        this.synth.playTone(783.99, t + 0.69, 0.10, 0.20, 0, 'whistle');

        this.synth.playTone(1046.50, t + 0.81, 0.82, 0.18, 0, 'whistle');
        this.synth.playTone(783.99,  t + 0.81, 0.82, 0.14, 0, 'brass');
        this.synth.playTone(659.25,  t + 0.81, 0.82, 0.16, 0, 'brass');
        this.synth.playTone(130.81,  t + 0.81, 0.82, 0.22, 0, 'bass');
        this.synth.playDrum(110,     t + 0.81, 0.14, 0.22, null, 'kick');
        this.synth.playDrum(260,     t + 0.81, 0.10, 0.16, null, 'clap');
    }

    spawnFunnelSplash(count) {
        const fillRatio = Math.max(0.05, Math.min(1, this.displayLiquid / this.maxLiquid));
        const topY = 42;
        const h = 42;
        const surfY = topY + Math.floor(h * (1 - fillRatio));
        const halfW = Math.max(6, Math.floor(32 * fillRatio));

        for (let i = 0; i < count; i++) {
            if (this.particles.length >= 85) break;
            this.particles.push({
                x: 160 + (Math.random() - 0.5) * halfW * 1.4,
                y: surfY,
                vx: (Math.random() - 0.5) * 32 + this.waveDir * 12,
                vy: -22 - Math.random() * 24,
                gravity: 110,
                size: i === 0 ? 2 : 1,
                life: 0.35 + Math.random() * 0.2,
                color: i % 2 === 0 ? [7, 7, 7] : [7, 6, 1]
            });
        }
    }

    spawnSprayParticle(x, y, dirX) {
        if (this.particles.length >= 85) return;
        this.particles.push({
            x,
            y,
            vx: dirX * (28 + Math.random() * 55),
            vy: -25 - Math.random() * 35,
            gravity: 130,
            size: Math.random() > 0.4 ? 2 : 3,
            life: 0.45 + Math.random() * 0.3,
            color: Math.random() > 0.35 ? [7, 7, 7] : [7, 6, 1]
        });
    }

    spawnConfetti() {
        const colors = [[7, 7, 7], [7, 6, 1], [2, 5, 7], [0, 7, 2]];
        for (let i = 0; i < 20; i++) {
            this.particles.push({
                x: 100 + Math.random() * 120,
                y: 30 + Math.random() * 20,
                vx: (Math.random() - 0.5) * 45,
                vy: -20 - Math.random() * 25,
                gravity: 65,
                size: 2,
                life: 1.2 + Math.random() * 0.6,
                color: colors[i % colors.length]
            });
        }
    }

    rgb(triplet) {
        return this.renderer.atari9BitToRgb(triplet);
    }

    render(ctx) {
        const player = this.getActivePlayer();
        const shakeX = this.shakeTimer > 0 ? Math.floor((Math.random() - 0.5) * 5) : 0;
        const shakeY = this.shakeTimer > 0 ? Math.floor((Math.random() - 0.5) * 4) : 0;

        ctx.save();
        ctx.translate(shakeX, shakeY);

        this.renderPubBackdrop(ctx, player);
        this.renderFunnelAndHose(ctx);
        this.renderChuggerAthlete(ctx);

        this.particles.forEach(p => {
            ctx.fillStyle = this.rgb(p.color);
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });

        ctx.restore();

        this.renderer.renderStatusHeader('CHUG SIPHON', `${player.name.slice(0, 10)}`);
        this.renderTelemetryBox(ctx);
        this.renderKeyPrompts(ctx);
        this.renderSwallowBarOrName(ctx, player);

        // Burp bubble goes on top of particles and HUD so it can be read
        if (this.phase === PHASE.FINISHED && this.phaseTimer >= 0.35 && this.phaseTimer < 1.55) {
            this.renderBurpBubble(ctx);
        }

        // Status line directly under the header: free of the figure and the readouts
        if (this.statusCallout && this.phase !== PHASE.FINISHED) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
            ctx.fillRect(98, 26, 120, 14);
            const isWarn = this.chokeTimer > 0 || this.bubbleWarnTimer > 0;
            ctx.strokeStyle = isWarn ? this.rgb([7, 0, 0]) : this.rgb([0, 7, 2]);
            ctx.strokeRect(98, 26, 120, 14);
            ctx.fillStyle = isWarn ? this.rgb([7, 4, 0]) : this.rgb([7, 6, 1]);
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(this.statusCallout, 158, 36);
            ctx.textAlign = 'left';
        }

        if (this.phase === PHASE.INTRO) this.renderIntroOverlay(ctx, player);
        if (this.phase === PHASE.COUNTDOWN) this.renderCountdownOverlay(ctx);
        if (this.phase === PHASE.FINISHED && this.phaseTimer >= 2.55) {
            this.renderFinishedOverlay(ctx, player);
        }
    }

    renderPubBackdrop(ctx, player) {
        this.renderer.clear('#000000');

        ctx.fillStyle = this.rgb([1, 1, 2]);
        ctx.fillRect(0, 0, 320, 172);
        for (let x = 0; x < 320; x += 20) {
            ctx.fillStyle = (x / 20) % 2 === 0 ? this.rgb([2, 1, 0]) : this.rgb([3, 1, 0]);
            ctx.fillRect(x, 24, 19, 148);
            ctx.fillStyle = this.rgb([1, 0, 0]);
            ctx.fillRect(x + 19, 24, 1, 148);
        }

        for (let x = 0; x < 320; x += 16) {
            ctx.fillStyle = (x / 16) % 2 === 0 ? this.rgb([1, 4, 7]) : this.rgb([7, 7, 7]);
            ctx.fillRect(x, 24, 16, 4);
            ctx.fillRect(x + 2, 28, 12, 4);
            ctx.fillRect(x + 5, 32, 6, 3);
            ctx.fillRect(x + 7, 35, 2, 2);
        }

        // Framed sponsor pennant
        ctx.fillStyle = '#000000';
        ctx.fillRect(14, 41, 82, 18);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(15, 42, 80, 16);
        ctx.fillStyle = '#111111';
        ctx.fillRect(17, 44, 76, 12);
        if (player.sponsor && this.lobby) {
            this.lobby.renderMiniFlag(ctx, player.sponsor, 20, 47);
            ctx.fillStyle = player.sponsor.ui_accent || '#FFDB00';
            ctx.font = 'bold 6px monospace';
            ctx.fillText(player.sponsor.name.toUpperCase().slice(0, 10), 34, 52);
        }

        // Wooden shelf with bottles & mugs
        ctx.fillStyle = '#000000';
        ctx.fillRect(18, 76, 68, 5);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(19, 77, 66, 3);
        ctx.fillStyle = this.rgb([0, 4, 1]);
        ctx.fillRect(24, 67, 4, 9);
        ctx.fillRect(25, 64, 2, 3);
        ctx.fillStyle = this.rgb([6, 3, 0]);
        ctx.fillRect(32, 68, 4, 8);
        ctx.fillRect(33, 65, 2, 3);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(46, 71, 5, 5);
        ctx.fillRect(56, 71, 5, 5);
        ctx.fillStyle = this.rgb([7, 7, 7]);
        ctx.fillRect(46, 70, 5, 1);
        ctx.fillRect(56, 70, 5, 1);
        ctx.fillStyle = this.rgb([5, 3, 1]);
        ctx.fillRect(68, 69, 8, 7);
        ctx.fillStyle = this.rgb([5, 5, 5]);
        ctx.fillRect(68, 71, 8, 1);
        ctx.fillRect(68, 74, 8, 1);

        // Flickering wall lantern sconce
        const flick = Math.sin(this.totalTimer * 9) > 0.2;
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(49, 92, 6, 10);
        ctx.fillStyle = flick ? this.rgb([7, 6, 1]) : this.rgb([7, 4, 0]);
        ctx.fillRect(50, 94, 4, 6);
        ctx.fillStyle = flick ? this.rgb([7, 7, 4]) : this.rgb([7, 6, 1]);
        ctx.fillRect(51, 95, 2, 3);
        ctx.fillStyle = flick ? this.rgb([7, 4, 0]) : this.rgb([5, 2, 0]);
        ctx.fillRect(47, 96, 2, 1);
        ctx.fillRect(55, 96, 2, 1);
        ctx.fillRect(52, 90, 1, 2);

        // Wooden funnel scaffold + braces
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(108, 36, 6, 136);
        ctx.fillRect(206, 36, 6, 136);
        ctx.fillRect(104, 34, 112, 6);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(113, 36, 1, 136);
        ctx.fillRect(211, 36, 1, 136);
        for (let i = 0; i < 8; i++) {
            ctx.fillStyle = this.rgb([4, 2, 0]);
            ctx.fillRect(114 + i, 47 - i, 2, 2);
            ctx.fillRect(204 - i, 47 - i, 2, 2);
        }

        // Wooden tavern floor
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(0, 172, 320, 28);
        ctx.fillStyle = this.rgb([6, 4, 1]);
        ctx.fillRect(0, 172, 320, 2);
        ctx.fillStyle = this.rgb([3, 1, 0]);
        ctx.fillRect(0, 180, 320, 1);
        ctx.fillRect(0, 189, 320, 1);

        this.renderCrowd(ctx);
    }

    renderCrowd(ctx) {
        const isBurpBlast = this.phase === PHASE.FINISHED && this.phaseTimer >= 0.35 && this.phaseTimer < 1.45;
        const isWild = (this.phase === PHASE.FINISHED && this.phaseTimer >= 1.45) || this.combo >= 5 || this.flowRate > 9;
        const isChoking = this.chokeTimer > 0;
        const isPlaying = this.phase === PHASE.PLAYING;

        const guests = [
            { x: 18,  hair: [3, 1, 0], shirt: [1, 3, 6], hat: true,  braid: false, mugSide:  1, phase: 0.0 },
            { x: 48,  hair: [7, 6, 1], shirt: [6, 0, 1], hat: false, braid: true,  mugSide: -1, phase: 0.8 },
            { x: 78,  hair: [2, 1, 0], shirt: [0, 4, 1], hat: true,  braid: false, mugSide:  1, phase: 1.6 },
            { x: 230, hair: [4, 2, 0], shirt: [1, 3, 6], hat: false, braid: false, mugSide: -1, phase: 0.4 },
            { x: 262, hair: [7, 5, 1], shirt: [6, 0, 1], hat: false, braid: true,  mugSide:  1, phase: 1.2 },
            { x: 294, hair: [2, 1, 0], shirt: [4, 2, 0], hat: true,  braid: false, mugSide: -1, phase: 2.0 }
        ];

        guests.forEach(g => {
            let bounce = 0;
            if (isChoking || isBurpBlast) {
                bounce = 4;
            } else if (isWild) {
                bounce = -Math.floor(Math.abs(Math.sin(this.totalTimer * 9.5 + g.phase)) * 4);
            } else if (isPlaying) {
                bounce = -Math.floor(Math.abs(Math.sin(this.totalTimer * 5.0 + g.phase)) * 2);
            } else {
                bounce = -Math.floor(Math.abs(Math.sin(this.totalTimer * 2.2 + g.phase)) * 1);
            }

            const baseY = 186 + bounce;

            ctx.fillStyle = '#000000';
            ctx.fillRect(g.x - 8, baseY - 1, 16, 16);
            ctx.fillStyle = this.rgb(g.shirt);
            ctx.fillRect(g.x - 7, baseY, 14, 15);
            ctx.fillStyle = g.braid ? this.rgb([7, 7, 7]) : this.rgb([2, 1, 0]);
            ctx.fillRect(g.x - 4, baseY, 2, 12);
            ctx.fillRect(g.x + 2, baseY, 2, 12);

            ctx.fillStyle = '#000000';
            ctx.fillRect(g.x - 5, baseY - 9, 10, 9);
            ctx.fillStyle = this.rgb(g.hair);
            ctx.fillRect(g.x - 4, baseY - 8, 8, 7);
            ctx.fillStyle = this.rgb([6, 4, 2]);
            ctx.fillRect(g.x - 2, baseY - 2, 4, 2);

            if (g.hat) {
                ctx.fillStyle = '#000000';
                ctx.fillRect(g.x - 6, baseY - 11, 12, 3);
                ctx.fillStyle = this.rgb([0, 4, 1]);
                ctx.fillRect(g.x - 5, baseY - 10, 10, 2);
                ctx.fillRect(g.x - 4, baseY - 13, 8, 3);
                ctx.fillStyle = this.rgb([7, 7, 7]);
                ctx.fillRect(g.x + 4, baseY - 14, 1, 2);
            } else if (g.braid) {
                ctx.fillStyle = this.rgb(g.hair);
                ctx.fillRect(g.x - 5, baseY - 3, 2, 6);
                ctx.fillRect(g.x + 3, baseY - 3, 2, 6);
                ctx.fillStyle = this.rgb([6, 0, 1]);
                ctx.fillRect(g.x - 5, baseY + 2, 2, 1);
                ctx.fillRect(g.x + 3, baseY + 2, 2, 1);
            }

            if (isBurpBlast) {
                ctx.fillStyle = this.rgb([7, 6, 1]);
                ctx.fillRect(g.x - 1, baseY - 15, 2, 3);
                ctx.fillRect(g.x - 1, baseY - 11, 2, 1);
            } else if (!isChoking) {
                const armLift = isWild ? 5 : (isPlaying ? 2 : 0);
                const ax = g.mugSide > 0 ? g.x + 7 : g.x - 10;
                const ay = baseY - 5 - armLift;
                ctx.fillStyle = this.rgb(g.shirt);
                ctx.fillRect(ax, ay + 4, 3, 6 + armLift);
                ctx.fillStyle = this.rgb([7, 5, 3]);
                ctx.fillRect(ax, ay + 2, 3, 2);
                ctx.fillStyle = '#000000';
                ctx.fillRect(ax - 1, ay - 4, 5, 6);
                ctx.fillStyle = this.rgb([7, 6, 1]);
                ctx.fillRect(ax, ay - 2, 3, 3);
                ctx.fillStyle = this.rgb([7, 7, 7]);
                ctx.fillRect(ax, ay - 3, 3, 1);
            }
        });

        if (isWild && !isChoking && !isBurpBlast) {
            const flash = Math.floor(this.totalTimer * 4) % 2 === 0;
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.font = 'bold 7px monospace';
            ctx.fillText(flash ? 'EX!' : 'GO!', flash ? 32 : 270, 164);
        }
    }

    renderFunnelAndHose(ctx) {
        const fillRatio = Math.max(0, Math.min(1, this.displayLiquid / this.maxLiquid));
        const fShakeX = this.funnelShake > 0 ? Math.floor((Math.random() - 0.5) * 4) : 0;

        const topY = 42;
        const botY = 82;
        const h = botY - topY;
        const baseLiqDy = Math.floor(h * (1 - fillRatio));
        const waveAmp = 0.6 + this.waveEnergy * 3.4;

        // 1. Curved clear siphon hose drawn FIRST so it enters cleanly INSIDE the clamp collar!
        const pts = this.hosePoints;
        const innerColor = this.flowRate > 2 ? this.rgb([7, 6, 1]) : this.rgb([4, 4, 5]);

        ctx.fillStyle = '#000000';
        pts.forEach(p => ctx.fillRect(p.x - 3, p.y - 3, 6, 6));
        ctx.fillStyle = innerColor;
        pts.forEach(p => ctx.fillRect(p.x - 2, p.y - 2, 4, 4));
        ctx.fillStyle = this.rgb([7, 7, 6]);
        pts.forEach((p, idx) => {
            if (idx % 2 === 0) ctx.fillRect(p.x - 1, p.y - 2, 1, 1);
        });

        // Golden gulp slugs OR big white air bubbles!
        this.hosePulses.forEach(pulse => {
            const idx = Math.min(pts.length - 1, Math.floor(pulse.t * (pts.length - 1)));
            const p = pts[idx];
            if (pulse.isAir) {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
                ctx.fillStyle = this.rgb([3, 6, 7]);
                ctx.fillRect(p.x - 1, p.y - 2, 2, 2);
            } else {
                ctx.fillStyle = this.rgb([7, 6, 1]);
                ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
                ctx.fillStyle = this.rgb([7, 7, 7]);
                ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
            }
        });

        // 2. Column-rendered glass funnel with REAL sloshing multi-harmonic beer waves!
        for (let dx = -36; dx <= 36; dx++) {
            const absDx = Math.abs(dx);
            const maxDy = absDx <= 5
                ? h
                : Math.max(0, Math.floor((h * (36 - absDx)) / 31));
            const x = 160 + fShakeX + dx;

            // Empty dark glass interior
            ctx.fillStyle = this.rgb([1, 2, 3]);
            ctx.fillRect(x, topY, 1, maxDy + 1);

            if (fillRatio > 0.01) {
                // Multi-harmonic sloshing wave reacting to every gulp & bubble!
                const w1 = Math.sin(dx * 0.22 + this.wavePhase) * waveAmp;
                const w2 = Math.cos(dx * 0.37 - this.wavePhase * 0.7) * (waveAmp * 0.45);
                const surfDy = Math.max(0, Math.round(baseLiqDy + w1 + w2));

                if (surfDy <= maxDy) {
                    const colH = maxDy - surfDy + 1;
                    // Golden beer fill (amber depth toward right side)
                    const isShade = dx > 12 - Math.floor((baseLiqDy / h) * 8);
                    ctx.fillStyle = isShade ? this.rgb([6, 4, 0]) : this.rgb([7, 6, 1]);
                    ctx.fillRect(x, topY + surfDy, 1, colH);

                    // Thick frothy white foam riding the wave crests!
                    const foamH = Math.min(colH, 3 + (Math.sin(dx * 0.45 + this.wavePhase) > 0.2 ? 1 : 0));
                    ctx.fillStyle = this.rgb([7, 7, 7]);
                    ctx.fillRect(x, topY + surfDy, 1, foamH);
                    if (colH > foamH) {
                        ctx.fillStyle = this.rgb([7, 6, 4]);
                        ctx.fillRect(x, topY + surfDy + foamH, 1, 1);
                    }
                }
            }

            // Crisp diagonal glass wall outline along funnel taper
            ctx.fillStyle = '#000000';
            ctx.fillRect(x, topY + maxDy + 1, 1, 2);
            if (absDx === 36) {
                ctx.fillRect(x, topY, 1, maxDy + 2);
            }
        }

        // Specular diagonal glass shine on left side
        for (let dy = 2; dy < h; dy++) {
            const halfW = Math.floor(36 * (1 - dy / h) + 5 * (dy / h));
            if (halfW > 5) {
                ctx.fillStyle = this.rgb([7, 7, 6]);
                ctx.fillRect(160 + fShakeX - halfW + 2, topY + dy, 2, 1);
            }
        }

        // Top funnel rim
        ctx.fillStyle = '#000000';
        ctx.fillRect(121 + fShakeX, topY - 2, 78, 4);
        ctx.fillStyle = this.rgb([5, 5, 5]);
        ctx.fillRect(122 + fShakeX, topY - 1, 76, 2);

        // Animated carbonation bubbles rising through the beer
        if (fillRatio > 0.05) {
            ctx.fillStyle = this.rgb([7, 7, 5]);
            const topLiqY = topY + baseLiqDy + 5;
            this.bubbles.forEach(b => {
                const by = Math.floor(botY - b.y * Math.max(4, botY - topLiqY));
                const t = (by - topY) / h;
                const halfW = Math.max(2, Math.floor(32 * (1 - t) + 3 * t));
                const bx = Math.floor(160 + fShakeX + Math.max(-halfW + 1, Math.min(halfW - 1, b.x * (1 - t * 0.8))));
                if (by > topLiqY && by < botY) {
                    const sz = this.bubbleWarnTimer > 0 ? 2 : 1;
                    ctx.fillRect(bx, by, sz, sz);
                }
            });
        }

        // 3. Seamless tapered glass neck + brass clamp collar into hose!
        const cx = 160 + fShakeX;
        // Upper steel glass neck ring
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 7, 79, 14, 4);
        ctx.fillStyle = this.rgb([5, 5, 5]);
        ctx.fillRect(cx - 6, 80, 12, 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - 5, 80, 3, 2);

        // Golden brass hose clamp + tiny screw tab on right
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 6, 83, 12, 4);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(cx - 5, 84, 10, 2);
        ctx.fillStyle = this.rgb([7, 7, 5]);
        ctx.fillRect(cx - 4, 84, 3, 1);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(cx + 6, 84, 2, 2); // clamp screw head

        // Lower dark rubber sleeve gripping the curved clear hose seamlessly
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 5, 87, 10, 3);
        ctx.fillStyle = this.rgb([2, 2, 2]);
        ctx.fillRect(cx - 4, 87, 8, 2);
        ctx.fillStyle = this.rgb([4, 4, 5]);
        ctx.fillRect(cx - 3, 87, 2, 2);
    }

    renderChuggerAthlete(ctx) {
        const cx = 158;
        const choking = this.chokeTimer > 0;
        const done = this.phase === PHASE.FINISHED;
        const burpSwell = done && this.phaseTimer < 0.35;
        const burpBlast = done && this.phaseTimer >= 0.35 && this.phaseTimer < 1.55;
        const isSwallowing = this.isSwallowLocked();

        const bob = Math.round(this.throatBob * 1.5);

        // Progressive beer belly grows smoothly as you drink 0% -> 100%!
        const drunkBelly = Math.floor(this.getDrunkProgress() * 4.2); // 0 -> +4px each side!
        let bellyExtra = drunkBelly;
        if (burpSwell) {
            bellyExtra = 6; // Maximum comedic tension before burp!
        } else if (burpBlast) {
            const p = (this.phaseTimer - 0.35) / 1.2;
            bellyExtra = Math.max(1, Math.round(6 - p * 5)); // Deflates visibly!
        } else if (done) {
            bellyExtra = 1; // Satisfied post-burp belly
        }

        // Ground shadow widens subtly with beer belly
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(cx - 14 - Math.floor(bellyExtra / 2), 171, 30 + bellyExtra, 3);
        ctx.fillRect(cx - 10, 170, 22, 1);

        // Leather boots
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 12, 166, 9, 6);
        ctx.fillRect(cx - 13, 168, 2, 4);
        ctx.fillRect(cx + 4, 166, 10, 6);
        ctx.fillRect(cx + 13, 168, 2, 4);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(cx - 10, 167, 5, 2);
        ctx.fillRect(cx + 6, 167, 5, 2);

        // Loferl socks & bare knees
        const drawLeg = (lx) => {
            ctx.fillStyle = '#000000';
            ctx.fillRect(lx - 1, 149, 7, 17);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(lx, 149, 5, 5);
            ctx.fillStyle = this.rgb([6, 4, 2]);
            ctx.fillRect(lx + 4, 149, 1, 5);
            ctx.fillStyle = this.rgb([5, 5, 5]);
            ctx.fillRect(lx, 154, 5, 12);
            ctx.fillStyle = this.rgb([4, 4, 4]);
            ctx.fillRect(lx, 156, 5, 1);
            ctx.fillRect(lx, 159, 5, 1);
            ctx.fillRect(lx, 162, 5, 1);
            ctx.fillStyle = this.rgb([6, 6, 6]);
            ctx.fillRect(lx + 1, 154, 1, 12);
        };
        drawLeg(cx - 9);
        drawLeg(cx + 5);

        // Lederhosen shorts (waist swells smoothly with the beer belly!)
        const waistExtra = Math.round(bellyExtra * 0.85);
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 12 - waistExtra, 138, 25 + waistExtra * 2, 13);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(cx - 11 - waistExtra, 139, 23 + waistExtra * 2, 11);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(cx - 11 - waistExtra, 139, 3, 11);
        ctx.fillRect(cx - 11 - waistExtra, 139, 23 + waistExtra * 2, 2);
        ctx.fillRect(cx - 6, 142, 12, 1);
        ctx.fillRect(cx - 1, 147, 3, 4);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(cx - 1, 139, 3, 2);
        ctx.fillRect(cx - 5, 141, 1, 1);
        ctx.fillRect(cx + 5, 141, 1, 1);

        // 2x2 checkered shirt torso — curves rounder outward around the bottom as belly fills!
        const ty = 124 + bob;
        for (let dy = 0; dy < 14; dy++) {
            // Top stays tailored at shoulders; lower half swells roundly like a real beer belly!
            const bellyCurve = dy < 4 ? 0 : Math.round(Math.sin(((dy - 3) / 11) * Math.PI * 0.72) * bellyExtra);
            const rowHalfW = 11 + bellyCurve;
            const rowX = cx - rowHalfW;
            const rowW = rowHalfW * 2 + 1;

            ctx.fillStyle = '#000000';
            ctx.fillRect(rowX - 1, ty + dy, rowW + 2, 1);
            for (let dx = 0; dx < rowW; dx++) {
                const check = (Math.floor((dx - bellyCurve) / 2) + Math.floor(dy / 2)) % 2 === 0;
                ctx.fillStyle = check ? this.rgb([7, 7, 7]) : this.rgb([3, 5, 7]);
                ctx.fillRect(rowX + dx, ty + dy, 1, 1);
            }
        }
        // Top & bottom shirt outline
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 12, ty - 1, 25, 1);
        ctx.fillRect(cx - 12 - waistExtra, ty + 14, 25 + waistExtra * 2, 1);

        // Subtle belly overhang shade when nicely full!
        if (bellyExtra >= 3) {
            ctx.fillStyle = this.rgb([2, 1, 0]);
            ctx.fillRect(cx - 8, 139, 17, 1);
        }

        // Stretched Hosenträger suspenders curving outward slightly over belly
        const strapShift = bellyExtra >= 3 ? 1 : 0;
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(cx - 7 - strapShift, ty, 3, 14);
        ctx.fillRect(cx + 5 + strapShift, ty, 3, 14);
        ctx.fillRect(cx - 7 - strapShift, ty + 5, 15 + strapShift * 2, 3);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(cx - 1, ty + 5, 3, 3);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(cx, ty + 6, 1, 1);

        // Neck + travelling gulp lump!
        const swProg = this.swallowTimer > 0 ? this.getSwallowProgress() : -1;
        const gulpY = swProg >= 0
            ? Math.round(118 + swProg * 6) + bob
            : 121 + bob;
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 4, 118 + bob, 9, 7);
        ctx.fillStyle = this.rgb([6, 4, 2]);
        ctx.fillRect(cx - 3, 118 + bob, 7, 6);
        ctx.fillStyle = swProg >= 0 && swProg >= this.holdRatio ? this.rgb([0, 7, 2]) : this.rgb([7, 5, 3]);
        ctx.fillRect(cx - 2, gulpY, 5, 2);

        // Arms per state (shift outward smoothly with bellyExtra!)
        const tx = cx - 11 - bellyExtra;
        const tw = 23 + bellyExtra * 2;
        if (choking) {
            const wave = Math.floor(Math.sin(this.totalTimer * 35) * 4);
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 21, ty - 4 + wave, 11, 7);
            ctx.fillRect(cx + 11, ty - 4 - wave, 11, 7);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(cx - 15, ty - 2 + wave, 5, 4);
            ctx.fillRect(cx + 11, ty - 2 - wave, 5, 4);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(cx - 20, ty - 3 + wave, 5, 5);
            ctx.fillRect(cx + 16, ty - 3 - wave, 5, 5);
        } else if (burpSwell) {
            // Hands clutching the swollen belly!
            ctx.fillStyle = '#000000';
            ctx.fillRect(tx - 5, ty + 2, 6, 8);
            ctx.fillRect(tx + tw - 1, ty + 2, 6, 8);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(tx - 2, ty + 9, 7, 4);
            ctx.fillRect(tx + tw - 5, ty + 9, 7, 4);
        } else if (done) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 19, ty - 14, 7, 17);
            ctx.fillRect(cx + 13, ty - 14, 7, 17);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(cx - 17, ty - 1, 5, 4);
            ctx.fillRect(cx + 13, ty - 1, 5, 4);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(cx - 18, ty - 13, 5, 12);
            ctx.fillRect(cx + 14, ty - 13, 5, 12);
            ctx.fillRect(cx - 19, ty - 15, 6, 4);
            ctx.fillRect(cx + 14, ty - 15, 6, 4);
        } else {
            // Left hand rests outward on his swelling hip
            const leftOff = Math.floor(bellyExtra * 0.6);
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 17 - leftOff, ty + 1, 6, 7);
            ctx.fillRect(cx - 18 - leftOff, ty + 6, 6, 10);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(cx - 16 - leftOff, ty + 2, 5, 5);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(cx - 17 - leftOff, ty + 7, 4, 5);
            ctx.fillRect(cx - 15 - leftOff, ty + 12, 4, 3);

            // Right arm reaches cleanly to grip the curved hose at (176, 111)
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx + 12, ty, 6, 7);
            ctx.fillRect(cx + 15, 112 + bob, 6, ty - (112 + bob) + 5);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(cx + 12, ty + 1, 5, 5);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(cx + 16, 113 + bob, 4, ty - (113 + bob) + 4);
        }

        // Front-facing head with cheek-puff & burp expressions!
        const hx = cx - 7;
        const hy = 106 + bob - (burpBlast ? 2 : 0);
        const puff = choking ? 0 : (burpSwell ? 3 : (isSwallowing ? 2 : (this.throatBob > 0.3 ? 1 : 0)));

        ctx.fillStyle = '#000000';
        ctx.fillRect(hx - 1 - puff, hy, 17 + puff * 2, 12);
        ctx.fillRect(hx + 1, hy - 1, 13, 14);
        ctx.fillRect(hx - 3, hy + 4, 3, 4);
        ctx.fillRect(hx + 15, hy + 4, 3, 4);

        const skinCol = choking
            ? this.rgb([7, 2, 2])
            : (burpSwell ? this.rgb([7, 4, 3]) : (isSwallowing ? this.rgb([7, 4, 2]) : this.rgb([7, 5, 3])));
        ctx.fillStyle = skinCol;
        ctx.fillRect(hx - puff, hy + 1, 15 + puff * 2, 10);
        ctx.fillRect(hx + 2, hy, 11, 12);
        ctx.fillRect(hx - 2, hy + 5, 2, 2);
        ctx.fillRect(hx + 15, hy + 5, 2, 2);

        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(hx, hy, 2, 5);
        ctx.fillRect(hx + 13, hy, 2, 5);
        ctx.fillRect(hx + 2, hy, 11, 1);

        // Green Seppelhut (pops high & wobbles during MEGA BURP and CHOKE!)
        let hatLift = 0;
        let hatTiltX = 0;
        if (choking) {
            hatLift = -7 + Math.floor(Math.sin(this.totalTimer * 30) * 2);
        } else if (burpSwell) {
            hatLift = -1;
            hatTiltX = Math.round(Math.sin(this.totalTimer * 40) * 1);
        } else if (burpBlast) {
            const p = Math.min(1, (this.phaseTimer - 0.35) / 1.2);
            hatLift = -Math.round(Math.sin(p * Math.PI) * 16);
            hatTiltX = Math.round(Math.sin(p * Math.PI * 2) * 3);
        }

        ctx.fillStyle = '#000000';
        ctx.fillRect(hx - 2 + hatTiltX, hy - 3 + hatLift, 19, 4);
        ctx.fillRect(hx + 2 + hatTiltX, hy - 8 + hatLift, 11, 5);
        ctx.fillStyle = this.rgb([0, 2, 0]);
        ctx.fillRect(hx - 1 + hatTiltX, hy - 2 + hatLift, 17, 2);
        ctx.fillStyle = this.rgb([0, 4, 1]);
        ctx.fillRect(hx + 3 + hatTiltX, hy - 7 + hatLift, 9, 4);
        ctx.fillRect(hx + 4 + hatTiltX, hy - 8 + hatLift, 7, 1);
        ctx.fillStyle = this.rgb([7, 7, 7]);
        ctx.fillRect(hx + 1 + hatTiltX, hy - 10 + hatLift, 2, 4);
        ctx.fillRect(hx + hatTiltX, hy - 11 + hatLift, 1, 2);

        if (choking) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 3, hy + 4, 3, 1);
            ctx.fillRect(hx + 4, hy + 3, 1, 3);
            ctx.fillRect(hx + 9, hy + 4, 3, 1);
            ctx.fillRect(hx + 10, hy + 3, 1, 3);
            ctx.fillRect(hx + 5, hy + 8, 6, 3);
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.fillRect(hx + 8, hy + 8, 4, 2);
        } else if (burpSwell) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(hx + 3, hy + 3, 3, 3);
            ctx.fillRect(hx + 9, hy + 3, 3, 3);
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 4, hy + 4, 1, 1);
            ctx.fillRect(hx + 10, hy + 4, 1, 1);
            ctx.fillRect(hx + 5, hy + 8, 5, 1);
        } else if (burpBlast) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 3, hy + 4, 3, 1);
            ctx.fillRect(hx + 9, hy + 4, 3, 1);
            ctx.fillRect(hx + 4, hy + 6, 8, 6);
            ctx.fillStyle = this.rgb([6, 0, 1]);
            ctx.fillRect(hx + 5, hy + 8, 6, 3);
            ctx.fillStyle = this.rgb([5, 7, 3]);
            ctx.fillRect(hx + 9, hy + 7, 4, 3);
        } else if (done) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 4, hy + 4, 2, 2);
            ctx.fillRect(hx + 9, hy + 4, 2, 2);
            ctx.fillStyle = this.rgb([7, 2, 2]);
            ctx.fillRect(hx + 2, hy + 6, 2, 2);
            ctx.fillRect(hx + 11, hy + 6, 2, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 4, hy + 8, 7, 3);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(hx + 5, hy + 8, 5, 1);
        } else {
            ctx.fillStyle = this.rgb([2, 1, 0]);
            ctx.fillRect(hx + 3, hy + 2, 3, 1);
            ctx.fillRect(hx + 9, hy + 2, 3, 1);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(hx + 3, hy + 4, 3, 2);
            ctx.fillRect(hx + 9, hy + 4, 3, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 5, hy + 4, 1, 2);
            ctx.fillRect(hx + 11, hy + 4, 1, 2);

            ctx.fillStyle = this.rgb([6, 4, 2]);
            ctx.fillRect(hx + 7, hy + 6, 2, 2);
            ctx.fillStyle = this.rgb([7, 2, 2]);
            ctx.fillRect(hx + 1 - puff, hy + 7, 2 + puff, 2);
            ctx.fillRect(hx + 12, hy + 7, 2 + puff, 2);

            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 8, hy + 8, 6, 4);
            ctx.fillStyle = this.rgb([6, 4, 2]);
            ctx.fillRect(hx + 8, hy + 9, 4, 2);
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.fillRect(hx + 12, hy + 9, 2, 2);

            ctx.fillStyle = '#000000';
            ctx.fillRect(173, 108 + bob, 6, 6);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(174, 109 + bob, 4, 4);

            if (this.getDrunkProgress() >= 0.35 && Math.floor(this.totalTimer * 8) % 2 === 0) {
                ctx.fillStyle = this.rgb([3, 6, 7]);
                ctx.fillRect(hx - 4, hy + 1, 2, 2);
            }
        }
    }

    renderBurpBubble(ctx) {
        const x = 170 + Math.floor((Math.random() - 0.5) * 2);
        const y = 86 + Math.floor((Math.random() - 0.5) * 2);
        ctx.fillStyle = this.rgb([5, 7, 3]);
        ctx.fillRect(x, y, 48, 17);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 2, y + 2, 44, 13);
        ctx.strokeStyle = '#000000';
        ctx.strokeRect(x + 2, y + 2, 44, 13);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x - 1, y + 14, 4, 4); // tail towards the mouth
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BUUURRP!', x + 24, y + 11);
        ctx.textAlign = 'left';
    }

    renderSwallowBarOrName(ctx, player) {
        if (this.phase !== PHASE.PLAYING) {
            ctx.fillStyle = player.sponsor?.ui_accent || '#FFDB00';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(player.name, 160, 188);
            ctx.textAlign = 'left';
            return;
        }

        const bx = 100;
        const by = 180;
        const bw = 120;
        const bh = 12;

        ctx.fillStyle = '#000000';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);

        if (this.chokeTimer > 0) {
            ctx.fillStyle = this.rgb([7, 0, 0]);
            ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('COUGHING...', 160, by + 9);
        } else if (this.swallowTimer > 0) {
            const holdW = Math.floor(bw * this.holdRatio);
            const prog = this.getSwallowProgress();
            const mx = bx + Math.floor(prog * (bw - 3));

            ctx.fillStyle = this.isBubbleSwallow ? this.rgb([7, 2, 0]) : this.rgb([6, 0, 0]);
            ctx.fillRect(bx, by, holdW, bh);
            ctx.fillStyle = this.isBubbleSwallow ? this.rgb([7, 6, 1]) : this.rgb([0, 6, 1]);
            ctx.fillRect(bx + holdW, by, bw - holdW, bh);

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(mx, by - 1, 3, bh + 2);

            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(this.isBubbleSwallow ? 'BUBBLE!' : 'HOLD', bx + Math.floor(holdW / 2), by + 8);
            ctx.fillStyle = '#000000';
            ctx.fillText('OK!', bx + holdW + Math.floor((bw - holdW) / 2), by + 8);
        } else {
            ctx.fillStyle = this.perfectFlash > 0.1 ? this.rgb([7, 6, 1]) : this.rgb([0, 5, 1]);
            ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(
                this.expectedButton === 'BUTTON_A' ? 'READY: TAP A!' : 'READY: TAP B!',
                160,
                by + 9
            );
        }

        ctx.strokeStyle = this.perfectFlash > 0.1 ? '#FFFFFF' : this.rgb([7, 5, 0]);
        ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.textAlign = 'left';
    }

    renderTelemetryBox(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(222, 32, 90, 72);
        ctx.strokeStyle = this.rgb([7, 5, 0]);
        ctx.strokeRect(222, 32, 90, 72);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(`TIME: ${this.elapsed.toFixed(2)}s`, 228, 44);

        const liters = ((this.displayLiquid / this.maxLiquid) * 1.5).toFixed(2);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillText(`LEFT: ${liters}L`, 228, 56);

        ctx.fillStyle = '#00FF49';
        ctx.font = '7px monospace';
        ctx.fillText(`PERF: ${this.perfectCount}`, 228, 69);

        ctx.fillStyle = this.chokeCount > 0 ? this.rgb([7, 2, 2]) : '#888888';
        ctx.fillText(`ERR:  ${this.chokeCount}`, 272, 69);

        const pct = Math.floor(this.getDrunkProgress() * 100);
        ctx.fillStyle = pct >= 70 ? this.rgb([7, 2, 2]) : (pct >= 35 ? this.rgb([7, 5, 0]) : '#AAAAAA');
        ctx.fillText(
            pct >= 70 ? 'PHASE: CRUNCH!' : (pct >= 35 ? 'PHASE: HEATING' : 'PHASE: FRESH'),
            228,
            82
        );

        ctx.fillStyle = '#AAAAAA';
        ctx.fillText('FLOW', 228, 95);
        ctx.fillStyle = '#222222';
        ctx.fillRect(256, 89, 48, 6);
        ctx.fillStyle = this.perfectFlash > 0.1 ? this.rgb([7, 6, 1]) : this.rgb([0, 7, 2]);
        ctx.fillRect(256, 89, Math.min(48, Math.floor((this.flowRate / 14) * 48)), 6);
    }

    renderKeyPrompts(ctx) {
        const locked = this.isSwallowLocked();
        const active = this.phase === PHASE.PLAYING && this.chokeTimer <= 0 && !locked;
        const needA = active && this.expectedButton === 'BUTTON_A';
        const needB = active && this.expectedButton === 'BUTTON_B';
        const mobile = Boolean(window.app?.input?.isMobileMode?.());

        const drawBtn = (x, y, label, sub, isNext, flash) => {
            const bg = flash > 0.1
                ? '#FFFFFF'
                : (locked ? '#3A1E00' : (isNext ? this.rgb([0, 6, 1]) : '#222222'));
            ctx.fillStyle = bg;
            ctx.fillRect(x, y, 48, 28);
            ctx.strokeStyle = locked ? this.rgb([7, 4, 0]) : (isNext ? '#FFFFFF' : '#555555');
            ctx.strokeRect(x, y, 48, 28);

            ctx.fillStyle = (flash > 0.1 || isNext) ? '#000000' : (locked ? '#FF9200' : '#888888');
            ctx.font = locked ? 'bold 8px monospace' : 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(locked ? 'HOLD' : label, x + 24, y + (locked ? 17 : 18));

            ctx.fillStyle = '#CCCCCC';
            ctx.font = '6px monospace';
            ctx.fillText(sub, x + 24, y + 36);
            ctx.textAlign = 'left';
        };

        drawBtn(26, 118, 'A', mobile ? 'TAP A' : 'LEFT / [A]', needA, this.flashA);
        drawBtn(244, 118, 'B', mobile ? 'TAP B' : 'RIGHT / [D]', needB, this.flashB);
    }

    renderIntroOverlay(ctx, player) {
        const mobile = Boolean(window.app?.input?.isMobileMode?.());
        ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.fillRect(30, 44, 260, 118);
        ctx.strokeStyle = player.sponsor?.ui_accent || '#FFDB00';
        ctx.strokeRect(30, 44, 260, 118);

        if (player.sponsor && this.lobby) {
            this.lobby.renderMiniFlag(ctx, player.sponsor, 42, 55);
        }
        ctx.fillStyle = player.sponsor?.ui_accent || '#FFDB00';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(`UP NEXT: ${player.name}`, 60, 62);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('EVENT 1: CHUG SIPHON v2 (1.50 L)', 42, 79);

        ctx.fillStyle = '#CCCCCC';
        ctx.font = '7px monospace';
        ctx.fillText('1. ALTERNATE [A] AND [B]', 42, 95);
        ctx.fillStyle = this.rgb([7, 4, 0]);
        ctx.fillText('2. RED HOLD = SWALLOWING (NO TAP!)', 42, 107);
        ctx.fillStyle = '#00FF49';
        ctx.fillText('3. GREEN = PERFECT BOOST!', 42, 119);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillText('4. WATCH FOR AIR BUBBLES AT 70%+!', 42, 131);

        if (Math.floor(this.totalTimer * 3) % 2 === 0) {
            ctx.fillStyle = '#00FF00';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(
                mobile ? 'TAP START TO BEGIN!' : 'PRESS SPACE / [A] TO START!',
                160,
                150
            );
            ctx.textAlign = 'left';
        }
    }

    renderCountdownOverlay(ctx) {
        const num = Math.max(1, Math.ceil(2.4 - this.phaseTimer));
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(126, 72, 68, 42);
        ctx.strokeStyle = this.rgb([7, 6, 1]);
        ctx.strokeRect(126, 72, 68, 42);

        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.font = 'bold 26px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(num), 160, 102);
        ctx.textAlign = 'left';
    }

    renderFinishedOverlay(ctx, player) {
        const mobile = Boolean(window.app?.input?.isMobileMode?.());

        ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
        ctx.fillRect(42, 46, 236, 114);
        ctx.strokeStyle = '#00FF00';
        ctx.strokeRect(42, 46, 236, 114);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(`${player.name} FINISHED!`, 160, 62);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(`${this.elapsed.toFixed(2)} s`, 160, 82);

        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`BASE SCORE: ${this.finalScore.toFixed(1)} / 10.0`, 160, 100);

        ctx.fillStyle = '#CCCCCC';
        ctx.font = '7px monospace';
        ctx.fillText(`${this.ratingText}  |  PERF:${this.perfectCount}  ERR:${this.chokeCount}`, 160, 116);
        ctx.fillStyle = this.rgb([7, 4, 0]);
        ctx.fillText(`BAC: +${this.promilleDelta.toFixed(2)} PERMILLE`, 160, 129);

        if (Math.floor(this.totalTimer * 3) % 2 === 0) {
            ctx.fillStyle = '#00FF00';
            ctx.font = 'bold 8px monospace';
            ctx.fillText(
                mobile ? 'TAP NEXT FOR JUDGES!' : 'SPACE: JUDGES SCORING',
                160,
                148
            );
        }
        ctx.textAlign = 'left';
    }
}
