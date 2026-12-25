import AthleteAnimator from '../render/AthleteAnimator.js';
import { getLook } from '../shared/athlete/looks.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { athleteSheet } from '../shared/athlete/sheet.js';
import { drawMiniFlag, drawWavingFlag } from '../shared/Flags.js';
import { PODIUM_BUTTONS, drawFooterButtons } from './FooterButtons.js';
import GoldenBeer from './GoldenBeer.js';
import { AWARD_AT, FALL, drawMedal, medalHeight } from './medals.js';
import { drawText } from '../render/PixelFont.js';
import { STAGE, view } from '../render/view.js';
import { drawFerrisWheel, drawSwings } from './fairground.js';
import { placesFor } from './wings.js';

// Where things go: on the painted stage (assets/gfx/background/podium_scene.png) or, if
// that image is missing, around the blocks drawn in code. spots are first, second, third.
const PAINTED = {
    spots: [{ x: 112, y: 101 }, { x: 72, y: 118 }, { x: 152, y: 125 }],
    pole: { x: 8, baseY: 170 },
    notes: { x: 18, drift: 1 },
    moon: { x: 170, y: 33 },
    crowdTop: 170,
    banner: { x: 192, y: 26, w: 122, h: 44 }
};
const DRAWN = {
    spots: [{ x: 130, y: 106 }, { x: 73, y: 122 }, { x: 187, y: 132 }],
    pole: { x: 248, baseY: 152 },
    notes: { x: 248, drift: -1 },
    moon: { x: 34, y: 39 },
    crowdTop: 160,
    banner: { x: 16, y: 28, w: 214, h: 30 }
};
const MEDALS = [[7, 6, 1], [6, 6, 6], [6, 3, 1]];

/**
 * Copy of the painting with the black backdrop made transparent: everything connected to
 * the edge, plus the larger see-through gaps (between the flag poles, under the table).
 * Small black details stay. retouch(rgba, width) may then change the pixels.
 */
function cutOutBackdrop(image, width, height, retouch) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const left = Math.floor((width - image.width) / 2); // a slightly wider painting is centred
    ctx.drawImage(image, left, 0);

    const picture = ctx.getImageData(0, 0, width, height);
    const rgba = picture.data;
    const size = width * height;
    const corner = Math.max(0, left) * 4;
    const [r, g, b] = [rgba[corner], rgba[corner + 1], rgba[corner + 2]];
    // Not an exact match: some browsers add faint noise when a canvas is read back.
    const isBackdrop = (p) => Math.abs(rgba[p * 4] - r) + Math.abs(rgba[p * 4 + 1] - g) + Math.abs(rgba[p * 4 + 2] - b) <= 6;
    const seen = new Uint8Array(size);

    for (let start = 0; start < size; start++) {
        if (seen[start] || !isBackdrop(start)) continue;
        const area = [start];
        seen[start] = 1;
        let touchesEdge = false;
        for (let i = 0; i < area.length; i++) {
            const p = area[i];
            const x = p % width;
            if (x === 0 || x === width - 1 || p < width || p >= size - width) touchesEdge = true;
            for (const next of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
                if (next >= 0 && next < size && !seen[next] && isBackdrop(next)) {
                    seen[next] = 1;
                    area.push(next);
                }
            }
        }
        if (touchesEdge || area.length > 50) area.forEach((p) => { rgba[p * 4 + 3] = 0; });
    }

    retouch?.(rgba, width);
    ctx.putImageData(picture, 0, 0);
    return canvas;
}

/**
 * Epyx Summer Games-style Victory Podium Ceremony
 * Features stepped 9-bit twilight sky, medals handed over from bronze to gold,
 * animated sponsor flag hoisting, sponsor-colored fireworks, and real-time
 * drunken anthem ("Lall-Effekt") scaled by the winner's promille (BAC).
 */
export default class VictoryPodium {
    constructor(renderer, synth, musicPlayer, assetLoader, input = null) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.input = input;
        this.assetLoader = assetLoader;
        this.stage = null; // the painted podium, cut out once
        this.beer = new GoldenBeer();
        this.layout = DRAWN;

        this.standings = [];
        this.players = [];
        this.winner = null;
        this.winnerBac = 0.0;

        this.phase = 'OPENING'; // 'OPENING' | 'HOIST' | 'CELEBRATE'
        this.timer = 0;
        this.phaseTimer = 0;
        this.hoistProgress = 0; // 0..1
        this.anthemStarted = false;
        this.exitAction = null; // null | 'LOBBY' | 'REMATCH'
        this.actionLock = 0;

        this.animators = [];
        this.awarded = 0; // medals handed over so far
        this.particles = [];
        this.musicNotes = [];
        this.fireworkTimer = 0;
        this.noteTimer = 0;
        this.flash = null; // camera flash in the crowd
        this.nextFlashIn = 0.5;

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
        this.winnerBac = this.winner ? this.winner.promille : 0.0;

        this.phase = 'OPENING';
        this.timer = 0;
        this.phaseTimer = 0;
        this.hoistProgress = 0;
        this.awarded = 0;
        this.anthemStarted = false;
        this.exitAction = null;
        this.actionLock = 1.2; // a double tap on the table must not skip the ceremony
        this.particles = [];
        this.musicNotes = [];
        this.fireworkTimer = 0;
        this.noteTimer = 0;
        this.flash = null;
        this.nextFlashIn = 0.5;

        const painting = this.assetLoader?.get('podium_scene');
        if (!this.stage && painting && !painting.isFallback) {
            this.stage = cutOutBackdrop(painting, 320, 200, (rgba, width) => this.beer.gild(rgba, width));
        }
        this.layout = this.stage ? PAINTED : DRAWN;

        // One animator per podium spot, each with its player's figure
        this.animators = this.topThree.map((entry, rank) => {
            const sheet = athleteSheet(getLook(entry.look));
            const anim = new AthleteAnimator(this.renderer.ctx, sheet.image, sheet.data);
            anim.setAnimation(rank === 0 ? 'triumph' : 'idle');
            return anim;
        });

        this.playOpeningDrumroll();
        this.synth?.playCrowdCheerSFX?.(1.3);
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
        // Full Verse -> Chorus -> seamless Loop on the Victory Podium!
        this.musicPlayer.playSponsorAnthem(sponsor, bac, {
            loop: true,
            startAtChorus: false
        });
    }

    update(dt, input) {
        this.timer += dt;
        this.phaseTimer += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);

        this.awardMedals();

        // Phase flow: OPENING -> HOIST -> CELEBRATE
        if (this.phase === 'OPENING' && this.phaseTimer >= 1.15) {
            this.phase = 'HOIST';
            this.phaseTimer = 0;
            if (!this.anthemStarted && this.winner?.sponsor) {
                this.anthemStarted = true;
                this.playExtendedAnthem(this.winner.sponsor, this.winnerBac);
            }
        } else if (this.phase === 'HOIST') {
            // Drunken tempo slows hoist down slightly too!
            const drunkFactor = Math.min(this.winnerBac / 3.0, 1.0);
            const hoistDuration = 4.6 + drunkFactor * 2.2;
            this.hoistProgress = Math.min(1, this.phaseTimer / hoistDuration);

            // Spawn drifting retro music notes while anthem plays
            this.noteTimer += dt;
            if (this.noteTimer >= (0.36 + drunkFactor * 0.14)) {
                this.noteTimer = 0;
                this.musicNotes.push({
                    x: this.layout.notes.x + Math.random() * 24,
                    y: 44 + (1 - this.hoistProgress) * 76,
                    vx: this.layout.notes.drift * (14 + Math.random() * 14),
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
            const interval = this.musicPlayer?.isChorus?.() ? 0.65 : 1.15;
            if (this.fireworkTimer >= interval) {
                this.fireworkTimer = 0;
                const left = view.left + 36;
                this.spawnFirework(left + Math.random() * (226 + view.wing - left), 38 + Math.random() * 44);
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
            n.y += n.vy * dt + Math.sin(this.timer * 7 + n.x * 0.1) * (this.winnerBac >= 0.8 ? 14 : 4) * dt;
            n.life -= dt;
        });
        this.musicNotes = this.musicNotes.filter(n => n.life > 0);

        this.updateCameraFlashes(dt);

        // User controls
        if (this.actionLock <= 0) {
            if (input.isJustPressed('BUTTON_A')) {
                this.synth.playSelectSFX();
                this.exitAction = 'REMATCH'; // App asks first, so the music keeps playing
            } else if (input.isJustPressed('START')) {
                this.musicPlayer?.stop();
                this.synth.playConfirmSFX();
                this.exitAction = 'LOBBY';
            }
        }
    }

    /** Seconds since the anthem began; negative before. */
    sinceAnthem() {
        return this.anthemStarted || this.phase !== 'OPENING' ? this.timer - 1.15 : -1;
    }

    /** Bronze, silver, gold: a bell, a hop of joy, and for the winner a cheer. */
    awardMedals() {
        const rank = 2 - this.awarded;
        if (rank < 0 || this.sinceAnthem() < AWARD_AT[rank] + FALL) return;
        this.awarded++;
        if (!this.topThree[rank]) return;
        const spot = this.layout.spots[rank];
        const colours = [['#FFDB00', '#FFFFFF'], ['#FFFFFF', '#B6DBFF'], ['#FF9224', '#FFDB6D']][rank];
        for (let i = 0; i < 10; i++) {
            const angle = (i / 10) * Math.PI * 2;
            this.particles.push({
                x: spot.x, y: spot.y - 18, vx: Math.cos(angle) * 34, vy: Math.sin(angle) * 34 - 8,
                gravity: 40, size: 1, life: 0.5, css: colours[i % 2]
            });
        }
        if (!this.synth?.ctx) return;
        const now = this.synth.ctx.currentTime;
        const bells = [[1046.5, 1318.5, 1568], [880, 1108.7], [698.5, 880]][rank];
        bells.forEach((pitch, i) => this.synth.playTone(pitch, now + i * 0.07, 0.4, 0.16, 0, 'marimba'));
        if (rank === 0) this.synth.playCrowdCheerSFX?.(1.0);
    }

    /** The pulse of the anthem, or a steady one while it is silent. */
    pulse() {
        if (!this.musicPlayer?.isPlaying) return this.timer * 2;
        const jig = this.winner?.sponsor?.anthemData?.meter === '6/8';
        return this.musicPlayer.getCurrentBeat() / (jig ? 1.5 : 1);
    }

    /** How far an athlete is off the ground: for joy at the medal, then with the beat. */
    hop(rank) {
        const joy = (this.sinceAnthem() - AWARD_AT[rank] - FALL) / 0.35;
        if (joy > 0 && joy < 1) return Math.round(Math.sin(joy * Math.PI) * 4);
        if (this.phase !== 'CELEBRATE') return 0;
        const beat = this.pulse();
        const up = Math.sin(Math.min(1, (beat % 1) * 2) * Math.PI);
        if (rank === 0) return Math.round(up * 2);
        return Math.floor(beat) % 2 === rank - 1 ? Math.round(up) : 0; // second and third in turn
    }

    updateCameraFlashes(dt) {
        if (this.flash) {
            this.flash.life -= dt;
            if (this.flash.life <= 0) this.flash = null;
        }
        this.nextFlashIn -= dt;
        if (this.nextFlashIn > 0) return;

        this.nextFlashIn = 0.5 + Math.random() * 1.1;
        this.flash = {
            x: view.left + 20 + Math.floor(Math.random() * (view.width - 40)),
            y: this.layout.crowdTop + 2 + Math.floor(Math.random() * 8),
            life: 0.08
        };
        this.synth?.playCameraFlashSFX?.(); // one click per flash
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
        this.synth?.playFireworkSFX?.();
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
            { y: 134, h: 28, c: [2, 1, 1] },
            { y: 162, h: 17, c: [0, 1, 1] } // the meadow
        ];
        skyBands.forEach(b => {
            ctx.fillStyle = this.rgb(b.c);
            ctx.fillRect(view.left, b.y, view.width, b.h);
        });

        // Subtle real-time bass/kick pulse along the festival horizon!
        const freqData = this.synth?.getFrequencyData?.();
        if (freqData && this.musicPlayer?.isPlaying) {
            const bass = (freqData[0] + freqData[1] + freqData[2]) / (3 * 255);
            if (bass > 0.35) {
                const glowH = Math.floor((bass - 0.3) * 26);
                const alpha = Math.min(0.28, (bass - 0.3) * 0.45).toFixed(2);
                ctx.fillStyle = `rgba(255, 219, 80, ${alpha})`;
                ctx.fillRect(view.left, 124 - glowH, view.width, glowH);
            }
        }

        // 2. Twinkling pixel stars & crescent moon
        this.stars.forEach(s => {
            const twinkle = Math.sin(this.timer * 3.5 + s.phase) > 0.3;
            ctx.fillStyle = twinkle ? '#FFFFFF' : this.rgb([5, 5, 6]);
            for (const x of [s.x - STAGE.width, s.x, s.x + STAGE.width]) {
                if (x >= view.left && x < view.right) ctx.fillRect(x, s.y, 1, 1);
            }
        });
        const { x: moonX, y: moonY } = this.layout.moon;
        ctx.fillStyle = this.rgb([7, 7, 5]);
        ctx.fillRect(moonX + 2, moonY + 1, 8, 8);
        ctx.fillRect(moonX, moonY + 3, 12, 4);
        ctx.fillStyle = this.rgb([0, 0, 2]);
        ctx.fillRect(moonX + 6, moonY, 7, 7);

        // 3. Distant stadium/festival tent silhouettes along horizon
        ctx.fillStyle = this.rgb([1, 1, 2]);
        for (let x = Math.floor(view.left / 36) * 36; x < view.right; x += 36) {
            ctx.fillRect(x, 124, 34, 38);
            ctx.fillRect(x + 6, 118, 22, 6);
            ctx.fillRect(x + 12, 113, 10, 5);
        }
        placesFor(54).forEach(({ x, side }) => (side < 0 ? drawFerrisWheel : drawSwings)(ctx, x, 162, this.timer));

        // 4. Fireworks & confetti behind podium athletes
        this.particles.forEach(p => {
            ctx.fillStyle = p.css;
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });

        // 5. Tall Silver Flagpole & Hoisting Waving Sponsor Flag!
        this.renderFlagpoleAndFlag(ctx);

        // 6. Victory Podium (Silver Left, Gold Center, Bronze Right)
        if (this.stage) {
            this.beer.drawGlow(ctx, this.timer, Math.max(0, 1 - (this.pulse() % 1) * 2));
            ctx.drawImage(this.stage, 0, 0);
            this.beer.draw(ctx, this.timer);
        } else {
            this.renderPodiumBlocks(ctx);
        }

        // 7. Top 3 Athletes standing on podium + Gold/Silver/Bronze medals!
        this.renderPodiumAthletes(ctx);
        if (this.stage) this.renderNameTags(ctx);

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
            for (let y = 0; y < 200; y += 10) ctx.fillRect(view.left, y, view.width, cover);
        }
    }

    renderFlagpoleAndFlag(ctx) {
        const { x: px, baseY } = this.layout.pole;
        // Pedestal base
        ctx.fillStyle = '#000000';
        ctx.fillRect(px - 7, baseY, 16, 9);
        ctx.fillStyle = this.rgb([5, 5, 5]);
        ctx.fillRect(px - 6, baseY + 1, 14, 7);

        // Tall silver flagpole
        ctx.fillStyle = '#000000';
        ctx.fillRect(px - 1, 36, 4, baseY - 34);
        ctx.fillStyle = this.rgb([6, 6, 6]);
        ctx.fillRect(px, 37, 2, baseY - 36);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px, 37, 1, baseY - 36);

        // Golden finial orb on top
        ctx.fillStyle = '#000000';
        ctx.fillRect(px - 3, 31, 8, 7);
        ctx.fillStyle = this.rgb([7, 6, 1]);
        ctx.fillRect(px - 2, 32, 6, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px - 1, 33, 2, 2);

        // Halyard rope
        ctx.fillStyle = this.rgb([4, 4, 4]);
        ctx.fillRect(px + 3, 39, 1, baseY - 38);

        // Waving 48x24 Sponsor Parody Flag (hoists from bottom y=126 -> peak y=41!)
        if (this.winner?.sponsor) {
            const drunkenHiccup = (this.phase === 'HOIST' && this.winnerBac >= 1.0)
                ? Math.round(Math.sin(this.timer * 14) * 2)
                : 0;
            const flagY = Math.floor(126 - this.hoistProgress * 85 + drunkenHiccup);
            drawWavingFlag(ctx, this.winner.sponsor, px + 3, flagY, this.timer);
        }
    }

    renderPodiumBlocks(ctx) {
        // The crowd hides everything below y = 156, so all text stays above that
        const blocks = [
            { x: 46,  y: 122, w: 54, h: 39, rank: '2', main: [5, 5, 5], top: [7, 7, 7], entry: this.topThree[1], font: 12, rows: [15, 24, 32] },
            { x: 101, y: 106, w: 58, h: 55, rank: '1', main: [7, 5, 0], top: [7, 7, 3], entry: this.topThree[0], font: 12, rows: [18, 29, 38] },
            { x: 160, y: 132, w: 54, h: 29, rank: '3', main: [5, 3, 1], top: [7, 4, 1], entry: this.topThree[2], font: 9, rows: [11, 17, 23] }
        ];

        blocks.forEach(b => {
            const [rankY, nameY, scoreY] = b.rows;
            const cx = b.x + Math.floor(b.w / 2);

            ctx.fillStyle = '#000000';
            ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
            ctx.fillStyle = this.rgb(b.main);
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = this.rgb(b.top);
            ctx.fillRect(b.x, b.y, b.w, 4);

            // Rank numeral
            ctx.textAlign = 'center';
            ctx.font = `bold ${b.font}px monospace`;
            ctx.fillStyle = '#000000';
            drawText(ctx, b.rank, cx + 1, b.y + rankY + 1);
            ctx.fillStyle = '#FFFFFF';
            drawText(ctx, b.rank, cx, b.y + rankY);

            // Name & score on the block if occupied
            if (b.entry) {
                ctx.font = 'bold 6px monospace';
                ctx.fillStyle = '#000000';
                drawText(ctx, b.entry.player_name, cx, b.y + nameY, b.w - 2);
                drawText(ctx, b.entry.calculated_score.toFixed(1), cx, b.y + scoreY); // white was unreadable on silver
            }
            ctx.textAlign = 'left';
        });
    }

    /** The painted blocks carry only their numbers, so names go on the boards in front. */
    renderNameTags(ctx) {
        ctx.textAlign = 'center';
        ctx.font = 'bold 6px monospace';
        this.topThree.forEach((entry, rank) => {
            // second and third move outwards a little, so ten letters fit on each board
            const x = this.layout.spots[rank].x + [0, -4, 4][rank];
            ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
            ctx.fillRect(x - 21, 150, 43, 17);
            ctx.fillStyle = this.rgb(MEDALS[rank]);
            ctx.fillRect(x - 21, 150, 43, 1);
            drawText(ctx, entry.player_name, x, 157, 41);
            ctx.fillStyle = '#FFFFFF';
            drawText(ctx, entry.calculated_score.toFixed(1), x, 164);
        });
        ctx.textAlign = 'left';
    }

    renderPodiumAthletes(ctx) {
        this.topThree.forEach((entry, rank) => {
            const spot = this.layout.spots[rank];
            const anim = this.animators[rank];
            const swayX = (rank === 0 && this.winnerBac >= 1.0)
                ? Math.round(Math.sin(this.timer * 3.8) * (this.winnerBac >= 2.0 ? 3 : 1.5))
                : 0;
            const x = spot.x + swayX;
            const y = spot.y - this.hop(rank);
            const flip = rank === 2; // third looks inwards

            // The mug goes up on the beat, together with the hop
            if (rank === 0) anim.currentFrame = this.pulse() % 1 < 0.5 ? 1 : 0;
            anim.draw(x, y, flip);

            // The medal hangs on the chest, so it goes wherever this frame puts the chest
            const height = medalHeight(rank, this.sinceAnthem());
            if (height !== null) {
                const { x: bodyX, y: bodyY } = anim.bodyOffset;
                drawMedal(ctx, flip ? x - bodyX - 1 : x + bodyX, y + bodyY - 18 - height, rank, this.timer);
            }

            // Drunken "HIC!" bubble over champion at high BAC, on the side without the mug
            if (rank === 0 && this.winnerBac >= 1.2 && Math.floor(this.timer * 1.4) % 3 === 0) {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x - 41, spot.y - 44, 28, 11);
                ctx.strokeStyle = '#000000';
                ctx.strokeRect(x - 41, spot.y - 44, 28, 11);
                ctx.fillStyle = '#000000';
                ctx.font = 'bold 6px monospace';
                drawText(ctx, 'HIC!', x - 35, spot.y - 36);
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
        // Dark cheering crowd line + random retro camera flashes. In front of the painted
        // stage they stand lower and leave its floor visible.
        const top = this.layout.crowdTop;
        if (!this.stage) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(view.left, top, view.width, 180 - top);
        }
        for (let x = 4 - Math.floor((view.wing + 3) / 14) * 14; x + 10 <= Math.max(view.right, STAGE.width + 4); x += 14) {
            const bounce = Math.floor(Math.abs(Math.sin(this.timer * 7 + x * 0.2)) * (this.phase === 'CELEBRATE' ? 3 : 1));
            ctx.fillStyle = this.rgb([1, 1, 2]);
            if (!this.stage) {
                ctx.fillRect(x, 164 - bounce, 10, 16 + bounce);
                ctx.fillRect(x + 2, 159 - bounce, 6, 5);
                continue;
            }
            // Without the black band behind them, square blocks read as a wall: round them off.
            const y = top + ((x * 3) % 4) - bounce;
            ctx.fillRect(x + 3, y, 4, 1);
            ctx.fillRect(x + 2, y + 1, 6, 4);
            ctx.fillRect(x + 3, y + 5, 4, 1);
            ctx.fillRect(x + 1, y + 6, 8, 1);
            ctx.fillRect(x, y + 7, 10, 180 - y - 7);
        }

        // Camera flash pixels during ceremony
        if (this.flash) {
            const { x, y } = this.flash;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x, y, 3, 1);
            ctx.fillRect(x + 1, y - 1, 1, 3);
        }
    }

    /** Next to the painted stage there is room for a card, not for the wide strip. */
    renderChampionCard(ctx) {
        const accent = this.winner.sponsor?.ui_accent || '#FFDB00';
        const { x, y, w, h } = this.layout.banner;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = accent;
        ctx.strokeRect(x, y, w, h);

        ctx.font = 'bold 6px monospace';
        ctx.fillStyle = '#AAAAAA';
        drawText(ctx, 'CHAMPION', x + 6, y + 9);
        const section = this.musicPlayer?.getCurrentSection?.();
        if (section) {
            ctx.textAlign = 'right';
            ctx.fillStyle = section === 'CHORUS' ? '#FFDB24' : '#AAAAAA';
            drawText(ctx, section, x + w - 6, y + 9);
            ctx.textAlign = 'left';
        }

        drawPortrait(ctx, getLook(this.winner.look), x + 6, y + 13);
        if (this.winner.sponsor) drawMiniFlag(ctx, this.winner.sponsor, x + 18, y + 14);
        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        drawText(ctx, this.winner.player_name, x + 33, y + 21);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '7px monospace';
        drawText(ctx, `${this.winner.calculated_score.toFixed(1)} PTS  BAC ${this.winnerBac.toFixed(1)}‰`, x + 6, y + 31);

        ctx.fillStyle = this.winnerBac >= 1.2 ? this.rgb([7, 4, 0]) : this.rgb([0, 7, 2]);
        ctx.font = '6px monospace';
        drawText(ctx, this.getBacLabel(this.winnerBac), x + 6, y + 40);
    }

    renderChampionBanner(ctx) {
        if (!this.winner) return;
        if (this.stage) {
            this.renderChampionCard(ctx);
            return;
        }
        const accent = this.winner.sponsor?.ui_accent || '#FFDB00';

        ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
        ctx.fillRect(16, 28, 214, 30);
        ctx.strokeStyle = accent;
        ctx.strokeRect(16, 28, 214, 30);

        drawPortrait(ctx, getLook(this.winner.look), 22, 33);
        if (this.winner.sponsor) drawMiniFlag(ctx, this.winner.sponsor, 34, 34);
        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        drawText(ctx,
            `CHAMPION: ${this.winner.player_name}`,
            50,
            40
        );

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '7px monospace';
        drawText(ctx,
            `${this.winner.calculated_score.toFixed(1)} PTS  |  BAC: ${this.winnerBac.toFixed(1)}‰`,
            22,
            52
        );

        ctx.fillStyle = this.winnerBac >= 1.2 ? this.rgb([7, 4, 0]) : this.rgb([0, 7, 2]);
        ctx.textAlign = 'right';
        const sec = this.musicPlayer?.getCurrentSection?.();
        drawText(ctx,
            sec ? `${this.getBacLabel(this.winnerBac)}` : this.getBacLabel(this.winnerBac),
            224,
            52
        );
        if (sec) {
            ctx.fillStyle = sec === 'CHORUS' ? '#FFDB24' : '#AAAAAA';
            ctx.font = 'bold 6px monospace';
            drawText(ctx, sec, 224, 40);
        }
        ctx.textAlign = 'left';
    }

    renderFooter(ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(view.left, 179, view.width, 21);
        ctx.fillStyle = this.rgb([7, 5, 0]);
        ctx.fillRect(view.left, 178, view.width, 1);
        drawFooterButtons(ctx, PODIUM_BUTTONS, {
            mobile: Boolean(this.input?.isMobileMode()),
            blink: Math.floor(this.timer * 3) % 2 === 0
        });
    }
}
