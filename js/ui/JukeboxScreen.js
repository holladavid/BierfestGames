import { drawWavingFlag } from '../shared/Flags.js';
import { drawText } from '../render/PixelFont.js';
import { view } from '../render/view.js';
import { drawSpeakers } from './wings.js';

/**
 * Atari ST Sound Monitor / Jukebox Screen (v0.3 Tier 3)
 * - Live CRT oscilloscope waveform + 16-band FFT spectrum analyzer
 * - Browse all 8 sponsor anthems + the title waltz, the lobby's bossa, Drunken Sailor and Ein Prosit
 * - Live Lall-Mode BAC cycling (0.0 -> 3.0) + 6 interactive SFX pads
 * - Full keyboard, mouse, touch & gamepad support
 */
// The tracks that belong to no sponsor: [id in the music assets, name, style]
const BONUS_TRACKS = [
    ['einzug', 'GLADIATORS', 'CIRCUS MARCH'],
    ['title_waltz', 'TITLE WALTZ', 'SCHUNKEL 3/4'],
    ['bossa_noagerl', 'BOSSA NOAGERL', 'LOBBY LOUNGE'],
    ['intro_theme', 'DRUNKEN SAILOR', 'SEA SHANTY'],
    ['ein_prosit', 'EIN PROSIT', 'WORLD RECORD'],
    ['bier_her', 'BIER HER!', 'MASS LIFT']
];

const SFX_PADS = [
    { label: 'POP',   key: '1', fn: (s) => s.playCorkPopFizzSFX() },
    { label: 'CHEER', key: '2', fn: (s) => s.playCrowdCheerSFX(0.9) },
    { label: 'BOOM',  key: '3', fn: (s) => s.playFireworkSFX() },
    { label: 'FLIP',  key: '4', fn: (s) => s.playCardFlipSFX() },
    { label: 'TROMB', key: '5', fn: (s) => s.playSadTromboneSFX() },
    { label: 'CLICK', key: '6', fn: (s) => s.playConfirmSFX() }
];

export default class JukeboxScreen {
    constructor(renderer, synth, musicPlayer, sponsors = [], musicAssets = {}, input = null) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.input = input;
        this.sponsors = sponsors;
        this.musicAssets = musicAssets;

        this.tracks = [];
        this.trackIndex = 0;
        this.bac = 0.0;
        this.isActive = false;
        this.wantsExit = false;
        this.timer = 0;
        this.actionLock = 0;
        this.activePadIndex = -1;
        this.activePadTimer = 0;

        this.handleKeyDown = this.handleKeyDown.bind(this);
        window.addEventListener('keydown', this.handleKeyDown);
    }

    buildPlaylist() {
        const list = [];

        // 8 Parody Sponsor Anthems
        (this.sponsors || []).forEach(sponsor => {
            const title = sponsor.anthemData?.title || `${sponsor.name} Anthem`;
            list.push({
                kind: 'sponsor',
                id: sponsor.id,
                name: sponsor.name.toUpperCase(),
                title,
                style: sponsor.drink_type.toUpperCase(),
                sponsor,
                bpm: sponsor.anthemData?.tempo_bpm || sponsor.chiptune_anthem?.tempo_bpm || 120,
                totalBeats: sponsor.anthemData?.total_beats || 32
            });
        });

        for (const [id, name, style] of BONUS_TRACKS) {
            const data = this.musicAssets?.[id];
            if (!data) continue;
            list.push({
                kind: 'asset',
                id,
                name,
                title: data.title,
                style,
                data,
                bpm: data.tempo_bpm,
                totalBeats: data.total_beats
            });
        }

        this.tracks = list;
    }

    enter() {
        this.buildPlaylist();
        this.isActive = true;
        this.wantsExit = false;
        this.actionLock = 0.2;
        this.trackIndex = 0;
        this.bac = 0.0;
        this.playCurrentTrack();
    }

    exit() {
        this.isActive = false;
        this.musicPlayer?.stop();
    }

    playCurrentTrack() {
        const entry = this.tracks[this.trackIndex];
        if (!entry) return;

        if (entry.kind === 'sponsor') {
            this.musicPlayer.playSponsorAnthem(entry.sponsor, this.bac, {
                loop: true,
                startAtChorus: false
            });
        } else {
            this.musicPlayer.playTrack(entry.data, this.bac, { loop: true, startAtBeat: 0 });
        }
    }

    cycleTrack(delta) {
        if (this.tracks.length === 0) return;
        this.trackIndex = (this.trackIndex + delta + this.tracks.length) % this.tracks.length;
        this.synth.playSelectSFX();
        this.playCurrentTrack();
    }

    cycleBac() {
        this.bac = this.bac >= 2.8 ? 0.0 : Math.round((this.bac + 0.8) * 10) / 10;
        this.synth.playSelectSFX();
        this.playCurrentTrack();
    }

    triggerPad(idx) {
        const pad = SFX_PADS[idx];
        if (!pad) return;
        this.activePadIndex = idx;
        this.activePadTimer = 0.22;
        pad.fn(this.synth);
    }

    handleKeyDown(e) {
        if (!this.isActive) return;

        if (e.key === 'Escape' || e.key === 'Backspace') {
            e.preventDefault();
            this.synth.playSelectSFX();
            this.exit();
            this.wantsExit = true;
            return;
        }
        const padIdx = SFX_PADS.findIndex(p => p.key === e.key);
        if (padIdx >= 0) {
            e.preventDefault();
            this.triggerPad(padIdx);
        }
    }

    handleCanvasTap(vx, vy) {
        if (!this.isActive || this.actionLock > 0) return true;

        // Now-playing card arrows & play/pause toggle
        if (vy >= 86 && vy <= 130) {
            if (vx < 36) {
                this.cycleTrack(-1);
                return true;
            }
            if (vx > 282) {
                this.cycleTrack(1);
                return true;
            }
            // Tap center card toggles pause / replay
            if (this.musicPlayer.isPlaying) {
                this.musicPlayer.stop();
            } else {
                this.playCurrentTrack();
            }
            this.synth.playSelectSFX();
            return true;
        }

        // 6 SFX pads (y = 135..156)
        if (vy >= 134 && vy <= 157 && vx >= 11 && vx <= 309) {
            const idx = Math.floor((vx - 11) / 50);
            if (idx >= 0 && idx < SFX_PADS.length) {
                this.triggerPad(idx);
                return true;
            }
        }

        // Bottom control pills (y = 159..176)
        if (vy >= 158 && vy <= 178) {
            if (vx >= 11 && vx <= 79) { this.cycleTrack(-1); return true; }
            if (vx >= 83 && vx <= 163) { this.cycleBac(); return true; }
            if (vx >= 167 && vx <= 235) { this.cycleTrack(1); return true; }
            if (vx >= 239 && vx <= 309) {
                this.synth.playConfirmSFX();
                this.exit();
                this.wantsExit = true;
                return true;
            }
        }

        return true;
    }

    update(dt, input) {
        this.timer += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);
        if (this.activePadTimer > 0) {
            this.activePadTimer = Math.max(0, this.activePadTimer - dt);
            if (this.activePadTimer <= 0) this.activePadIndex = -1;
        }

        if (!this.isActive || this.actionLock > 0) return;

        if (input.isJustPressed('BUTTON_A')) {
            this.cycleTrack(-1);
        } else if (input.isJustPressed('BUTTON_B')) {
            this.cycleTrack(1);
        } else if (input.isJustPressed('START')) {
            this.cycleBac();
        }
    }

    rgb(triplet) {
        return this.renderer.atari9BitToRgb(triplet);
    }

    render() {
        const ctx = this.renderer.ctx;
        const entry = this.tracks[this.trackIndex];
        const accent = entry?.sponsor?.ui_accent || this.rgb([7, 6, 1]);
        const isChorus = this.musicPlayer?.isChorus?.();
        const section = this.musicPlayer?.getCurrentSection?.() || (this.musicPlayer?.isPlaying ? 'PLAY' : 'PAUSED');

        this.renderer.clear('#04060A');
        this.renderer.renderStatusHeader(
            'YM2149 JUKEBOX',
            `TRACK ${this.trackIndex + 1}/${Math.max(1, this.tracks.length)}`
        );

        drawSpeakers(ctx, this.levels(), accent);

        // 1. Live CRT Oscilloscope & 16-Band FFT Spectrum Box
        this.renderScopeBox(ctx, accent, isChorus, section);

        // 2. Now Playing Card (waving flag + metadata + beat counter)
        this.renderNowPlayingCard(ctx, entry, accent, section, isChorus);

        // 3. 6 Interactive SFX Soundboard Pads
        this.renderSfxPads(ctx);

        // 4. Compact Action Pills ([< PREV] [BAC] [NEXT >] [EXIT])
        this.renderActionPills(ctx);

        // 5. Footer hint
        ctx.fillStyle = '#000000';
        ctx.fillRect(view.left, 179, view.width, 21);
        ctx.fillStyle = this.rgb([0, 6, 1]);
        ctx.fillRect(view.left, 179, view.width, 1);
        ctx.textAlign = 'center';
        ctx.font = 'bold 6px monospace';
        ctx.fillStyle = '#00FF00';
        const mobile = Boolean(this.input?.isMobileMode?.());
        drawText(ctx,
            mobile
                ? 'TAP PADS, BAC OR EXIT  |  < / >: TRACKS'
                : '< / >: TRACK  |  SPACE: +0.8 BAC  |  1-6: SFX  |  ESC: EXIT',
            160,
            192
        );
        ctx.textAlign = 'left';
    }

    /** How hard treble, middle and bass push the speakers beside the stage. */
    levels() {
        const data = this.musicPlayer?.isPlaying ? this.synth?.getFrequencyData?.() : null;
        if (!data) return [0, 0, 0];
        const loudest = (from, to) => Math.max(...data.slice(from, to)) / 255;
        return [loudest(16, 32), loudest(4, 14), loudest(0, 3)].map((level) => Math.max(0, level * 1.6 - 0.6));
    }

    renderScopeBox(ctx, accent, isChorus, section) {
        const bx = 10;
        const by = 26;
        const bw = 300;
        const bh = 56;

        ctx.fillStyle = '#020C04';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = isChorus ? this.rgb([7, 6, 1]) : this.rgb([0, 5, 1]);
        ctx.strokeRect(bx, by, bw, bh);

        // Subtle oscilloscope grid
        ctx.fillStyle = '#0A240E';
        for (let gy = by + 14; gy < by + bh; gy += 14) {
            ctx.fillRect(bx + 1, gy, bw - 2, 1);
        }
        for (let gx = bx + 30; gx < bx + bw; gx += 30) {
            ctx.fillRect(gx, by + 1, 1, bh - 2);
        }

        // 16 live FFT spectrum bars in background
        const freqData = this.synth?.getFrequencyData?.();
        if (freqData) {
            const barW = 16;
            const gap = 2;
            const startX = bx + 7;
            for (let i = 0; i < 16; i++) {
                const idx = Math.min(freqData.length - 1, i * 2);
                const val = freqData[idx] / 255;
                const h = Math.max(1, Math.floor(val * (bh - 10)));
                ctx.fillStyle = isChorus
                    ? (i < 4 ? 'rgba(255, 146, 0, 0.42)' : 'rgba(255, 219, 36, 0.36)')
                    : 'rgba(0, 146, 36, 0.34)';
                ctx.fillRect(startX + i * (barW + gap), by + bh - 2 - h, barW, h);
            }
        }

        // Live phosphor-green CRT waveform!
        const wave = this.synth?.getWaveformData?.();
        const midY = by + Math.floor(bh / 2);
        ctx.fillStyle = '#00FF49';
        if (wave && this.musicPlayer?.isPlaying) {
            for (let x = 0; x < bw - 4; x += 2) {
                const si = Math.floor((x / (bw - 4)) * wave.length);
                const sample = (wave[si] - 128) / 128; // -1..+1
                const py = Math.max(by + 3, Math.min(by + bh - 4, Math.round(midY + sample * (bh * 0.44))));
                ctx.fillRect(bx + 2 + x, py, 2, 2);
            }
        } else {
            ctx.fillStyle = this.synth?.getMuted?.() ? '#FF4949' : '#008822';
            ctx.fillRect(bx + 2, midY, bw - 4, 1);
        }

        // Tiny monitor tags
        ctx.font = 'bold 6px monospace';
        ctx.fillStyle = '#00FF49';
        drawText(ctx, this.synth?.getMuted?.() ? 'MUTED' : 'SCOPE: YM2149', bx + 5, by + 8);
        ctx.textAlign = 'right';
        ctx.fillStyle = isChorus ? '#FFDB24' : '#AAAAAA';
        drawText(ctx, section, bx + bw - 5, by + 8);
        ctx.textAlign = 'left';
    }

    renderNowPlayingCard(ctx, entry, accent, section, isChorus) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.fillRect(10, 86, 300, 44);
        ctx.strokeStyle = accent;
        ctx.strokeRect(10, 86, 300, 44);

        if (!entry) return;

        // Pulsing < / > arrows
        const shift = Math.floor(Math.sin(this.timer * 6) * 1.2);
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, '<', 14 - shift, 112);
        drawText(ctx, '>', 298 + shift, 112);

        // Waving sponsor flag OR golden pixel beer mug for bonus tracks
        if (entry.kind === 'sponsor') {
            drawWavingFlag(ctx, entry.sponsor, 28, 96, this.timer);
        } else {
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.fillRect(42, 99, 18, 17);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(40, 95, 22, 5);
            ctx.fillStyle = this.rgb([5, 5, 5]);
            ctx.fillRect(60, 102, 4, 9);
            ctx.fillRect(42, 115, 18, 2);
        }

        // Metadata
        ctx.fillStyle = accent;
        ctx.font = 'bold 9px monospace';
        drawText(ctx, entry.name, 84, 98);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '7px monospace';
        drawText(ctx, entry.title.slice(0, 26), 84, 108);

        ctx.fillStyle = '#AAAAAA';
        ctx.font = '6px monospace';
        const beat = this.musicPlayer?.isPlaying ? this.musicPlayer.getCurrentBeat().toFixed(1) : '0.0';
        drawText(ctx, `${entry.style}  |  ${entry.bpm} BPM`, 84, 117);

        ctx.fillStyle = isChorus ? '#FFDB24' : '#00FF00';
        drawText(ctx, `BEAT ${beat}/${entry.totalBeats}  [${section}]`, 84, 125);
    }

    renderSfxPads(ctx) {
        SFX_PADS.forEach((pad, idx) => {
            const x = 11 + idx * 50;
            const y = 135;
            const w = 48;
            const h = 21;
            const hot = this.activePadIndex === idx;

            ctx.fillStyle = hot ? '#FFDB24' : '#151A24';
            ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = hot ? '#FFFFFF' : '#496D92';
            ctx.strokeRect(x, y, w, h);

            ctx.textAlign = 'center';
            ctx.fillStyle = hot ? '#000000' : '#FFFFFF';
            ctx.font = 'bold 7px monospace';
            const mobile = Boolean(this.input?.isMobileMode?.());
            drawText(ctx, pad.label, x + Math.floor(w / 2), y + (mobile ? 13 : 10));
            if (!mobile) {
                ctx.fillStyle = hot ? '#000000' : '#888888';
                ctx.font = '6px monospace';
                drawText(ctx, `[${pad.key}]`, x + Math.floor(w / 2), y + 18);
            }
            ctx.textAlign = 'left';
        });
    }

    renderActionPills(ctx) {
        const pills = [
            { x: 11,  w: 68, label: '< PREV', bg: '#1A1A1A', fg: '#FFFFFF', border: '#666666' },
            {
                x: 83,
                w: 80,
                label: `BAC: ${this.bac.toFixed(1)}`,
                bg: this.bac >= 1.2 ? '#492400' : '#102410',
                fg: this.bac >= 1.2 ? '#FFDB24' : '#00FF49',
                border: this.bac >= 1.2 ? '#FF9200' : '#00B624'
            },
            { x: 167, w: 68, label: 'NEXT >', bg: '#1A1A1A', fg: '#FFFFFF', border: '#666666' },
            { x: 239, w: 70, label: 'EXIT',   bg: '#3A0000', fg: '#FF9292', border: '#FF4949' }
        ];

        pills.forEach(p => {
            ctx.fillStyle = p.bg;
            ctx.fillRect(p.x, 159, p.w, 17);
            ctx.strokeStyle = p.border;
            ctx.strokeRect(p.x, 159, p.w, 17);
            ctx.textAlign = 'center';
            ctx.fillStyle = p.fg;
            ctx.font = 'bold 7px monospace';
            drawText(ctx, p.label, p.x + Math.floor(p.w / 2), 170);
            ctx.textAlign = 'left';
        });
    }
}
