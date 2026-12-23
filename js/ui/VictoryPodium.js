import AthleteAnimator from '../render/AthleteAnimator.js';

/**
 * Epyx Summer Games-style Victory Podium Ceremony
 * Features stepped 9-bit twilight sky, medal podium (Gold/Silver/Bronze),
 * animated sponsor flag hoisting, sponsor-colored fireworks, and real-time
 * drunken anthem ("Lall-Effekt") scaled by the winner's promille (BAC).
 */
export default class VictoryPodium {
    constructor(renderer, synth, musicPlayer, lobby, assetLoader) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.lobby = lobby;
        this.assetLoader = assetLoader;

        this.standings = [];
        this.players = [];
        this.winner = null;
        this.demoBac = 0.0;

        this.phase = 'OPENING'; // 'OPENING' | 'HOIST' | 'CELEBRATE'
        this.timer = 0;
        this.phaseTimer = 0;
        this.hoistProgress = 0; // 0..1
        this.anthemStarted = false;
        this.exitAction = null; // null | 'LOBBY' | 'REMATCH'
        this.actionLock = 0;

        this.animators = [];
        this.particles = [];
        this.musicNotes = [];
        this.fireworkTimer = 0;
        this.noteTimer = 0;

        this.stars = Array.from({ length: 34 }, (_, i) => ({
            x: (i * 61 + 13) % 320,
            y: 26 + ((i * 29) % 86),
            phase: i * 0.9
        }));
    }

    start(eventResults = [], players = []) {
        this.musicPlayer?.stop();
        this.standings = Array.isArray(eventResults) ? eventResults : [];
        this.players = Array.isArray(players) ? players : [];

        // Enrich top 3 with current player promille
        this.topThree = this.standings.slice(0, 3).map(entry => {
            const p = this.players.find(pl => pl.id === entry.player_id);
            return {
                ...entry,
                promille: p ? p.promille : (entry.promille_added || 0)
            };
        });

        this.winner = this.topThree[0] || null;
        this.demoBac = this.winner ? this.winner.promille : 0.0;

        this.phase = 'OPENING';
        this.timer = 0;
        this.phaseTimer = 0;
        this.hoistProgress = 0;
        this.anthemStarted = false;
        this.exitAction = null;
        this.actionLock = 0.45;
        this.particles = [];
        this.musicNotes = [];
        this.fireworkTimer = 0;
        this.noteTimer = 0;

        // Build independent animators for up to 3 podium spots (reuses Bavarian athlete sheet!)
        const spriteImg = this.assetLoader?.get('bavarian_athlete');
        const spriteJson = this.assetLoader?.getJson('bavarian_athlete_json');
        this.animators = this.topThree.map((_, rank) => {
            if (!spriteImg) return null;
            const anim = new AthleteAnimator(this.renderer.ctx, spriteImg, spriteJson);
            anim.setAnimation(rank === 0 ? 'triumph' : 'idle');
            return anim;
        });

        this.playOpeningDrumroll();
    }

    playOpeningDrumroll() {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        for (let i = 0; i < 8; i++) {
            this.synth.playDrum(260, now + i * 0.11, 0.05, 0.10, null, 'snare');
        }
        this.synth.playDrum(110, now + 0.92, 0.16, 0.24, null, 'kick');
    }

    /**
     * Pads all 3 channels to equal bar length and repeats twice for a satisfying flag hoist.
     */
    playExtendedAnthem(sponsor, bac) {
        if (!sponsor || !this.musicPlayer) return;

        if (sponsor.chiptune_anthem && sponsor.chiptune_anthem.ym2149_channels) {
            const rawChannels = sponsor.chiptune_anthem.ym2149_channels;
            const entries = Object.entries(rawChannels);

            let maxBeats = 0;
            entries.forEach(([, arr]) => {
                const sum = (Array.isArray(arr) ? arr : []).reduce((a, n) => a + (n.duration || 0), 0);
                if (sum > maxBeats) maxBeats = sum;
            });

            const padded = {};
            entries.forEach(([key, arr], idx) => {
                const track = Array.isArray(arr) ? [...arr] : [];
                const sum = track.reduce((a, n) => a + (n.duration || 0), 0);
                if (sum < maxBeats) {
                    track.push({ note: 'REST', duration: Math.round((maxBeats - sum) * 100) / 100 });
                }
                padded[key] = {
                    instrument: idx === 1 ? 'bass' : 'lead',
                    volume: idx === 0 ? 0.24 : 0.16,
                    track: [...track, ...track] // 2 majestic anthem verses
                };
            });

            this.musicPlayer.playTrack({
                tempo_bpm: sponsor.chiptune_anthem.tempo_bpm || 115,
                loop: false,
                ym2149_channels: padded
            }, bac);
            return;
        }

        this.musicPlayer.playSponsorAnthem(sponsor, bac);
    }

    replayWithMoreBeer() {
        if (!this.winner) return;
        this.demoBac = this.demoBac >= 2.8 ? 0.0 : Math.round((this.demoBac + 0.8) * 10) / 10;
        this.hoistProgress = 0.05;
        this.phase = 'HOIST';
        this.phaseTimer = 0;
        this.anthemStarted = true;
        this.playExtendedAnthem(this.winner.sponsor, this.demoBac);
    }

    update(dt, input) {
        this.timer += dt;
        this.phaseTimer += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);

        this.animators.forEach(a => a?.update(dt));

        // Phase flow: OPENING -> HOIST -> CELEBRATE
        if (this.phase === 'OPENING' && this.phaseTimer >= 1.15) {
            this.phase = 'HOIST';
            this.phaseTimer = 0;
            if (!this.anthemStarted && this.winner?.sponsor) {
                this.anthemStarted = true;
                this.playExtendedAnthem(this.winner.sponsor, this.demoBac);
            }
        } else if (this.phase === 'HOIST') {
            // Drunken tempo slows hoist down slightly too!
            const drunkFactor = Math.min(this.demoBac / 3.0, 1.0);
            const hoistDuration = 4.6 + drunkFactor * 2.2;
            this.hoistProgress = Math.min(1, this.phaseTimer / hoistDuration);

            // Spawn drifting retro music notes while anthem plays
            this.noteTimer += dt;
            if (this.noteTimer >= (0.36 + drunkFactor * 0.14)) {
                this.noteTimer = 0;
                this.musicNotes.push({
                    x: 248 + Math.random() * 24,
                    y: 44 + (1 - this.hoistProgress) * 76,
                    vx: -14 - Math.random() * 14,
                    vy: -16 - Math.random() * 10,
                    life: 1.4,
                    tilted: drunkFactor > 0.3,
                    color: drunkFactor > 0.4 ? [7, 6, 1] : [7, 7, 7]
                });
            }

            if (this.hoistProgress >= 1) {
                this.phase = 'CELEBRATE';
                this.phaseTimer = 0;
                this.spawnFirework(80, 56);
                this.spawnFirework(196, 48);
            }
        } else if (this.phase === 'CELEBRATE') {
            this.fireworkTimer += dt;
            if (this.fireworkTimer >= 1.1) {
                this.fireworkTimer = 0;
                this.spawnFirework(36 + Math.random() * 190, 38 + Math.random() * 44);
            }
        }

        // Update fireworks, confetti & musical notes
        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt;
        });
        this.particles = this.particles.filter(p => p.life > 0 && p.y < 180);

        this.musicNotes.forEach(n => {
            n.x += n.vx * dt;
            n.y += n.vy * dt + Math.sin(this.timer * 7 + n.x * 0.1) * (this.demoBac >= 0.8 ? 14 : 4) * dt;
            n.life -= dt;
        });
        this.musicNotes = this.musicNotes.filter(n => n.life > 0);

        // User controls
        if (this.actionLock <= 0) {
            if (input.isJustPressed('BUTTON_B')) {
                this.synth.playSelectSFX();
                this.replayWithMoreBeer();
                this.actionLock = 0.3;
            } else if (input.isJustPressed('BUTTON_A')) {
                this.musicPlayer?.stop();
                this.synth.playSelectSFX();
                this.exitAction = 'REMATCH';
            } else if (input.isJustPressed('START')) {
                this.musicPlayer?.stop();
                this.synth.playConfirmSFX();
                this.exitAction = 'LOBBY';
            }
        }
    }

    spawnFirework(cx, cy) {
        const accent = this.winner?.sponsor?.ui_accent || '#FFDB00';
        const palette = [accent, '#FFFFFF', '#FFDB00', '#6DB6FF'];
        const count = 18;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
            const speed = 26 + Math.random() * 28;
            this.particles.push({
                x: cx,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                gravity: 42,
                size: i % 3 === 0 ? 2 : 1,
                life: 0.75 + Math.random() * 0.35,
                css: palette[i % palette.length]
            });
        }
    }

    rgb(triplet) {
        return this.renderer.atari9BitToRgb(triplet);
    }

    getBacLabel(bac) {
        if (bac >= 2.0) return 'WASTED LALL-MODE!';
        if (bac >= 1.2) return 'SLURRED ANTHEM!';
        if (bac >= 0.4) return 'TIPSY ANTHEM';
        return 'SOBER CHAMPION';
    }

    render() {
        const ctx = this.renderer.ctx;

        // 1. Stepped Atari ST 9-bit twilight sky
        const skyBands = [
            { y: 22, h: 24, c: [0, 0, 1] },
            { y: 46, h: 24, c: [0, 0, 2] },
            { y: 70, h: 22, c: [1, 1, 3] },
            { y: 92, h: 20, c: [2, 1, 3] },
            { y: 112, h: 22, c: [3, 2, 2] },
            { y: 134, h: 28, c: [2, 1, 1] }
        ];
        skyBands.forEach(b => {
            ctx.fillStyle = this.rgb(b.c);
            ctx.fillRect(0, b.y, 320, b.h);
        });

        // 2. Twinkling pixel stars & crescent moon
        this.stars.forEach(s => {
            const twinkle = Math.sin(this.timer * 3.5 + s.phase) > 0.3;
            ctx.fillStyle = twinkle ? '#FFFFFF' : this.rgb([5, 5, 6]);
            ctx.fillRect(s.x, s.y, 1, 1);
        });
        ctx.fillStyle = this.rgb([7, 7, 5]);
        ctx.fillRect(36, 40, 8, 8);
        ctx.fillRect(34, 42, 12, 4);
        ctx.fillStyle = this.rgb([0, 0, 2]);
        ctx.fillRect(40, 39, 7, 7);

        // 3. Distant stadium/festival tent silhouettes along horizon
        ctx.fillStyle = this.rgb([1, 1, 2]);
        for (let x = 0; x < 320; x += 36) {
            ctx.fillRect(x, 124, 34, 38);
            ctx.fillRect(x + 6, 118, 22, 6);
            ctx.fillRect(x + 12, 113, 10, 5);
        }

        // 4. Fireworks & confetti behind podium athletes
        this.particles.forEach(p => {
            ctx.fillStyle = p.css;
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });

        // 5. Tall Silver Flagpole & Hoisting Waving Sponsor Flag!
        this.renderFlagpoleAndFlag(ctx);

        // 6. Victory Podium (Silver Left, Gold Center, Bronze Right)
        this.renderPodiumBlocks(ctx);

        // 7. Top 3 Athletes standing on podium + Gold/Silver/Bronze medals!
        this.renderPodiumAthletes(ctx);

        // 8. Floating retro eighth-notes (tilted when drunken Lall-Effekt is active!)
        this.renderMusicNotes(ctx);

        // 9. Cheering crowd silhouettes + camera flashes along bottom
        this.renderCrowdForeground(ctx);

        // 10. Top header, Champion Banner & Footer controls
        this.renderer.renderStatusHeader('MEDAL CEREMONY', 'VICTORY PODIUM');
        this.renderChampionBanner(ctx);
        this.renderFooter(ctx);

        // 11. Opening horizontal scanline wipe
        if (this.phase === 'OPENING' && this.phaseTimer < 0.65) {
            const ratio = Math.max(0, 1 - this.phaseTimer / 0.65);
            const cover = Math.ceil(10 * ratio);
            ctx.fillStyle = '#000000';
            for (let y = 0; y < 200; y += 10) ctx.fillRect(0, y, 320, cover);
        }
    }

    renderFlagpoleAndFlag(ctx) {
        const px = 248;
        // Pedestal base
        ctx.fillStyle = '#000000';
        ctx.fillRect(px - 7, 152, 16, 9);
        ctx.fillStyle = this.rgb([5, 5, 5]);
        ctx.fillRect(px - 6, 153, 14, 7);

        // Tall silver flagpole
        ctx.fillStyle = '#000000';
        ctx.fillRect(px - 1, 36, 4, 118);
        ctx.fillStyle = this.rgb([6, 6, 6]);
        ctx.fillRect(px, 37, 2, 116);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px, 37, 1, 116);

        // Golden finial orb on top
        ctx.fillStyle = '#000000';
        ctx.fillRect(px - 3, 31, 8, 7);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(px - 2, 32, 6, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px - 1, 33, 2, 2);

        // Halyard rope
        ctx.fillStyle = this.rgb([4, 4, 4]);
        ctx.fillRect(px + 3, 39, 1, 114);

        // Waving 48x24 Sponsor Parody Flag (hoists from bottom y=126 -> peak y=41!)
        if (this.winner?.sponsor && this.lobby) {
            const drunkenHiccup = (this.phase === 'HOIST' && this.demoBac >= 1.0)
                ? Math.round(Math.sin(this.timer * 14) * 2)
                : 0;
            const flagY = Math.floor(126 - this.hoistProgress * 85 + drunkenHiccup);
            this.lobby.renderWavingFlag(ctx, this.winner.sponsor, px + 3, flagY);
        }
    }

    renderPodiumBlocks(ctx) {
        const blocks = [
            { x: 46,  y: 128, w: 54, h: 33, rank: '2', main: [5, 5, 5], top: [7, 7, 7], entry: this.topThree[1] },
            { x: 101, y: 112, w: 58, h: 49, rank: '1', main: [7, 5, 0], top: [7, 7, 3], entry: this.topThree[0] },
            { x: 160, y: 138, w: 54, h: 23, rank: '3', main: [5, 3, 1], top: [7, 4, 1], entry: this.topThree[2] }
        ];

        blocks.forEach(b => {
            ctx.fillStyle = '#000000';
            ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
            ctx.fillStyle = this.rgb(b.main);
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = this.rgb(b.top);
            ctx.fillRect(b.x, b.y, b.w, 4);

            // Rank numeral
            ctx.textAlign = 'center';
            ctx.font = 'bold 12px monospace';
            ctx.fillStyle = '#000000';
            ctx.fillText(b.rank, b.x + Math.floor(b.w / 2) + 1, b.y + 18);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(b.rank, b.x + Math.floor(b.w / 2), b.y + 17);

            // Name & score on block if occupied
            if (b.entry && b.h >= 30) {
                ctx.font = 'bold 6px monospace';
                ctx.fillStyle = '#000000';
                ctx.fillText(b.entry.player_name.slice(0, 8), b.x + Math.floor(b.w / 2), b.y + 27);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(`${b.entry.calculated_score.toFixed(1)}`, b.x + Math.floor(b.w / 2), b.y + Math.min(b.h - 4, 38));
            }
            ctx.textAlign = 'left';
        });
    }

    renderPodiumAthletes(ctx) {
        const spots = [
            { x: 130, y: 112, flip: false, medal: [7, 6, 1] }, // 1st Gold
            { x: 73,  y: 128, flip: false, medal: [6, 6, 6] }, // 2nd Silver
            { x: 187, y: 138, flip: true,  medal: [6, 3, 1] }  // 3rd Bronze
        ];

        this.topThree.forEach((entry, rank) => {
            const spot = spots[rank];
            const anim = this.animators[rank];
            const swayX = (rank === 0 && this.demoBac >= 1.0)
                ? Math.round(Math.sin(this.timer * 3.8) * (this.demoBac >= 2.0 ? 3 : 1.5))
                : 0;
            const hop = (rank === 0 && this.phase === 'CELEBRATE')
                ? -Math.floor(Math.abs(Math.sin(this.timer * 6)) * 2)
                : 0;

            if (anim) {
                anim.draw(spot.x + swayX, spot.y + hop, spot.flip);
            }

            // Gleaming medal around chest!
            const mx = Math.floor(spot.x + swayX - 2);
            const my = Math.floor(spot.y + hop - 21);
            ctx.fillStyle = this.rgb([6, 0, 1]); // ribbon
            ctx.fillRect(mx, my - 3, 4, 3);
            ctx.fillStyle = '#000000';
            ctx.fillRect(mx - 1, my, 6, 5);
            ctx.fillStyle = this.rgb(spot.medal);
            ctx.fillRect(mx, my + 1, 4, 3);

            // Drunken "HIC!" bubble over champion at high BAC
            if (rank === 0 && this.demoBac >= 1.2 && Math.floor(this.timer * 1.4) % 3 === 0) {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(spot.x + swayX + 12, spot.y - 44, 28, 11);
                ctx.strokeStyle = '#000000';
                ctx.strokeRect(spot.x + swayX + 12, spot.y - 44, 28, 11);
                ctx.fillStyle = '#000000';
                ctx.font = 'bold 6px monospace';
                ctx.fillText('HIC!', spot.x + swayX + 18, spot.y - 36);
            }
        });
    }

    renderMusicNotes(ctx) {
        this.musicNotes.forEach(n => {
            const x = Math.floor(n.x);
            const y = Math.floor(n.y);
            ctx.fillStyle = this.rgb(n.color);
            ctx.fillRect(x, y + 3, 3, 2);
            ctx.fillRect(x + 2, y, 1, 4);
            ctx.fillRect(x + (n.tilted ? 1 : 2), y, 3, 1);
        });
    }

    renderCrowdForeground(ctx) {
        // Dark cheering crowd line + random retro camera flashes
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 160, 320, 20);
        for (let x = 4; x < 320; x += 14) {
            const bounce = Math.floor(Math.abs(Math.sin(this.timer * 7 + x * 0.2)) * (this.phase === 'CELEBRATE' ? 3 : 1));
            ctx.fillStyle = this.rgb([1, 1, 2]);
            ctx.fillRect(x, 164 - bounce, 10, 16 + bounce);
            ctx.fillRect(x + 2, 159 - bounce, 6, 5);
        }

        // Camera flash pixels during ceremony
        if (Math.sin(this.timer * 19) > 0.92) {
            const fx = Math.floor((Math.sin(this.timer * 43) * 0.5 + 0.5) * 280) + 20;
            const fy = 162 + (Math.floor(this.timer * 10) % 8);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(fx, fy, 3, 1);
            ctx.fillRect(fx + 1, fy - 1, 1, 3);
        }
    }

    renderChampionBanner(ctx) {
        if (!this.winner) return;
        const accent = this.winner.sponsor?.ui_accent || '#FFDB00';

        ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
        ctx.fillRect(16, 28, 214, 30);
        ctx.strokeStyle = accent;
        ctx.strokeRect(16, 28, 214, 30);

        if (this.winner.sponsor && this.lobby) {
            this.lobby.renderMiniFlag(ctx, this.winner.sponsor, 22, 34);
        }
        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        ctx.fillText(
            `CHAMPION: ${this.winner.player_name}`,
            38,
            40
        );

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '7px monospace';
        ctx.fillText(
            `${this.winner.calculated_score.toFixed(1)} PTS  |  BAC: ${this.demoBac.toFixed(1)}‰`,
            22,
            52
        );

        ctx.fillStyle = this.demoBac >= 1.2 ? this.rgb([7, 4, 0]) : this.rgb([0, 7, 2]);
        ctx.textAlign = 'right';
        ctx.fillText(this.getBacLabel(this.demoBac), 224, 52);
        ctx.textAlign = 'left';
    }

    renderFooter(ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 179, 320, 21);
        ctx.fillStyle = this.rgb([7, 5, 0]);
        ctx.fillRect(0, 178, 320, 1);

        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#00FF00';
        const mobile = Boolean(window.app?.input?.isMobileMode());
        ctx.fillText(
            mobile
                ? 'USE BUTTONS BELOW: REMATCH | LOBBY | +0.8‰'
                : 'B: +0.8‰ LALL TEST  |  A: REMATCH  |  SPACE: LOBBY',
            160,
            192
        );

        ctx.textAlign = 'left';
    }
}