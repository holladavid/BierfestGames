import BaseDiscipline from './BaseDiscipline.js';

/**
 * Discipline 1: Chug Siphon ("Trichter-Exen")
 * Inspired by Summer Games' 100m Sprint: rhythmic alternating A/B button timing.
 */
const PHASE = {
    INTRO: 'INTRO',
    COUNTDOWN: 'COUNTDOWN',
    PLAYING: 'PLAYING',
    FINISHED: 'FINISHED'
};

export default class ChugSiphon extends BaseDiscipline {
    constructor(renderer, synth, musicPlayer = null, lobby = null) {
        super(
            'trichter_exen',
            'CHUG SIPHON',
            'Alternate A & B cleanly! Double-tap causes choking!',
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

        // Countdown state
        this.lastCountdownNum = 4;

        // Gameplay state
        this.maxLiquid = 100.0;
        this.liquid = 100.0;
        this.displayLiquid = 100.0;
        this.elapsed = 0;
        this.flowRate = 0;
        this.expectedButton = 'BUTTON_A'; // Next clean button (either 'BUTTON_A' or 'BUTTON_B')
        this.gulpCount = 0;
        this.combo = 0;
        this.chokeCount = 0;
        this.chokeTimer = 0;
        this.chokeMeter = 0;
        this.lastTapTime = -10;
        this.throatBob = 0;
        this.hosePulses = []; // Golden beer slugs rushing down the siphon hose
        this.bubbles = [];
        this.particles = [];
        this.shakeTimer = 0;
        this.flashA = 0;
        this.flashB = 0;
        this.statusCallout = '';
        this.calloutTimer = 0;
        this.ratingText = '';
        this.finalScore = 0;
    }

    init(players, currentActivePlayerIndex = 0) {
        super.init(players, currentActivePlayerIndex);
        this.musicPlayer?.stop();
        this.resetState();
        this.spawnInitialBubbles();
    }

    spawnInitialBubbles() {
        this.bubbles = [];
        for (let i = 0; i < 10; i++) {
            this.bubbles.push({
                x: -24 + Math.random() * 48,
                y: Math.random(),
                speed: 0.25 + Math.random() * 0.45
            });
        }
    }

    update(dt, input) {
        this.phaseTimer += dt;
        this.totalTimer += dt;

        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);
        if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.throatBob > 0) this.throatBob = Math.max(0, this.throatBob - dt * 5);
        if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 4);
        if (this.flashB > 0) this.flashB = Math.max(0, this.flashB - dt * 4);
        if (this.calloutTimer > 0) {
            this.calloutTimer = Math.max(0, this.calloutTimer - dt);
            if (this.calloutTimer <= 0) this.statusCallout = '';
        }

        // Update smooth visual liquid level, bubbles, hose slugs & particles
        this.displayLiquid += (this.liquid - this.displayLiquid) * Math.min(1, dt * 12);
        this.bubbles.forEach(b => {
            b.y += b.speed * dt;
            if (b.y > 1) {
                b.y = 0;
                b.x = -24 + Math.random() * 48;
            }
        });
        this.hosePulses.forEach(p => { p.t += dt * 4.8; });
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
                this.statusCallout = 'CHUG!!';
                this.calloutTimer = 0.65;
            }
            return;
        }

        if (this.phase === PHASE.PLAYING) {
            this.updatePlaying(dt, input);
            return;
        }

        if (this.phase === PHASE.FINISHED) {
            if (this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'))) {
                this.synth.playConfirmSFX();
                this.finished = true;
            }
        }
    }

    updatePlaying(dt, input) {
        this.elapsed += dt;
        this.chokeMeter = Math.max(0, this.chokeMeter - dt * 0.55);

        // Choking recovery state (no input accepted)
        if (this.chokeTimer > 0) {
            this.chokeTimer = Math.max(0, this.chokeTimer - dt);
            this.flowRate = 0;
            if (Math.random() < dt * 18) {
                this.spawnSprayParticle(168, 116, 1);
            }
            return;
        }

        // Apply momentum flow & natural decay
        this.liquid = Math.max(0, this.liquid - this.flowRate * dt);
        this.flowRate = Math.max(0, this.flowRate - 38 * dt);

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
            const gap = this.elapsed - this.lastTapTime;
            this.lastTapTime = this.elapsed;

            // Same button twice = instant choke ("Verschlucken")
            if (pressed !== this.expectedButton) {
                this.triggerChoke('COUGH! WRONG KEY!');
                return;
            }

            // Over-frantic slamming builds choke risk meter
            if (gap < 0.068) {
                this.chokeMeter += 0.55;
                if (this.chokeMeter >= 1.0) {
                    this.triggerChoke('TOO FAST! GASP!');
                    return;
                }
            } else if (gap < 0.11) {
                this.chokeMeter = Math.min(0.95, this.chokeMeter + 0.14);
            }

            // Clean alternating gulp!
            this.expectedButton = pressed === 'BUTTON_A' ? 'BUTTON_B' : 'BUTTON_A';
            this.gulpCount++;
            this.combo = Math.min(12, this.combo + 1);

            const instantDrain = 1.85 + Math.min(0.65, this.combo * 0.06);
            this.liquid = Math.max(0, this.liquid - instantDrain);
            this.flowRate = Math.min(26, 13.5 + this.combo * 1.15);
            this.throatBob = 1.0;

            this.hosePulses.push({ t: 0.0 });
            this.playGulpSFX(1 - this.liquid / this.maxLiquid);

            if (this.combo === 6) {
                this.statusCallout = 'SMOOTH RHYTHM!';
                this.calloutTimer = 0.7;
            } else if (this.combo === 12) {
                this.statusCallout = 'SIPHON PRO!';
                this.calloutTimer = 0.8;
            }
        }

        if (this.liquid <= 0) {
            this.finishRun();
        }
    }

    triggerChoke(reason) {
        this.chokeCount++;
        this.combo = 0;
        this.chokeMeter = 0;
        this.flowRate = 0;
        this.chokeTimer = 1.35;
        this.shakeTimer = 0.25;
        this.statusCallout = reason;
        this.calloutTimer = 1.25;
        this.playChokeSFX();

        for (let i = 0; i < 12; i++) {
            this.spawnSprayParticle(168, 116, 1);       
        }
    }

    finishRun() {
        this.phase = PHASE.FINISHED;
        this.phaseTimer = 0;
        this.actionLock = 0.45;
        this.liquid = 0;

        const time = Math.round(this.elapsed * 100) / 100;
        let score;
        if (time <= 4.0) {
            score = 10.0;
        } else if (time <= 4.5) {
            score = 9.5 + ((4.5 - time) / 0.5) * 0.5;
        } else {
            score = 9.5 - ((time - 4.5) * 0.72);
        }
        this.finalScore = this.roundScore(Math.max(1.0, score));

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
            promille_added: this.promilleDelta
        };
        this.results.push(this.lastResult);

        this.playFinishFanfare();
        this.spawnConfetti();
    }

    // --- Sound Effects (pure YM2149 WebAudio) ---
    playCountdownBeep(isGo) {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        if (isGo) {
            this.synth.playTone(880, now, 0.25, 0.28, 0, 'lead');
            this.synth.playTone(1174, now + 0.03, 0.22, 0.16, 0, 'lead');
        } else {
            this.synth.playTone(440, now, 0.10, 0.22, 0, 'lead');
        }
    }

    playGulpSFX(progress) {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        const freq = 210 + progress * 240 + Math.random() * 25;
        this.synth.playTone(freq, now, 0.055, 0.16, 0, 'bass');
        this.synth.playTone(freq * 1.35, now + 0.025, 0.04, 0.10, 0, 'lead');
    }

    playChokeSFX() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        this.synth.playTone(160, now, 0.14, 0.28, 0, 'lead');
        this.synth.playTone(110, now + 0.10, 0.20, 0.28, 0, 'lead');
        this.synth.playNoise(now, 0.28, 0.20, null, 1400, 'bandpass');
    }

    playFinishFanfare() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        // Cheeky "burp" low wobble + celebratory chord
        this.synth.playTone(110, now, 0.18, 0.24, 0, 'bass');
        this.synth.playTone(92, now + 0.10, 0.14, 0.18, 0, 'bass');
        this.synth.playTone(523.25, now + 0.24, 0.14, 0.20, 0, 'brass');
        this.synth.playTone(659.25, now + 0.36, 0.14, 0.20, 0, 'brass');
        this.synth.playTone(783.99, now + 0.48, 0.36, 0.24, 0, 'brass');
    }

    spawnSprayParticle(x, y, dirX) {
        if (this.particles.length >= 70) return;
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
        for (let i = 0; i < 22; i++) {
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

    // --- Rendering (320x200 Atari ST 9-bit palette) ---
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
        this.renderChuggerAthlete(ctx, player);

        // Spray & confetti particles
        this.particles.forEach(p => {
            ctx.fillStyle = this.rgb(p.color);
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });

        ctx.restore();

        // Crisp HUD & A/B button prompts
        this.renderer.renderStatusHeader('CHUG SIPHON', `${player.name.slice(0, 10)}`);
        this.renderTelemetryBox(ctx);
        this.renderKeyPrompts(ctx);

        if (this.statusCallout) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
            ctx.fillRect(88, 92, 144, 15);
            ctx.strokeStyle = this.chokeTimer > 0 ? this.rgb([7, 0, 0]) : this.rgb([7, 6, 1]);
            ctx.strokeRect(88, 92, 144, 15);
            ctx.fillStyle = this.chokeTimer > 0 ? this.rgb([7, 2, 2]) : this.rgb([7, 6, 1]);
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(this.statusCallout, 160, 102);
            ctx.textAlign = 'left';
        }

        if (this.phase === PHASE.INTRO) this.renderIntroOverlay(ctx, player);
        if (this.phase === PHASE.COUNTDOWN) this.renderCountdownOverlay(ctx);
        if (this.phase === PHASE.FINISHED) this.renderFinishedOverlay(ctx, player);
    }

    renderPubBackdrop(ctx, player) {
        // Clear full buffer first so zero ghost pixels can ever remain
        this.renderer.clear('#000000');

        // Warm Bavarian timber tavern wall (reaches flush down to floor at y = 172)
        ctx.fillStyle = this.rgb([1, 1, 2]);
        ctx.fillRect(0, 0, 320, 172);

        // Subtle vertical wood planks (24 + 148 = 172 -> no gap!)
        for (let x = 0; x < 320; x += 20) {
            ctx.fillStyle = (x / 20) % 2 === 0 ? this.rgb([2, 1, 0]) : this.rgb([3, 1, 0]);
            ctx.fillRect(x, 24, 19, 148);
            ctx.fillStyle = this.rgb([1, 0, 0]);
            ctx.fillRect(x + 19, 24, 1, 148);
        }

        // Overhead blue-white Bavarian bunting triangles
        for (let x = 0; x < 320; x += 16) {
            ctx.fillStyle = (x / 16) % 2 === 0 ? this.rgb([1, 4, 7]) : this.rgb([7, 7, 7]);
            ctx.fillRect(x, 24, 16, 4);
            ctx.fillRect(x + 2, 28, 12, 4);
            ctx.fillRect(x + 5, 32, 6, 3);
            ctx.fillRect(x + 7, 35, 2, 2);
        }

        // Left wall details (balances the right telemetry box)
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

        // Small wooden tavern shelf with bottles & mugs
        ctx.fillStyle = '#000000';
        ctx.fillRect(18, 76, 68, 5);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(19, 77, 66, 3);
        // Tiny green/amber bottles
        ctx.fillStyle = this.rgb([0, 4, 1]);
        ctx.fillRect(24, 67, 4, 9);
        ctx.fillRect(25, 64, 2, 3);
        ctx.fillStyle = this.rgb([6, 3, 0]);
        ctx.fillRect(32, 68, 4, 8);
        ctx.fillRect(33, 65, 2, 3);
        // Tiny resting mugs
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(46, 71, 5, 5);
        ctx.fillRect(56, 71, 5, 5);
        ctx.fillStyle = this.rgb([7, 7, 7]);
        ctx.fillRect(46, 70, 5, 1);
        ctx.fillRect(56, 70, 5, 1);
        // Tiny barrel mug on right of shelf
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
        // Subtle pixel '+' glow
        ctx.fillStyle = flick ? this.rgb([7, 4, 0]) : this.rgb([5, 2, 0]);
        ctx.fillRect(47, 96, 2, 1);
        ctx.fillRect(55, 96, 2, 1);
        ctx.fillRect(52, 90, 1, 2);

        // Wooden funnel scaffold stand + diagonal corner braces
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(108, 36, 6, 136);
        ctx.fillRect(206, 36, 6, 136);
        ctx.fillRect(104, 34, 112, 6);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(113, 36, 1, 136);
        ctx.fillRect(211, 36, 1, 136);
        // Corner braces
        for (let i = 0; i < 8; i++) {
            ctx.fillStyle = this.rgb([4, 2, 0]);
            ctx.fillRect(114 + i, 47 - i, 2, 2);
            ctx.fillRect(204 - i, 47 - i, 2, 2);
        }

        // Wooden tavern floor with subtle plank lines
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(0, 172, 320, 28);
        ctx.fillStyle = this.rgb([6, 4, 1]);
        ctx.fillRect(0, 172, 320, 2);
        ctx.fillStyle = this.rgb([3, 1, 0]);
        ctx.fillRect(0, 180, 320, 1);
        ctx.fillRect(0, 189, 320, 1);

        // Detailed animated pub crowd along left and right foreground
        this.renderCrowd(ctx);
    }

    renderCrowd(ctx) {
        const isWild = this.phase === PHASE.FINISHED || this.combo >= 5 || this.flowRate > 16;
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
            if (isChoking) {
                bounce = 3; // Ducking in sympathetic shock!
            } else if (isWild) {
                bounce = -Math.floor(Math.abs(Math.sin(this.totalTimer * 9.5 + g.phase)) * 4);
            } else if (isPlaying) {
                bounce = -Math.floor(Math.abs(Math.sin(this.totalTimer * 5.0 + g.phase)) * 2);
            } else {
                bounce = -Math.floor(Math.abs(Math.sin(this.totalTimer * 2.2 + g.phase)) * 1);
            }

            const baseY = 186 + bounce;

            // Back-view rounded shoulders & Trachten outfit
            ctx.fillStyle = '#000000';
            ctx.fillRect(g.x - 8, baseY - 1, 16, 16);
            ctx.fillStyle = this.rgb(g.shirt);
            ctx.fillRect(g.x - 7, baseY, 14, 15);
            ctx.fillStyle = this.rgb([0, 0, 0]);
            // Subtle collar / suspenders detail
            ctx.fillStyle = g.braid ? this.rgb([7, 7, 7]) : this.rgb([2, 1, 0]);
            ctx.fillRect(g.x - 4, baseY, 2, 12);
            ctx.fillRect(g.x + 2, baseY, 2, 12);

            // Head & hair
            ctx.fillStyle = '#000000';
            ctx.fillRect(g.x - 5, baseY - 9, 10, 9);
            ctx.fillStyle = this.rgb(g.hair);
            ctx.fillRect(g.x - 4, baseY - 8, 8, 7);
            // Tiny nape skin peek
            ctx.fillStyle = this.rgb([6, 4, 2]);
            ctx.fillRect(g.x - 2, baseY - 2, 4, 2);

            // Bavarian Seppelhut or blonde twin braids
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

            // Raised cheering arm + tiny foaming beer mug!
            const armLift = isWild ? 5 : (isPlaying ? 2 : 0);
            if (!isChoking) {
                const ax = g.mugSide > 0 ? g.x + 7 : g.x - 10;
                const ay = baseY - 5 - armLift;
                // Arm sleeve
                ctx.fillStyle = this.rgb(g.shirt);
                ctx.fillRect(ax, ay + 4, 3, 6 + armLift);
                // Hand
                ctx.fillStyle = this.rgb([7, 5, 3]);
                ctx.fillRect(ax, ay + 2, 3, 2);
                // Tiny foaming mug
                ctx.fillStyle = '#000000';
                ctx.fillRect(ax - 1, ay - 4, 5, 6);
                ctx.fillStyle = this.rgb([7, 6, 1]);
                ctx.fillRect(ax, ay - 2, 3, 3);
                ctx.fillStyle = this.rgb([7, 7, 7]);
                ctx.fillRect(ax, ay - 3, 3, 1);
            }
        });

        // Cheer shout popups when rhythm heats up!
        if (isWild && !isChoking) {
            const flash = Math.floor(this.totalTimer * 4) % 2 === 0;
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.font = 'bold 7px monospace';
            if (flash) {
                ctx.fillText('EX!', 32, 166);
            } else {
                ctx.fillText('GO!', 270, 166);
            }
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

        // Graceful S-curve from funnel nozzle (160,84) around the RIGHT side of his hat into his mouth (162,116)
        pushLine(160, 84, 160, 88);
        pushLine(160, 88, 170, 90);
        pushLine(170, 90, 176, 95);
        pushLine(176, 95, 176, 112);
        pushLine(176, 112, 172, 116);
        pushLine(172, 116, 162, 116);
        return pts;
    }

    renderFunnelAndHose(ctx) {
        const fillRatio = Math.max(0, Math.min(1, this.displayLiquid / this.maxLiquid));
        const wobble = this.flowRate > 2 ? Math.sin(this.totalTimer * 24) * 1.5 : 0;

        // Funnel glass outline (trapezoid from y=42 top w=72 down to y=84 nozzle w=10)
        const topY = 42;
        const botY = 84;
        const h = botY - topY;

        for (let dy = 0; dy <= h; dy++) {
            const t = dy / h;
            const halfW = Math.floor(36 * (1 - t) + 5 * t);
            const y = topY + dy;

            ctx.fillStyle = '#000000';
            ctx.fillRect(160 - halfW - 1, y, halfW * 2 + 2, 1);

            ctx.fillStyle = this.rgb([1, 2, 3]);
            ctx.fillRect(160 - halfW, y, halfW * 2, 1);

            const liquidStartDy = Math.floor(h * (1 - fillRatio) + wobble);
            if (dy >= liquidStartDy && fillRatio > 0.01) {
                const isFoam = dy <= liquidStartDy + 4;
                ctx.fillStyle = isFoam ? this.rgb([7, 7, 7]) : this.rgb([7, 6, 1]);
                ctx.fillRect(160 - halfW, y, halfW * 2, 1);
                if (!isFoam && halfW > 4) {
                    ctx.fillStyle = this.rgb([6, 4, 0]);
                    ctx.fillRect(160 + halfW - 3, y, 3, 1);
                }
            }

            if (halfW > 4) {
                ctx.fillStyle = this.rgb([7, 7, 6]);
                ctx.fillRect(160 - halfW + 2, y, 2, 1);
            }
        }

        // Top funnel rim
        ctx.fillStyle = '#000000';
        ctx.fillRect(121, topY - 2, 78, 4);
        ctx.fillStyle = this.rgb([5, 5, 5]);
        ctx.fillRect(122, topY - 1, 76, 2);

        // Carbonation bubbles
        if (fillRatio > 0.05) {
            ctx.fillStyle = this.rgb([7, 7, 5]);
            const topLiqY = topY + Math.floor(h * (1 - fillRatio)) + 5;
            this.bubbles.forEach(b => {
                const by = Math.floor(botY - b.y * Math.max(4, botY - topLiqY));
                const t = (by - topY) / h;
                const halfW = Math.max(2, Math.floor(32 * (1 - t) + 3 * t));
                const bx = Math.floor(160 + Math.max(-halfW + 1, Math.min(halfW - 1, b.x * (1 - t * 0.8))));
                if (by > topLiqY && by < botY) {
                    ctx.fillRect(bx, by, 1, 1);
                }
            });
        }

        // Curved clear siphon hose bypassing the athlete's hat straight into his mouth
        const pts = this.hosePoints;
        const innerColor = this.flowRate > 2 ? this.rgb([7, 6, 1]) : this.rgb([4, 4, 5]);

        // Pass 1: crisp black outline
        ctx.fillStyle = '#000000';
        pts.forEach(p => ctx.fillRect(p.x - 3, p.y - 3, 6, 6));

        // Pass 2: inner clear glass / flowing beer
        ctx.fillStyle = innerColor;
        pts.forEach(p => ctx.fillRect(p.x - 2, p.y - 2, 4, 4));

        // Pass 3: subtle specular glass shine
        ctx.fillStyle = this.rgb([7, 7, 6]);
        pts.forEach((p, idx) => {
            if (idx % 2 === 0) ctx.fillRect(p.x - 1, p.y - 2, 1, 1);
        });

        // Golden gulp slugs racing along the curved hose!
        this.hosePulses.forEach(pulse => {
            const idx = Math.min(pts.length - 1, Math.floor(pulse.t * (pts.length - 1)));
            const p = pts[idx];
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        });
    
    }

    renderChuggerAthlete(ctx, player) {
        const cx = 158;
        const bob = Math.round(this.throatBob * 1.5);
        const choking = this.chokeTimer > 0;
        const done = this.phase === PHASE.FINISHED;

        // Soft grounding shadow on tavern floor
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(cx - 14, 171, 30, 3);
        ctx.fillRect(cx - 10, 170, 22, 1);

        // Rounded leather boots (flat on y = 172)
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 12, 166, 9, 6);
        ctx.fillRect(cx - 13, 168, 2, 4);
        ctx.fillRect(cx + 4, 166, 10, 6);
        ctx.fillRect(cx + 13, 168, 2, 4);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(cx - 10, 167, 5, 2);
        ctx.fillRect(cx + 6, 167, 5, 2);

        // Ribbed grey Bavarian Loferl socks + bare knees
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

        // Shaded Lederhosen shorts with Latz flap & brass buckle
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 12, 138, 25, 13);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(cx - 11, 139, 23, 11);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(cx - 11, 139, 3, 11);
        ctx.fillRect(cx - 11, 139, 23, 2);
        ctx.fillRect(cx - 6, 142, 12, 1);
        ctx.fillRect(cx - 1, 147, 3, 4);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(cx - 1, 139, 3, 2);
        ctx.fillRect(cx - 5, 141, 1, 1);
        ctx.fillRect(cx + 5, 141, 1, 1);

        // Crisp 2x2 checkered Trachtenhemd torso
        const tx = cx - 11;
        const ty = 124 + bob;
        ctx.fillStyle = '#000000';
        ctx.fillRect(tx - 1, ty - 1, 25, 16);
        for (let dy = 0; dy < 14; dy++) {
            for (let dx = 0; dx < 23; dx++) {
                const check = (Math.floor(dx / 2) + Math.floor(dy / 2)) % 2 === 0;
                ctx.fillStyle = check ? this.rgb([7, 7, 7]) : this.rgb([3, 5, 7]);
                ctx.fillRect(tx + dx, ty + dy, 1, 1);
            }
        }
        // Hosenträger suspenders + H-chest strap + gold emblem
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(tx + 4, ty, 3, 14);
        ctx.fillRect(tx + 16, ty, 3, 14);
        ctx.fillRect(tx + 4, ty + 5, 15, 3);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(tx + 10, ty + 5, 3, 3);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(tx + 11, ty + 6, 1, 1);

        // Neck + bobbing Adam's apple
        const gulpY = 121 + Math.round((1 - this.throatBob) * -2) + bob;
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 4, 118 + bob, 9, 7);
        ctx.fillStyle = this.rgb([6, 4, 2]);
        ctx.fillRect(cx - 3, 118 + bob, 7, 6);
        ctx.fillStyle = this.rgb([7, 5, 3]);
        ctx.fillRect(cx - 1, gulpY, 3, 2);

        // Arms per state (no goalpost arms blocking the head!)
        if (choking) {
            const wave = Math.floor(Math.sin(this.totalTimer * 35) * 4);
            ctx.fillStyle = '#000000';
            ctx.fillRect(tx - 10, ty - 4 + wave, 11, 7);
            ctx.fillRect(tx + 22, ty - 4 - wave, 11, 7);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(tx - 4, ty - 2 + wave, 5, 4);
            ctx.fillRect(tx + 22, ty - 2 - wave, 5, 4);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(tx - 9, ty - 3 + wave, 5, 5);
            ctx.fillRect(tx + 27, ty - 3 - wave, 5, 5);
        } else if (done) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(tx - 8, ty - 14, 7, 17);
            ctx.fillRect(tx + 24, ty - 14, 7, 17);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(tx - 6, ty - 1, 5, 4);
            ctx.fillRect(tx + 24, ty - 1, 5, 4);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(tx - 7, ty - 13, 5, 12);
            ctx.fillRect(tx + 25, ty - 13, 5, 12);
            ctx.fillRect(tx - 8, ty - 15, 6, 4);
            ctx.fillRect(tx + 25, ty - 15, 6, 4);
        } else {
            // Left arm relaxed on hip!
            ctx.fillStyle = '#000000';
            ctx.fillRect(tx - 6, ty + 1, 6, 7);
            ctx.fillRect(tx - 7, ty + 6, 6, 10);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(tx - 5, ty + 2, 5, 5);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(tx - 6, ty + 7, 4, 5);
            ctx.fillRect(tx - 4, ty + 12, 4, 3); // hand resting on hip

            // Right arm holding the curved hose naturally beside his face!
            ctx.fillStyle = '#000000';
            ctx.fillRect(tx + 23, ty, 6, 7);
            ctx.fillRect(tx + 26, 112 + bob, 6, ty - (112 + bob) + 5);
            ctx.fillStyle = this.rgb([7, 7, 7]);
            ctx.fillRect(tx + 23, ty + 1, 5, 5);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(tx + 27, 113 + bob, 4, ty - (113 + bob) + 4);
        }

        // Clean symmetric front-facing Bavarian head!
        const hx = cx - 7;
        const hy = 106 + bob;
        const puff = (!choking && !done && this.throatBob > 0.3) ? 1 : 0;

        // Rounded head outline + ears
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx - 1 - puff, hy, 17 + puff * 2, 12);
        ctx.fillRect(hx + 1, hy - 1, 13, 14);
        ctx.fillRect(hx - 3, hy + 4, 3, 4);  // left ear outline
        ctx.fillRect(hx + 15, hy + 4, 3, 4); // right ear outline

        // Skin fill (turns crimson when choking!)
        ctx.fillStyle = choking ? this.rgb([7, 2, 2]) : this.rgb([7, 5, 3]);
        ctx.fillRect(hx - puff, hy + 1, 15 + puff * 2, 10);
        ctx.fillRect(hx + 2, hy, 11, 12);
        ctx.fillRect(hx - 2, hy + 5, 2, 2);  // left ear
        ctx.fillRect(hx + 15, hy + 5, 2, 2); // right ear

        // Side hair tufts peeking beneath the hat
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(hx, hy, 2, 5);
        ctx.fillRect(hx + 13, hy, 2, 5);
        ctx.fillRect(hx + 2, hy, 11, 1);

        // Proper green Bavarian Seppelhut sitting squarely ON TOP of his head!
        const hatLift = choking
            ? -7 + Math.floor(Math.sin(this.totalTimer * 30) * 2)
            : (done ? -2 : 0);
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx - 2, hy - 3 + hatLift, 19, 4);
        ctx.fillRect(hx + 2, hy - 8 + hatLift, 11, 5);
        ctx.fillStyle = this.rgb([0, 2, 0]);
        ctx.fillRect(hx - 1, hy - 2 + hatLift, 17, 2); // dark brim & band
        ctx.fillStyle = this.rgb([0, 4, 1]);
        ctx.fillRect(hx + 3, hy - 7 + hatLift, 9, 4);  // green crown
        ctx.fillRect(hx + 4, hy - 8 + hatLift, 7, 1);
        // White Gamsbart feather sticking up-left!
        ctx.fillStyle = this.rgb([7, 7, 7]);
        ctx.fillRect(hx + 1, hy - 10 + hatLift, 2, 4);
        ctx.fillRect(hx, hy - 11 + hatLift, 1, 2);

        // Eyes, rosy cheeks, nose & mouth per state
        if (choking) {
            ctx.fillStyle = '#000000';
            // Dizzy X-eyes
            ctx.fillRect(hx + 3, hy + 4, 3, 1);
            ctx.fillRect(hx + 4, hy + 3, 1, 3);
            ctx.fillRect(hx + 9, hy + 4, 3, 1);
            ctx.fillRect(hx + 10, hy + 3, 1, 3);
            // Wide coughing mouth spraying foam
            ctx.fillRect(hx + 5, hy + 8, 6, 3);
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.fillRect(hx + 8, hy + 8, 4, 2);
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
            // Cute eyebrows + eyes glancing slightly UP-RIGHT toward the beer stream!
            ctx.fillStyle = this.rgb([2, 1, 0]);
            ctx.fillRect(hx + 3, hy + 2, 3, 1);
            ctx.fillRect(hx + 9, hy + 2, 3, 1);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(hx + 3, hy + 4, 3, 2);
            ctx.fillRect(hx + 9, hy + 4, 3, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 5, hy + 4, 1, 2);
            ctx.fillRect(hx + 11, hy + 4, 1, 2);

            // Nose & rosy cheeks (puff outward on clean gulps!)
            ctx.fillStyle = this.rgb([6, 4, 2]);
            ctx.fillRect(hx + 7, hy + 6, 2, 2);
            ctx.fillStyle = this.rgb([7, 2, 2]);
            ctx.fillRect(hx + 1 - puff, hy + 7, 2 + puff, 2);
            ctx.fillRect(hx + 12, hy + 7, 2 + puff, 2);

            // Lips sealed right onto the curved hose end entering from the right!
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx + 8, hy + 8, 6, 4);
            ctx.fillStyle = this.rgb([6, 4, 2]);
            ctx.fillRect(hx + 8, hy + 9, 4, 2);
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.fillRect(hx + 12, hy + 9, 2, 2);

            // Right hand fingers drawn OVER the hose at (176, 111) so he actually grips it!
            ctx.fillStyle = '#000000';
            ctx.fillRect(173, 108 + bob, 6, 6);
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(174, 109 + bob, 4, 4);

            // Effort sweat drop at high combo
            if (this.combo >= 6 && Math.floor(this.totalTimer * 8) % 2 === 0) {
                ctx.fillStyle = this.rgb([3, 6, 7]);
                ctx.fillRect(hx - 4, hy + 1, 2, 2);
            }
        }

        // Comic "BURP!" speech bubble on finish
        if (done) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx + 15, 96, 38, 12);
            ctx.strokeStyle = '#000000';
            ctx.strokeRect(cx + 15, 96, 38, 12);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx + 13, 104, 3, 3);
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 7px monospace';
            ctx.fillText('BURP!', cx + 21, 104);
        }

        // Player name tag below boots on tavern floor
        ctx.fillStyle = player.sponsor?.ui_accent || '#FFDB00';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(player.name, cx + 1, 184);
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

        ctx.fillStyle = '#AAAAAA';
        ctx.font = '7px monospace';
        ctx.fillText(`COMBO: x${1 + Math.floor(this.combo / 3)}`, 228, 68);

        // Flow momentum bar
        ctx.fillText('FLOW', 228, 80);
        ctx.fillStyle = '#222222';
        ctx.fillRect(256, 74, 48, 6);
        ctx.fillStyle = this.rgb([0, 7, 2]);
        ctx.fillRect(256, 74, Math.floor((this.flowRate / 26) * 48), 6);

        // Choke risk meter
        ctx.fillStyle = '#AAAAAA';
        ctx.fillText('CHOKE', 228, 94);
        ctx.fillStyle = '#222222';
        ctx.fillRect(256, 88, 48, 6);
        ctx.fillStyle = this.chokeMeter > 0.65 ? this.rgb([7, 0, 0]) : this.rgb([7, 4, 0]);
        ctx.fillRect(256, 88, Math.floor(this.chokeMeter * 48), 6);
    }

    renderKeyPrompts(ctx) {
        const mobile = Boolean(window.app?.input?.isMobileMode());

        const active = this.phase === PHASE.PLAYING && this.chokeTimer <= 0;
        const needA = active && this.expectedButton === 'BUTTON_A';
        const needB = active && this.expectedButton === 'BUTTON_B';

        const drawBtn = (x, y, label, sub, isNext, flash) => {
            ctx.fillStyle = flash > 0.1
                ? '#FFFFFF'
                : (isNext ? this.rgb([0, 6, 1]) : '#222222');
            ctx.fillRect(x, y, 48, 28);
            ctx.strokeStyle = isNext ? '#FFFFFF' : '#555555';
            ctx.strokeRect(x, y, 48, 28);

            ctx.fillStyle = (flash > 0.1 || isNext) ? '#000000' : '#888888';
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(label, x + 24, y + 18);

            ctx.fillStyle = '#CCCCCC';
            ctx.font = '6px monospace';
            ctx.fillText(sub, x + 24, y + 36);
            ctx.textAlign = 'left';
        };

        drawBtn(26, 118, mobile ? 'TAP A' : 'LEFT / [A]', needA, this.flashA);
        drawBtn(244, 118, mobile ? 'TAP B' : 'RIGHT / [D]', needB, this.flashB);
    }

    renderIntroOverlay(ctx, player) {
        const mobile = Boolean(window.app?.input?.isMobileMode());

        ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
        ctx.fillRect(36, 48, 248, 108);
        ctx.strokeStyle = player.sponsor?.ui_accent || '#FFDB00';
        ctx.strokeRect(36, 48, 248, 108);

        if (player.sponsor && this.lobby) {
            this.lobby.renderMiniFlag(ctx, player.sponsor, 48, 59);
        }
        ctx.fillStyle = player.sponsor?.ui_accent || '#FFDB00';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(`UP NEXT: ${player.name}`, 66, 66);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('EVENT 1: CHUG SIPHON (1.50 L)', 48, 84);

        ctx.fillStyle = '#CCCCCC';
        ctx.font = '7px monospace';
        ctx.fillText('1. ALTERNATE [A] AND [B] IN RHYTHM', 48, 100);
        ctx.fillText('2. DOUBLE-TAP = CHOKE (1.35s LOSS!)', 48, 112);
        ctx.fillText('3. UNDER 4.50s = SCORE NEAR 10.0!', 48, 124);

        if (Math.floor(this.totalTimer * 3) % 2 === 0) {
            ctx.fillStyle = '#00FF00';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(mobile ? 'TAP START TO BEGIN!' : 'PRESS SPACE / [A] TO START!', 160, 144);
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
        const mobile = Boolean(window.app?.input?.isMobileMode());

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
        ctx.fillText(`${this.ratingText}  |  CHOKES: ${this.chokeCount}`, 160, 116);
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