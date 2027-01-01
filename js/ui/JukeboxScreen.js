import { drawWavingFlag } from '../shared/Flags.js';
import { drawText } from '../render/PixelFont.js';
import { rgb } from '../render/palette.js';
import { box, drawShelf, drawShelfHint, drawSign, drawWall } from '../render/woodwork.js';
import { board } from '../shared/Hud.js';
import { drawMug } from '../shared/Mug.js';
import { drawNote, writeNote } from '../shared/inn/paper.js';
import { drawTheHen } from '../shared/tent/tableLife.js';
import { note } from '../shared/trickArt.js';
import { drawSpeakers } from './wings.js';

/**
 * Atari ST Sound Monitor / Jukebox Screen (v0.3 Tier 3)
 * - Live CRT oscilloscope waveform + 16-band FFT spectrum analyzer
 * - Browse all 8 sponsor anthems + the title waltz, the song of the lobby, Drunken Sailor and Ein Prosit
 * - Live Lall-Mode BAC cycling (0.0 -> 3.0) + 6 interactive SFX pads
 * - Full keyboard, mouse, touch & gamepad support
 */
// The tracks that belong to no sponsor: [id in the music assets, name, style]
const BONUS_TRACKS = [
    ['einzug', 'GLADIATORS', 'CIRCUS MARCH'],
    ['title_waltz', 'TITLE WALTZ', 'SCHUNKEL 3/4'],
    ['funiculi', 'FUNICULÌ FUNICULÀ', 'WHO ARE YOU?'],
    ['bossa_noagerl', 'BOSSA NOAGERL', 'AFTER HOURS'],
    ['intro_theme', 'DRUNKEN SAILOR', 'SEA SHANTY'],
    ['ein_prosit', 'EIN PROSIT', 'WORLD RECORD'],
    ['bier_her', 'BIER HER!', 'MASS LIFT'],
    ['holzhackerbuam', 'HOLZHACKERBUAM', 'FINGER PULL'],
    ['augustin', 'O DU LIEBER AUGUSTIN', 'BOTTLE CAPS'],
    ['landmann', 'FRÖHLICHER LANDMANN', 'CAN STAB'],
    ['cancan', 'CAN-CAN', 'THE FAIR RUN'],
    ['wellen', 'ÜBER DEN WELLEN', 'THE CHAIROPLANE'],
    ['wellen_retour', 'NELLEW NED REBÜ', 'REVERSE GEAR'],
    ['morgenstimmung', 'MORGENSTIMMUNG', 'THE MORNING AFTER'],
    ['radetzky', 'RADETZKYMARSCH', 'THE PRIZE-GIVING'],
    ['hoch', 'HOCH SOLL ER LEBEN', 'THREE CHEERS'],
    ['gute_nacht', 'GUT\' NACHT', 'THE LAST DANCE']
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

        drawWall(ctx);
        this.renderer.renderStatusHeader(
            'THE MUSIC BOX',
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
        drawShelf(ctx);
        drawShelfHint(ctx, this.input?.isMobileMode?.()
            ? 'TAP PADS, BAC OR EXIT  |  < / >: TRACKS'
            : '< / >: TRACK  |  SPACE: +0.8 BAC  |  1-6: SFX  |  ESC: EXIT', 160);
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

        board(ctx, bx + 3, by + 3, bw - 6, bh - 6, '#020C04');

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
                ctx.fillStyle = this.rgb(isChorus ? (i < 4 ? [3, 1, 0] : [3, 2, 0]) : [0, 2, 1]);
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
        drawText(ctx, this.synth?.getMuted?.() ? 'MUTED' : 'SYSTEM YM2149. DO NOT KICK.', bx + 5, by + 8);
        ctx.textAlign = 'right';
        ctx.fillStyle = isChorus ? '#FFDB24' : '#AAAAAA';
        drawText(ctx, section, bx + bw - 5, by + 8);
        ctx.textAlign = 'left';
    }

    renderNowPlayingCard(ctx, entry, accent, section, isChorus) {
        board(ctx, 13, 89, 294, 38);

        if (!entry) return;

        // Pulsing < / > arrows
        const shift = Math.floor(Math.sin(this.timer * 6) * 1.2);
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, '<', 16 - shift, 112);
        drawText(ctx, '>', 297 + shift, 112);

        // Waving sponsor flag OR golden pixel beer mug for bonus tracks
        if (entry.kind === 'sponsor') {
            drawWavingFlag(ctx, entry.sponsor, 28, 96, this.timer);
        } else {
            drawMug(ctx, 44, 100 - (this.musicPlayer?.isPlaying && this.musicPlayer.getCurrentBeat() % 1 < 0.4 ? 1 : 0), true);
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
        this.renderListener(ctx);
    }

    /** She has been sitting on it since the festival began. Nobody knows what she has paid with. */
    renderListener(ctx) {
        const playing = Boolean(this.musicPlayer?.isPlaying);
        const beat = playing ? this.musicPlayer.getCurrentBeat() : 0;
        const nod = playing && beat % 1 < 0.35 ? 1 : 0;
        const [x, floor] = [251, 123];
        // a slot for coins, and what has to be said about it
        drawNote(ctx, 207, 97, 29, 25);
        writeNote(ctx, ['1 MARK', 'OR ONE', 'KICK'], 222, 107, { font: '6px monospace', step: 6 });
        box(ctx, '#000000', 270, 96, 19, 27); box(ctx, [5, 5, 6], 271, 97, 17, 25); box(ctx, [7, 7, 7], 271, 97, 17, 1); box(ctx, [3, 3, 4], 271, 121, 17, 1);
        box(ctx, '#000000', 278, 101, 3, 10);
        const coin = (this.timer * 0.35) % 1; // in it goes, now and then
        if (coin < 0.16) box(ctx, [7, 6, 1], 278 - Math.round((1 - coin / 0.16) * 9), 104, 3, 5);
        box(ctx, [6, 1, 0], 274, 114, 11, 5); box(ctx, this.musicPlayer?.isPlaying && nod ? '#FFFFFF' : [7, 4, 2], 275, 115, 9, 3);
        drawTheHen(ctx, x, floor + 1, { kind: playing && Math.floor(beat / 8) % 4 === 3 ? 'flutters' : 'stands', step: nod, up: nod });
        const [hx, hy] = [x - 6, floor - 11 - nod]; // with headphones, so as not to disturb anybody
        for (const [colour, dx, dy, w, high] of [['#FFFFFF', 7, -2, 4, 1], ['#FFFFFF', 6, -1, 1, 3], ['#000000', 5, 2, 4, 4], [[1, 5, 7], 6, 2, 2, 3]]) box(ctx, colour, hx + dx, hy + dy, w, high);
        if (!playing) return;
        for (let i = 0; i < 2; i++) { const t = (beat * 0.25 + i / 2) % 1; note(ctx, Math.round(x - 8 - t * 6 + Math.sin(t * 7) * 2), Math.round(floor - 16 - t * 16), rgb(i ? [7, 6, 1] : [7, 7, 7])); }
    }

    renderSfxPads(ctx) {
        const keys = !this.input?.isMobileMode?.();
        SFX_PADS.forEach((pad, idx) => {
            const place = { x: 11 + idx * 50, y: 135, w: 48, h: 21 };
            const hot = this.activePadIndex === idx;
            drawSign(ctx, place, pad.label, { hot, font: 'bold 7px monospace', base: keys ? 10 : 14 });
            if (!keys) return;
            ctx.textAlign = 'center';
            ctx.fillStyle = hot ? '#000000' : this.rgb([5, 4, 2]);
            ctx.font = '6px monospace';
            drawText(ctx, `[${pad.key}]`, place.x + 24, place.y + 18);
            ctx.textAlign = 'left';
        });
    }

    renderActionPills(ctx) {
        const drunk = this.bac >= 1.2;
        [
            [{ x: 11, w: 68 }, '< PREV', {}],
            [{ x: 83, w: 80 }, `BAC: ${this.bac.toFixed(1)}`, { kind: drunk ? 'plain' : 'go', hot: drunk }],
            [{ x: 167, w: 68 }, 'NEXT >', {}],
            [{ x: 239, w: 70 }, 'EXIT', { kind: 'bad' }]
        ].forEach(([place, label, look]) => drawSign(ctx, { ...place, y: 159, h: 16 }, label, look));
    }
}
