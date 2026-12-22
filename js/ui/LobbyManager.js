/**
 * Pass-and-Play Lobby Registration Manager (1 to 8 Players)
 * Modes:
 *  - 'NAME': Physical keyboard typing OR virtual Atari character grid (cursor starts on OK!)
 *  - 'SPONSOR': Cycle 7 parody sponsors with live 9-bit palette swap, waving 48x24 flag & anthem
 *  - 'NEXT': Choose [+ ADD PLAYER] or [START TOURNAMENT]
 */
const CHAR_GRID = [
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'],
    ['N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'],
    ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '<', 'OK']
];

export default class LobbyManager {
    constructor(renderer, synth, musicPlayer, sponsorsData, input) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.sponsors = Array.isArray(sponsorsData) ? sponsorsData : [];
        this.input = input;

        this.players = [];
        this.maxPlayers = 8;
        this.maxNameLen = 10;

        this.isActive = false;
        this.isReadyToStart = false;
        this.mode = 'NAME'; // 'NAME' | 'SPONSOR' | 'NEXT'
        this.timer = 0;
        this.actionLock = 0;

        this.inputName = 'PLAYER 1';
        this.isDefaultName = true;
        this.cursorRow = 2; // Starts right on 'OK' so 1 tap works for quick start!
        this.cursorCol = 12;

        this.selectedSponsorIndex = 0;
        this.nextChoice = 0; // 0 = ADD PLAYER, 1 = START TOURNAMENT
        this.lastAddedSummary = '';

        this.handleKeyDown = this.handleKeyDown.bind(this);
        window.addEventListener('keydown', this.handleKeyDown);
    }

    enter() {
        this.isActive = true;
        this.isReadyToStart = false;
        this.actionLock = 0.2;

        if (this.players.length >= this.maxPlayers) {
            this.mode = 'NEXT';
            this.nextChoice = 1;
            this.input?.setTextEntryMode(false);
        } else {
            this.startNameEntry();
        }
    }

    exit() {
        this.isActive = false;
        this.input?.setTextEntryMode(false);
        this.musicPlayer?.stop();
    }

    startNameEntry() {
        this.mode = 'NAME';
        this.inputName = `PLAYER ${this.players.length + 1}`;
        this.isDefaultName = true;
        this.cursorRow = 2;
        this.cursorCol = 12; // OK
        this.actionLock = 0.16;
        this.musicPlayer?.stop();
        this.input?.setTextEntryMode(true);
    }

    startSponsorSelect() {
        if (!this.inputName.trim()) {
            this.inputName = `PLAYER ${this.players.length + 1}`;
        }
        this.mode = 'SPONSOR';
        this.actionLock = 0.18;
        this.input?.setTextEntryMode(false);
        this.playSponsorAudioPreview();
    }

    confirmPlayer() {
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        if (!sponsor) return;

        this.synth.playConfirmSFX();
        this.players.push({
            id: `p${this.players.length + 1}`,
            name: this.inputName.trim() || `PLAYER ${this.players.length + 1}`,
            sponsor,
            promille: 0.0
        });

        this.lastAddedSummary = `${this.players[this.players.length - 1].name} -> ${sponsor.name.toUpperCase()}`;
        this.selectedSponsorIndex = (this.selectedSponsorIndex + 1) % this.sponsors.length;
        this.mode = 'NEXT';
        this.actionLock = 0.22;
        this.nextChoice = this.players.length >= this.maxPlayers ? 1 : 0;
        this.musicPlayer?.stop();
    }

    handleKeyDown(e) {
        if (!this.isActive) return;

        if (this.mode === 'NAME') {
            if (e.key === 'Backspace') {
                e.preventDefault();
                this.isDefaultName = false;
                this.inputName = this.inputName.slice(0, -1);
                this.synth.playSelectSFX();
                return;
            }
            if (e.key === 'Enter') {
                e.preventDefault();
                this.synth.playConfirmSFX();
                this.startSponsorSelect();
                return;
            }
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.moveGridCursor(-1);
                return;
            }
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.moveGridCursor(1);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                this.cursorRow = (this.cursorRow + 2) % 3;
                this.synth.playSelectSFX();
                return;
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.cursorRow = (this.cursorRow + 1) % 3;
                this.synth.playSelectSFX();
                return;
            }
            if (e.key === ' ') {
                e.preventDefault();
                this.activateGridKey();
                return;
            }
            if (e.key.length === 1 && /^[a-zA-Z0-9\-]$/.test(e.key)) {
                this.appendChar(e.key.toUpperCase());
            }
            return;
        }

        // Allow undoing the last added player in NEXT mode with Backspace
        if (this.mode === 'NEXT' && e.key === 'Backspace' && this.players.length > 0) {
            e.preventDefault();
            this.players.pop();
            this.synth.playErrorSFX();
            if (this.players.length === 0) {
                this.startNameEntry();
            } else {
                this.lastAddedSummary = 'LAST PLAYER REMOVED';
                this.nextChoice = 0;
            }
        }
    }

    appendChar(ch) {
        if (this.isDefaultName) {
            this.inputName = '';
            this.isDefaultName = false;
        }
        if (this.inputName.length < this.maxNameLen) {
            this.inputName += ch;
            this.synth.playSelectSFX();
        }
    }

    moveGridCursor(delta) {
        let flat = this.cursorRow * 13 + this.cursorCol;
        flat = (flat + delta + 39) % 39;
        this.cursorRow = Math.floor(flat / 13);
        this.cursorCol = flat % 13;
        this.synth.playSelectSFX();
    }

    activateGridKey() {
        const key = CHAR_GRID[this.cursorRow][this.cursorCol];
        if (key === 'OK') {
            this.synth.playConfirmSFX();
            this.startSponsorSelect();
        } else if (key === '<') {
            this.isDefaultName = false;
            this.inputName = this.inputName.slice(0, -1);
            this.synth.playSelectSFX();
        } else {
            this.appendChar(key);
        }
    }

    update(dt, input) {
        this.timer += dt;
        if (this.actionLock > 0) {
            this.actionLock = Math.max(0, this.actionLock - dt);
            return;
        }
        if (!this.isActive || this.sponsors.length === 0) return;

        if (this.mode === 'NAME') {
            // Touch / Gamepad support on virtual keyboard
            if (input.isJustPressed('BUTTON_A')) this.moveGridCursor(-1);
            if (input.isJustPressed('BUTTON_B')) this.moveGridCursor(1);
            if (input.isJustPressed('START')) this.activateGridKey();
            return;
        }

        if (this.mode === 'SPONSOR') {
            if (input.isJustPressed('BUTTON_A')) {
                this.selectedSponsorIndex = (this.selectedSponsorIndex - 1 + this.sponsors.length) % this.sponsors.length;
                this.synth.playSelectSFX();
                this.playSponsorAudioPreview();
            } else if (input.isJustPressed('BUTTON_B')) {
                this.selectedSponsorIndex = (this.selectedSponsorIndex + 1) % this.sponsors.length;
                this.synth.playSelectSFX();
                this.playSponsorAudioPreview();
            } else if (input.isJustPressed('START')) {
                this.confirmPlayer();
            }
            return;
        }

        if (this.mode === 'NEXT') {
            const canAddMore = this.players.length < this.maxPlayers;
            if (canAddMore && (input.isJustPressed('BUTTON_A') || input.isJustPressed('BUTTON_B'))) {
                this.nextChoice = this.nextChoice === 0 ? 1 : 0;
                this.synth.playSelectSFX();
            } else if (input.isJustPressed('START')) {
                if (canAddMore && this.nextChoice === 0) {
                    this.synth.playSelectSFX();
                    this.startNameEntry();
                } else {
                    this.synth.playConfirmSFX();
                    this.exit();
                    this.isReadyToStart = true;
                }
            }
        }
    }

    playSponsorAudioPreview() {
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        if (sponsor && this.musicPlayer) {
            this.musicPlayer.playSponsorAnthem(sponsor, 0.0);
        }
    }

    /**
     * Converts Atari ST 9-bit shorthand hex (e.g. "#730" -> [7,3,0]) to valid CSS rgb().
     */
    atariHexToRgb(hex, fallback = '#FFFFFF') {
        if (!hex || typeof hex !== 'string') return fallback;
        const clean = hex.replace('#', '').trim();
        if (clean.length === 3) {
            const r = Math.min(7, parseInt(clean[0], 16) || 0);
            const g = Math.min(7, parseInt(clean[1], 16) || 0);
            const b = Math.min(7, parseInt(clean[2], 16) || 0);
            return this.renderer.atari9BitToRgb([r, g, b]);
        }
        return hex;
    }

    render() {
        const ctx = this.renderer.ctx;
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        const accent = sponsor?.ui_accent || '#FFDB00';

        // 1. Live sponsor-themed background + Copperbars
        this.renderer.clear(sponsor?.theme_color || '#050508');
        this.renderer.updateAndRenderCopperbars();

        // 2. Top Med-Res Status Header
        this.renderer.renderStatusHeader('TOURNAMENT LOBBY', `PLAYERS: ${this.players.length}/${this.maxPlayers}`);

        // 3. Top Roster Card (2 columns x 4 rows = ALL 8 players with mini flags!)
        this.renderRosterCard(ctx, accent);

        // 4. Lower Interactive Card (NAME / SPONSOR / NEXT)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.fillRect(8, 88, 304, 84);
        ctx.strokeStyle = accent;
        ctx.strokeRect(8, 88, 304, 84);

        if (this.mode === 'NAME') {
            this.renderNameCard(ctx, accent);
        } else if (this.mode === 'SPONSOR') {
            this.renderSponsorCard(ctx, sponsor, accent);
        } else {
            this.renderNextCard(ctx, accent);
        }

        // 5. Context-sensitive Footer
        this.renderFooter(ctx);
    }

    renderRosterCard(ctx, accent) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
        ctx.fillRect(8, 28, 304, 54);
        ctx.strokeStyle = '#666666';
        ctx.strokeRect(8, 28, 304, 54);

        ctx.fillStyle = accent;
        ctx.font = 'bold 7px monospace';
        ctx.fillText(`REGISTERED CHALLENGERS (${this.players.length}/${this.maxPlayers}):`, 14, 37);

        for (let slot = 0; slot < this.maxPlayers; slot++) {
            const col = slot < 4 ? 0 : 1;
            const row = slot % 4;
            const px = col === 0 ? 14 : 164;
            const py = 47 + row * 10;
            const p = this.players[slot];

            if (p) {
                this.renderMiniFlag(ctx, p.sponsor, px, py - 6);
                ctx.fillStyle = p.sponsor.ui_accent || '#FFFFFF';
                ctx.font = 'bold 7px monospace';
                ctx.fillText(`${slot + 1}.${p.name}`, px + 14, py);
            } else {
                ctx.fillStyle = '#444444';
                ctx.font = '7px monospace';
                ctx.fillText(`${slot + 1}. ----------`, px + 14, py);
            }
        }
    }

    renderNameCard(ctx, accent) {
        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        ctx.fillText(`PLAYER ${this.players.length + 1} - ENTER NAME:`, 16, 100);

        // Name entry display box with blinking cursor
        ctx.fillStyle = '#111111';
        ctx.fillRect(16, 104, 140, 14);
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(16, 104, 140, 14);

        const blink = Math.floor(this.timer * 3) % 2 === 0 ? '_' : ' ';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(`${this.inputName}${this.inputName.length < this.maxNameLen ? blink : ''}`, 22, 114);

        ctx.fillStyle = '#AAAAAA';
        ctx.font = '7px monospace';
        ctx.fillText('TYPE OR USE GRID + ENTER', 164, 114);

        // Compact 13x3 Atari virtual character picker
        const startX = 19;
        const startY = 123;
        const cellW = 22;
        const cellH = 14;

        for (let r = 0; r < CHAR_GRID.length; r++) {
            for (let c = 0; c < CHAR_GRID[r].length; c++) {
                const label = CHAR_GRID[r][c];
                const isSel = (r === this.cursorRow && c === this.cursorCol);
                const x = startX + c * cellW;
                const y = startY + r * cellH;

                if (isSel) {
                    ctx.fillStyle = accent;
                    ctx.fillRect(x, y, cellW - 2, cellH - 2);
                    ctx.fillStyle = '#000000';
                } else {
                    ctx.fillStyle = label === 'OK' ? '#004900' : '#222222';
                    ctx.fillRect(x, y, cellW - 2, cellH - 2);
                    ctx.fillStyle = label === 'OK' ? '#00FF00' : '#CCCCCC';
                }

                ctx.font = 'bold 7px monospace';
                const tx = label.length === 2 ? x + 5 : x + 7;
                ctx.fillText(label, tx, y + 9);
            }
        }
    }

    renderSponsorCard(ctx, sponsor, accent) {
        if (!sponsor) return;

        ctx.fillStyle = '#CCCCCC';
        ctx.font = '7px monospace';
        ctx.fillText(`CHALLENGER: ${this.inputName}`, 16, 100);
        ctx.fillStyle = accent;
        ctx.fillText(`SPONSOR ${this.selectedSponsorIndex + 1}/${this.sponsors.length}`, 226, 100);

        // Waving arrows
        const arrowShift = Math.floor(Math.sin(this.timer * 6) * 1.5);
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        ctx.fillText('<', 12 - arrowShift, 136);
        ctx.fillText('>', 298 + arrowShift, 136);

        // Flagpole + waving 48x24 parody flag
        ctx.fillStyle = '#888888';
        ctx.fillRect(23, 110, 2, 46);
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(22, 108, 4, 2);
        this.renderWavingFlag(ctx, sponsor, 26, 112);

        // Sponsor details
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        ctx.fillText(sponsor.name.toUpperCase(), 88, 122);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '8px monospace';
        ctx.fillText(`STYLE: ${sponsor.drink_type.toUpperCase()}`, 88, 135);

        const bpm = sponsor.chiptune_anthem?.tempo_bpm || 120;
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '7px monospace';
        ctx.fillText(`ANTHEM: ${bpm} BPM`, 88, 148);

        // Mini live YM2149 Equalizer bars while preview plays
        const isPlaying = this.musicPlayer?.isPlaying;
        for (let i = 0; i < 6; i++) {
            const h = isPlaying
                ? 2 + Math.floor(Math.abs(Math.sin(this.timer * (11 + i * 2.1) + i)) * 9)
                : 2;
            ctx.fillStyle = i % 2 === 0 ? accent : '#FFFFFF';
            ctx.fillRect(184 + i * 6, 150 - h, 4, h);
        }

        // Tiny flag description cue
        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        ctx.fillText('PRESS SPACE / START TO LOCK IN!', 88, 163);
    }

    renderNextCard(ctx, accent) {
        const canAddMore = this.players.length < this.maxPlayers;

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(this.lastAddedSummary || `${this.players.length} CHALLENGER(S) READY`, 160, 108);

        // Option buttons
        if (canAddMore) {
            const selAdd = this.nextChoice === 0;
            ctx.fillStyle = selAdd ? accent : '#222222';
            ctx.fillRect(28, 124, 122, 24);
            ctx.strokeStyle = selAdd ? '#FFFFFF' : '#555555';
            ctx.strokeRect(28, 124, 122, 24);
            ctx.fillStyle = selAdd ? '#000000' : '#CCCCCC';
            ctx.font = 'bold 8px monospace';
            ctx.fillText(`+ ADD PLAYER ${this.players.length + 1}`, 89, 139);
        }

        const startX = canAddMore ? 170 : 84;
        const startW = canAddMore ? 122 : 152;
        const selStart = this.nextChoice === 1 || !canAddMore;
        ctx.fillStyle = selStart ? '#00B624' : '#222222';
        ctx.fillRect(startX, 124, startW, 24);
        ctx.strokeStyle = selStart ? '#FFFFFF' : '#555555';
        ctx.strokeRect(startX, 124, startW, 24);
        ctx.fillStyle = selStart ? '#000000' : '#CCCCCC';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('START TOURNAMENT!', startX + Math.floor(startW / 2), 139);

        ctx.fillStyle = '#888888';
        ctx.font = '7px monospace';
        ctx.fillText('BACKSPACE: REMOVE LAST PLAYER', 160, 163);
        ctx.textAlign = 'left';
    }

    renderFooter(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(0, 178, 320, 22);
        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';

        if (this.mode === 'NAME') {
            ctx.fillText('TYPE NAME + ENTER  |  ARROWS + SPACE ON GRID', 160, 191);
        } else if (this.mode === 'SPONSOR') {
            ctx.fillText('LEFT/RIGHT: SWITCH SPONSOR  |  SPACE: CONFIRM', 160, 191);
        } else {
            ctx.fillText('LEFT/RIGHT: SELECT OPTION  |  SPACE: GO!', 160, 191);
        }
        ctx.textAlign = 'left';
    }

    // --- Pixel-Art Parody Flags ---
    renderMiniFlag(ctx, sponsor, x, y) {
        const primary = this.atariHexToRgb(sponsor?.flag?.primary_color, '#333333');
        const secondary = this.atariHexToRgb(sponsor?.flag?.secondary_color, '#FFDB00');
        const border = this.atariHexToRgb(sponsor?.flag?.border_color, '#FFFFFF');

        ctx.fillStyle = border;
        ctx.fillRect(x, y, 11, 7);
        ctx.fillStyle = primary;
        ctx.fillRect(x + 1, y + 1, 9, 5);
        ctx.fillStyle = secondary;
        ctx.fillRect(x + 4, y + 2, 3, 3);
    }

    renderWavingFlag(ctx, sponsor, fx, fy) {
        const fw = 48;
        const fh = 24;
        const primary = this.atariHexToRgb(sponsor.flag.primary_color, '#111111');
        const secondary = this.atariHexToRgb(sponsor.flag.secondary_color, '#FFDB00');
        const border = this.atariHexToRgb(sponsor.flag.border_color, '#FFFFFF');
        const id = sponsor.id;

        // Draw vertical slices for authentic Atari wave ripple
        for (let sx = 0; sx < fw; sx++) {
            const waveY = Math.round(Math.sin(this.timer * 4.5 + sx * 0.16) * (sx / fw) * 2);
            const dx = fx + sx;
            const dy = fy + waveY;

            // Base pattern per parody brand
            ctx.fillStyle = primary;
            ctx.fillRect(dx, dy, 1, fh);

            if (id === 'heineklon') {
                // Emerald flag with polar-white center stripe
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(dx, dy + 8, 1, 8);
            } else if (id === 'jaegerkleister') {
                // Diagonal split forest green / vibrant orange
                const splitY = Math.floor((sx / fw) * fh);
                ctx.fillStyle = secondary;
                ctx.fillRect(dx, dy + splitY, 1, fh - splitY);
            } else if (id === 'mack_damions_no8') {
                // Vertical split black / slate grey
                if (sx >= 24) {
                    ctx.fillStyle = '#494949';
                    ctx.fillRect(dx, dy, 1, fh);
                }
            } else if (id === 'caronas_extra') {
                // White flag with bright sky-blue wave
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(dx, dy, 1, fh);
                const waveH = 8 + Math.round(Math.sin(sx * 0.35 + this.timer * 3) * 1.5);
                ctx.fillStyle = primary;
                ctx.fillRect(dx, dy + fh - waveH, 1, waveH);
            } else if (id === 'budweicher') {
                // Red & white stripes + navy blue canton
                for (let sy = 0; sy < fh; sy += 4) {
                    ctx.fillStyle = (sy / 4) % 2 === 0 ? primary : '#FFFFFF';
                    ctx.fillRect(dx, dy + sy, 1, Math.min(4, fh - sy));
                }
                if (sx < 18) {
                    ctx.fillStyle = border;
                    ctx.fillRect(dx, dy, 1, 12);
                }
            } else if (id === 'schmirnoffski') {
                // Signal red with white center disc
                const dist = Math.hypot(sx - 24, 0);
                if (dist < 10) {
                    const span = Math.floor(Math.sqrt(100 - dist * dist));
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(dx, dy + 12 - span, 1, span * 2);
                }
            } else if (id === 'tyger_brew') {
                // Royal blue with vivid tiger-orange sash & side stripes
                ctx.fillStyle = secondary;
                ctx.fillRect(dx, dy + 6, 1, 12);
                if ((sx >= 4 && sx <= 10) || (sx >= 37 && sx <= 43)) {
                    if ((sx % 3) === 0) {
                        ctx.fillStyle = '#000000';
                        ctx.fillRect(dx, dy + 6, 1, 5);
                        ctx.fillRect(dx, dy + 13, 1, 5);
                    }
                }
            }

            // Top & bottom border
            ctx.fillStyle = border;
            ctx.fillRect(dx, dy, 1, 1);
            ctx.fillRect(dx, dy + fh - 1, 1, 1);
            if (sx === 0 || sx === fw - 1) {
                ctx.fillRect(dx, dy, 1, fh);
            }
        }

        // Draw crisp 16x16 parody logo centered (follows middle ripple)
        const midWave = Math.round(Math.sin(this.timer * 4.5 + 24 * 0.16) * 1);
        this.drawParodyLogo(ctx, sponsor.flag.logo_symbol, fx + 16, fy + 4 + midWave);
    }

    drawParodyLogo(ctx, symbol, lx, ly) {
        if (symbol === 'lute') {
            // Grinness: asymmetrical wooden lute (parody of harp)
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 4, ly + 8, 7, 6);
            ctx.fillRect(lx + 3, ly + 9, 9, 4);
            ctx.fillRect(lx + 7, ly + 2, 2, 7);
            ctx.fillRect(lx + 9, ly + 2, 2, 2);
            ctx.fillStyle = '#492400';
            ctx.fillRect(lx + 6, ly + 10, 3, 2);
        } else if (symbol === 'asterisk') {
            // Heineklon: bold red 8-bit asterisk (*)
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(lx + 7, ly + 2, 2, 12);
            ctx.fillRect(lx + 2, ly + 7, 12, 2);
            ctx.fillRect(lx + 4, ly + 4, 2, 2);
            ctx.fillRect(lx + 10, ly + 4, 2, 2);
            ctx.fillRect(lx + 4, ly + 10, 2, 2);
            ctx.fillRect(lx + 10, ly + 10, 2, 2);
        } else if (symbol === 'cross_eyed_elk') {
            // Jägerkleister: cross-eyed elk with tiny beer mug in antlers!
            ctx.fillStyle = '#492400';
            ctx.fillRect(lx + 1, ly + 2, 2, 4); // left antler
            ctx.fillRect(lx + 3, ly + 4, 2, 2);
            ctx.fillRect(lx + 13, ly + 2, 2, 4); // right antler
            ctx.fillRect(lx + 11, ly + 4, 2, 2);
            ctx.fillStyle = '#924900';
            ctx.fillRect(lx + 5, ly + 6, 6, 8); // elk face
            // Cross-eyed derpy eyes
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 5, ly + 8, 2, 2);
            ctx.fillRect(lx + 9, ly + 8, 2, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(lx + 6, ly + 8, 1, 1);
            ctx.fillRect(lx + 9, ly + 8, 1, 1);
            // Tiny beer mug between antlers!
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 6, ly + 2, 4, 4);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 6, ly + 1, 4, 1);
        } else if (symbol === 'oak_barrel') {
            // Mack Damion's: rustic oak barrel with "No. 8" stripe
            ctx.fillStyle = '#924900';
            ctx.fillRect(lx + 3, ly + 2, 10, 12);
            ctx.fillRect(lx + 2, ly + 4, 12, 8);
            ctx.fillStyle = '#B6B6B6';
            ctx.fillRect(lx + 2, ly + 5, 12, 1);
            ctx.fillRect(lx + 2, ly + 10, 12, 1);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 6px monospace';
            ctx.fillText('8', lx + 6, ly + 10);
        } else if (symbol === 'paper_crown') {
            // Caronas Extra: wobbly party crown + neon lime slice on peak
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 2, ly + 9, 12, 4);
            ctx.fillRect(lx + 2, ly + 5, 3, 4);
            ctx.fillRect(lx + 6, ly + 3, 4, 6);
            ctx.fillRect(lx + 11, ly + 6, 3, 3);
            // Lime wedge skewered on center peak
            ctx.fillStyle = '#00FF00';
            ctx.fillRect(lx + 6, ly + 1, 4, 2);
        } else if (symbol === 'drooping_bowtie') {
            // Budweicher: drooping bowtie
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(lx + 1, ly + 5, 5, 4);
            ctx.fillRect(lx + 10, ly + 5, 5, 4);
            ctx.fillRect(lx + 2, ly + 9, 4, 3);
            ctx.fillRect(lx + 10, ly + 9, 4, 3);
            ctx.fillStyle = '#0000FF';
            ctx.fillRect(lx + 6, ly + 7, 4, 4);
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 7, ly + 8, 2, 2);
        } else if (symbol === 'triple_glass') {
            // Schmirnoffski: shot glass + ice cube
            ctx.fillStyle = '#000000';
            ctx.fillRect(lx + 4, ly + 2, 8, 12);
            ctx.fillStyle = '#B6B6B6';
            ctx.fillRect(lx + 5, ly + 3, 6, 10);
            ctx.fillStyle = '#6DB6FF';
            ctx.fillRect(lx + 6, ly + 5, 4, 5);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 6, ly + 5, 2, 2);
      } else if (symbol === 'derpy_tabby') {
            // Tyger Brew: goofy grinning orange tabby housecat over a tiny gold sun
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 2, ly + 2, 12, 5); // sun backdrop
            // Pointy ears
            ctx.fillStyle = '#FF9200';
            ctx.fillRect(lx + 3, ly + 3, 3, 3);
            ctx.fillRect(lx + 10, ly + 3, 3, 3);
            ctx.fillStyle = '#FF9292';
            ctx.fillRect(lx + 4, ly + 4, 1, 1);
            ctx.fillRect(lx + 11, ly + 4, 1, 1);
            // Round tabby head
            ctx.fillStyle = '#FF9200';
            ctx.fillRect(lx + 3, ly + 5, 10, 8);
            ctx.fillRect(lx + 2, ly + 6, 12, 6);
            // Tiger stripes on forehead & cheeks
            ctx.fillStyle = '#492400';
            ctx.fillRect(lx + 7, ly + 5, 2, 2);
            ctx.fillRect(lx + 2, ly + 8, 2, 1);
            ctx.fillRect(lx + 12, ly + 8, 2, 1);
            // Slightly goofy uneven eyes
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 4, ly + 7, 3, 3);
            ctx.fillRect(lx + 9, ly + 8, 3, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(lx + 6, ly + 8, 1, 1);
            ctx.fillRect(lx + 9, ly + 8, 1, 1);
            // Tiny pink nose + grin + white whiskers
            ctx.fillStyle = '#FF9292';
            ctx.fillRect(lx + 7, ly + 10, 2, 1);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 1, ly + 10, 2, 1);
            ctx.fillRect(lx + 13, ly + 10, 2, 1);
            ctx.fillRect(lx + 6, ly + 12, 4, 1);
        }  
    }
}