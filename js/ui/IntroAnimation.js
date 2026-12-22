import AthleteAnimator from '../render/AthleteAnimator.js';

export default class IntroAnimation {
    constructor(renderer, synth, musicPlayer, assetLoader) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.assetLoader = assetLoader;

        this.isFinished = false;
        this.timer = 0;
        this.foamSpawnTimer = 0;
        this.particles = [];
        this.fanfarePlayed = false;
        this.fanfareNodes = [];
        this.activeMusicAsset = null;

        // Foot-pivot world coordinates
        this.runnerX = -24;
        this.runnerY = 142;

        this.animator = null;
    }

    reset(introMusicAsset, athleteJson = null) {
        this.stopAudio();

        this.timer = 0;
        this.foamSpawnTimer = 0;
        this.isFinished = false;
        this.fanfarePlayed = false;
        this.runnerX = -24;
        this.runnerY = 142;
        this.particles = [];
        this.activeMusicAsset = introMusicAsset;

        const spriteImg = this.assetLoader.get('bavarian_athlete');
        this.animator = new AthleteAnimator(this.renderer.ctx, spriteImg, athleteJson);
        this.animator.setAnimation('run');

        if (this.musicPlayer && introMusicAsset) {
            this.musicPlayer.playTrack(introMusicAsset, 0.0);
        }
    }

    stopAudio() {
        if (this.musicPlayer) {
            this.musicPlayer.stop();
        }
        this.fanfareNodes.forEach(node => {
            try { node.stop(); } catch (_) {}
            try { node.disconnect(); } catch (_) {}
        });
        this.fanfareNodes = [];
    }

    update(dt, input) {
        this.timer += dt;

        if (input.isJustPressed('START') || input.isJustPressed('BUTTON_A')) {
            this.stopAudio();
            this.isFinished = true;
            return;
        }

        // Sequential animation states (foot-pivot coordinates)
        if (this.timer < 3.4) {
            this.animator.setAnimation('run');
            this.runnerX = -24 + this.timer * 55; // reaches x=163 (foot of stairs)
            this.runnerY = 142;
        } else if (this.timer < 5.2) {
            this.animator.setAnimation('climb');
            const p = (this.timer - 3.4) / 1.8;
            this.runnerX = 163 + p * (218 - 163);
            this.runnerY = 142 + p * (82 - 142); // lands on top step beside keg
        } else if (this.timer < 6.4) {
            this.animator.setAnimation('strike');
            this.runnerX = 218;
            this.runnerY = 82;
            if (!this.fanfarePlayed) {
                if (this.musicPlayer) this.musicPlayer.stop();
                this.playOlympicFanfare();
                this.fanfarePlayed = true;
            }
            this.updateFoamSpawner(dt);
        } else {
            this.animator.setAnimation('triumph');
            this.runnerX = 218;
            this.runnerY = 82;
            this.updateFoamSpawner(dt);
        }

        if (this.animator) {
            this.animator.update(dt);
        }

        // Framerate-independent particle physics with gravity
        const gravity = 120;
        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += gravity * dt;
            p.life -= dt;
        });
        this.particles = this.particles.filter(p => p.life > 0 && p.y < 146);
    }

    updateFoamSpawner(dt) {
        this.foamSpawnTimer += dt;
        while (this.foamSpawnTimer >= 0.04) {
            this.foamSpawnTimer -= 0.04;
            this.spawnKegFoamParticle(242, 62);
        }
    }

    spawnKegFoamParticle(x, y) {
        if (this.particles.length >= 60) return;
        this.particles.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 48,
            vy: -Math.random() * 60 - 25,
            life: 0.7 + Math.random() * 0.4,
            color: Math.random() > 0.3 ? [7, 7, 7] : [7, 6, 2]
        });
    }

    playOlympicFanfare() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;

        const now = this.synth.ctx.currentTime;
        this.fanfareNodes = [
            ...this.synth.playTone(392.0, now, 0.2, 0.28, 0, 'lead'),
            ...this.synth.playTone(523.25, now + 0.24, 0.2, 0.28, 0, 'lead'),
            ...this.synth.playTone(659.25, now + 0.48, 0.2, 0.28, 0, 'lead'),
            ...this.synth.playTone(783.99, now + 0.72, 0.65, 0.34, 0, 'lead')
        ];
    }

    render() {
        const ctx = this.renderer.ctx;

        // 1. Background
        const bgImg = this.assetLoader ? this.assetLoader.get('stadium_bg') : null;
        if (bgImg) {
            ctx.drawImage(bgImg, 0, 0);
        } else {
            this.renderer.clear('#020208');
        }

        // 2. Temporary placeholder stairs (replaced by real Bierzelt background in Phase 2-4)
        ctx.fillStyle = '#333344';
        for (let i = 0; i < 6; i++) {
            ctx.fillRect(160 + (i * 10), 142 - (i * 12), 60, 12);
        }

        // 3. Temporary keg sitting flush on top step (y = 82)
        ctx.fillStyle = this.renderer.atari9BitToRgb([5, 3, 1]);
        ctx.fillRect(232, 57, 30, 25);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
        ctx.fillRect(230, 59, 34, 3);
        ctx.fillRect(230, 75, 34, 3);

        // 4. Foam particles
        this.particles.forEach(p => {
            ctx.fillStyle = this.renderer.atari9BitToRgb(p.color);
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), 3, 3);
        });

        // 5. Athlete sprite drawn from foot pivot
        if (this.animator) {
            this.animator.draw(this.runnerX, this.runnerY);
        }

        // 6. Title text
        ctx.font = "bold 8px monospace";
        if (this.timer >= 5.2) {
            ctx.fillStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
            ctx.fillText("O'ZAPFT IS! THE HOLY KEG IS TAPPED!", 66, 18);
        } else {
            ctx.fillStyle = '#ffffff';
            ctx.fillText("DRINKING GAMES 1988", 98, 18);
        }

        // 7. Karaoke box below floor line (never overlaps runner)
        this.renderKaraokeBox(ctx);

        // 8. Prompt
        if (Math.floor(this.timer * 3) % 2 === 0) {
            ctx.fillStyle = '#00ff00';
            ctx.font = "8px monospace";
            ctx.fillText("PRESS SPACE / START TO CONTINUE", 75, 192);
        }
    }

    renderKaraokeBox(ctx) {
        if (!this.activeMusicAsset || !this.activeMusicAsset.lyrics) return;
        const currentBeat = this.musicPlayer ? this.musicPlayer.getCurrentBeat() : 0;

        const currentLyric = this.activeMusicAsset.lyrics.find(
            l => currentBeat >= l.startBeat && currentBeat < l.endBeat
        );

        if (currentLyric) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillRect(10, 146, 300, 32);
            ctx.strokeStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
            ctx.strokeRect(10, 146, 300, 32);

            ctx.fillStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
            ctx.font = "7px monospace";
            const beatPulse = (currentBeat % 1.0 < 0.25) ? ">>>" : "[*]";
            ctx.fillText(`${beatPulse} PUB SING-ALONG:`, 16, 155);

            ctx.fillStyle = '#ffffff';
            ctx.font = "bold 8px monospace";
            ctx.fillText(currentLyric.line1, 16, 166);

            ctx.fillStyle = '#00ff00';
            ctx.fillText(currentLyric.line2, 16, 174);
        }
    }
}