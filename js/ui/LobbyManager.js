/**
 * Pass-and-Play Lobby Registration Manager (1 to 8 Players)
 * Modes:
 *  - 'NAME': Physical keyboard typing OR virtual Atari character grid (cursor starts on OK)
 *  - 'SPONSOR': Cycle 8 parody sponsors with live 9-bit palette swap, waving 48x24 flag & anthem
 *  - 'NEXT': Action hub -> [+ ADD P<n>], [DEL PLAYER], [START!]
 *  - 'DELETE': Pick any registered player (highlighted red in roster) to remove, or CANCEL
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
        this.wantsTitle = false;
        this.mode = 'NAME'; // 'NAME' | 'SPONSOR' | 'NEXT' | 'DELETE'
        this.timer = 0;
        this.actionLock = 0;

        this.inputName = 'PLAYER 1';
        this.isDefaultName = true;
        this.cursorRow = 2; // Starts on 'OK'
        this.cursorCol = 12;

        this.selectedSponsorIndex = 0;
        this.nextChoice = 2; // 0 = ADD, 1 = DEL PLAYER, 2 = START!
        this.deleteIndex = 0; // 0..players.length-1, players.length = CANCEL
        this.lastAddedSummary = '';

        this.nameBarInput = document.getElementById('mobile-name-input');
        this.nameBarOkBtn = document.getElementById('btn-name-ok');
        this.initMobileNameBar();

        this.handleKeyDown = this.handleKeyDown.bind(this);
        window.addEventListener('keydown', this.handleKeyDown);
    }

    enter() {
        this.isActive = true;
        this.isReadyToStart = false;
        this.wantsTitle = false;
        this.actionLock = 0.2;

        if (this.players.length > 0) {
            // Returning from a match: keep existing roster and let user start immediately, add, or delete!
            this.mode = 'NEXT';
            this.nextChoice = 2; // Pre-select START!
            this.lastAddedSummary = `${this.players.length} ${this.players.length === 1 ? 'PLAYER' : 'PLAYERS'} READY`;
            this.input?.setTextEntryMode(false);
        } else {
            this.startNameEntry();
        }
        this.syncNameBarVisibility();
    }

    exit() {
        this.isActive = false;
        this.input?.setTextEntryMode(false);
        this.musicPlayer?.stop();
        this.syncNameBarVisibility();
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
        this.syncNameBarVisibility();
    }

    startSponsorSelect() {
        if (!this.inputName.trim()) {
            this.inputName = `PLAYER ${this.players.length + 1}`;
        }
        this.mode = 'SPONSOR';
        this.actionLock = 0.18;
        this.input?.setTextEntryMode(false);
        this.playSponsorAudioPreview();
        this.syncNameBarVisibility();
    }

    /** One step back; from the first step of the lobby back to the title screen. */
    goBack() {
        this.synth.playSelectSFX();
        this.actionLock = 0.2;
        if (this.mode === 'SPONSOR') {
            // back to the name, keeping what was typed
            this.mode = 'NAME';
            this.isDefaultName = this.inputName === `PLAYER ${this.players.length + 1}`;
            this.cursorRow = 2;
            this.cursorCol = 12;
            this.musicPlayer?.stop();
            this.input?.setTextEntryMode(true);
        } else if (this.mode === 'DELETE') {
            this.mode = 'NEXT';
            this.nextChoice = 1;
        } else if (this.mode === 'NAME' && this.players.length > 0) {
            this.mode = 'NEXT';
            this.nextChoice = 2;
            this.input?.setTextEntryMode(false);
        } else {
            this.exit();
            this.wantsTitle = true;
            return;
        }
        this.syncNameBarVisibility();
    }

    getBackLabel() {
        const leavesLobby = this.mode === 'NEXT' || (this.mode === 'NAME' && this.players.length === 0);
        return leavesLobby ? '< TITLE' : '< BACK';
    }

    startDeleteMode() {
        if (this.players.length === 0) return;
        this.mode = 'DELETE';
        this.deleteIndex = 0;
        this.actionLock = 0.18;
        this.musicPlayer?.stop();
        this.input?.setTextEntryMode(false);
        this.syncNameBarVisibility();
    }

    confirmPlayer() {
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        if (!sponsor) return;

        this.synth.playConfirmSFX();
        const added = {
            id: `p${Date.now()}_${this.players.length + 1}`,
            name: this.inputName.trim() || `PLAYER ${this.players.length + 1}`,
            sponsor,
            promille: 0.0
        };
        this.players.push(added);

        this.lastAddedSummary = `${added.name} -> ${sponsor.name.toUpperCase()}`;
        this.selectedSponsorIndex = (this.selectedSponsorIndex + 1) % this.sponsors.length;
        this.mode = 'NEXT';
        this.actionLock = 0.22;
        this.nextChoice = this.players.length >= this.maxPlayers ? 2 : 0;
        this.musicPlayer?.stop();
        this.syncNameBarVisibility();
    }

    initMobileNameBar() {
        if (!this.nameBarInput) return;

        this.nameBarInput.addEventListener('focus', () => {
            if (this.isDefaultName) {
                this.nameBarInput.select();
            }
        });

        this.nameBarInput.addEventListener('input', () => {
            if (!this.isActive || this.mode !== 'NAME') return;
            const cleaned = this.nameBarInput.value
                .toUpperCase()
                .replace(/[^A-Z0-9 -]/g, '')
                .slice(0, this.maxNameLen);
            if (this.nameBarInput.value !== cleaned) {
                this.nameBarInput.value = cleaned;
            }
            this.isDefaultName = false;
            this.inputName = cleaned;
        });

        this.nameBarInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.nameBarInput.blur();
                this.synth.playConfirmSFX();
                this.startSponsorSelect();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.nameBarInput.blur();
                this.goBack();
            }
        });

        if (this.nameBarOkBtn) {
            this.nameBarOkBtn.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (!this.isActive || this.mode !== 'NAME') return;
                this.nameBarInput.blur();
                this.synth.playConfirmSFX();
                this.startSponsorSelect();
            });
        }
    }

    syncNameBarVisibility() {
        const show = this.isActive && this.mode === 'NAME';
        document.body.classList.toggle('name-entry-active', show);
        if (show && this.nameBarInput && document.activeElement !== this.nameBarInput) {
            this.nameBarInput.value = this.inputName;
        }
        if (!show && this.nameBarInput && document.activeElement === this.nameBarInput) {
            this.nameBarInput.blur();
        }
    }

    handleCanvasTap(vx, vy) {
        if (!this.isActive || this.actionLock > 0) return true;

        // "< BACK" pill, bottom left
        if (vx <= 58 && vy >= 178) {
            this.goBack();
            return true;
        }

        if (this.mode === 'NAME') {
            // Tap on the Name Box -> open native smartphone keyboard immediately!
            if (vx >= 16 && vx <= 156 && vy >= 102 && vy <= 120) {
                this.nameBarInput?.focus();
                return true;
            }
            // Tap directly on any letter of the 13x3 retro keyboard grid!
            const startX = 19;
            const startY = 123;
            const cellW = 22;
            const cellH = 14;
            if (vx >= startX && vy >= startY && vy < startY + 3 * cellH) {
                const col = Math.floor((vx - startX) / cellW);
                const row = Math.floor((vy - startY) / cellH);
                if (row >= 0 && row < 3 && col >= 0 && col < 13) {
                    this.cursorRow = row;
                    this.cursorCol = col;
                    this.activateGridKey();
                    return true;
                }
            }
            return true;
        }

        if (this.mode === 'SPONSOR') {
            if (vy >= 88 && vy <= 172) {
                if (vx < 84) {
                    this.selectedSponsorIndex = (this.selectedSponsorIndex - 1 + this.sponsors.length) % this.sponsors.length;
                    this.synth.playSelectSFX();
                    this.playSponsorAudioPreview();
                } else if (vx > 270) {
                    this.selectedSponsorIndex = (this.selectedSponsorIndex + 1) % this.sponsors.length;
                    this.synth.playSelectSFX();
                    this.playSponsorAudioPreview();
                } else {
                    this.confirmPlayer();
                }
                return true;
            }
            return false;
        }

        if (this.mode === 'NEXT') {
            if (vy >= 120 && vy <= 152) {
                if (vx >= 16 && vx <= 104 && this.players.length < this.maxPlayers) {
                    this.synth.playSelectSFX();
                    this.startNameEntry();
                    return true;
                }
                if (vx >= 116 && vx <= 204) {
                    this.synth.playSelectSFX();
                    this.startDeleteMode();
                    return true;
                }
                if (vx >= 216 && vx <= 304) {
                    this.synth.playConfirmSFX();
                    this.exit();
                    this.isReadyToStart = true;
                    return true;
                }
            }
            return false;
        }

        if (this.mode === 'DELETE') {
            // Direct tap on any player in the top 2x4 roster (1st tap selects, 2nd tap deletes!)
            for (let slot = 0; slot < this.players.length; slot++) {
                const col = slot < 4 ? 0 : 1;
                const row = slot % 4;
                const px = col === 0 ? 14 : 164;
                const py = 47 + row * 10;
                if (vx >= px - 2 && vx <= px + 142 && vy >= py - 8 && vy <= py + 2) {
                    if (this.deleteIndex === slot) {
                        const [removed] = this.players.splice(slot, 1);
                        this.synth.playErrorSFX();
                        if (this.players.length === 0) {
                            this.lastAddedSummary = '';
                            this.startNameEntry();
                        } else {
                            this.lastAddedSummary = `REMOVED: ${removed.name}`;
                            this.mode = 'NEXT';
                            this.nextChoice = 2;
                            this.syncNameBarVisibility();
                        }
                    } else {
                        this.deleteIndex = slot;
                        this.synth.playSelectSFX();
                    }
                    return true;
                }
            }
            // Tap lower card to cancel
            if (vy >= 94 && vy <= 170) {
                this.synth.playSelectSFX();
                this.mode = 'NEXT';
                this.nextChoice = 1;
                this.syncNameBarVisibility();
                return true;
            }
            return true;
        }

        return false;
    }

    handleKeyDown(e) {
        // The native name field has its own handlers; a space typed there is part of the name
        if (!this.isActive || e.target?.tagName === 'INPUT') return;

        if (e.key === 'Escape') {
            e.preventDefault();
            this.goBack();
            return;
        }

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
            if (e.key.length === 1 && /^[a-zA-Z0-9-]$/.test(e.key)) {
                this.appendChar(e.key.toUpperCase());
            }
            return;
        }

        if (this.mode === 'NEXT' && e.key === 'Backspace' && this.players.length > 0) {
            e.preventDefault();
            this.synth.playSelectSFX();
            this.startDeleteMode();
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

    getValidNextChoices() {
        return this.players.length < this.maxPlayers ? [0, 1, 2] : [1, 2];
    }

    update(dt, input) {
        this.timer += dt;
        if (this.actionLock > 0) {
            this.actionLock = Math.max(0, this.actionLock - dt);
            return;
        }
        if (!this.isActive || this.sponsors.length === 0) return;

        if (this.mode === 'NAME') {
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
            const valid = this.getValidNextChoices();
            if (!valid.includes(this.nextChoice)) {
                this.nextChoice = valid[valid.length - 1];
            }
            const curPos = valid.indexOf(this.nextChoice);

            if (input.isJustPressed('BUTTON_A')) {
                this.nextChoice = valid[(curPos - 1 + valid.length) % valid.length];
                this.synth.playSelectSFX();
            } else if (input.isJustPressed('BUTTON_B')) {
                this.nextChoice = valid[(curPos + 1) % valid.length];
                this.synth.playSelectSFX();
            } else if (input.isJustPressed('START')) {
                if (this.nextChoice === 0) {
                    this.synth.playSelectSFX();
                    this.startNameEntry();
                } else if (this.nextChoice === 1) {
                    this.synth.playSelectSFX();
                    this.startDeleteMode();
                } else {
                    this.synth.playConfirmSFX();
                    this.exit();
                    this.isReadyToStart = true;
                }
            }
            return;
        }

        if (this.mode === 'DELETE') {
            const totalOptions = this.players.length + 1; // last index = CANCEL
            if (input.isJustPressed('BUTTON_A')) {
                this.deleteIndex = (this.deleteIndex - 1 + totalOptions) % totalOptions;
                this.synth.playSelectSFX();
            } else if (input.isJustPressed('BUTTON_B')) {
                this.deleteIndex = (this.deleteIndex + 1) % totalOptions;
                this.synth.playSelectSFX();
            } else if (input.isJustPressed('START')) {
                if (this.deleteIndex === this.players.length) {
                    // CANCEL
                    this.synth.playSelectSFX();
                    this.mode = 'NEXT';
                    this.nextChoice = 1;
                    this.actionLock = 0.16;
                } else {
                    const [removed] = this.players.splice(this.deleteIndex, 1);
                    this.synth.playErrorSFX();
                    if (this.players.length === 0) {
                        this.lastAddedSummary = '';
                        this.startNameEntry();
                    } else {
                        this.lastAddedSummary = `REMOVED: ${removed.name}`;
                        this.mode = 'NEXT';
                        this.nextChoice = 2; // START!
                        this.actionLock = 0.2;
                    }
                }
            }
        }
    }

    playSponsorAudioPreview() {
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        if (sponsor && this.musicPlayer) {
            // Jump straight into the catchy Chorus and loop seamlessly!
            this.musicPlayer.playSponsorAnthem(sponsor, 0.0, {
                loop: true,
                startAtChorus: true
            });
        }
    }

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

        // 1. Live sponsor-themed background + stepped Copperbars
        this.renderer.clear(sponsor?.theme_color || '#050508');
        this.renderer.updateAndRenderCopperbars();

        // 2. Top Med-Res Status Header
        this.renderer.renderStatusHeader('TOURNAMENT LOBBY', `PLAYERS: ${this.players.length}/${this.maxPlayers}`);

        // 3. Top Roster Card (2x4 = ALL 8 players with mini flags + delete highlight!)
        this.renderRosterCard(ctx, accent);

        // 4. Lower Interactive Card
        ctx.fillStyle = 'rgba(0, 0, 0, 0.94)';
        ctx.fillRect(8, 88, 304, 84);
        ctx.strokeStyle = this.mode === 'DELETE' ? this.renderer.atari9BitToRgb([7, 1, 1]) : accent;
        ctx.strokeRect(8, 88, 304, 84);

        if (this.mode === 'NAME') {
            this.renderNameCard(ctx, accent);
        } else if (this.mode === 'SPONSOR') {
            this.renderSponsorCard(ctx, sponsor, accent);
        } else if (this.mode === 'DELETE') {
            this.renderDeleteCard(ctx);
        } else {
            this.renderNextCard(ctx, accent);
        }

        // 5. Context-sensitive Footer
        this.renderFooter(ctx);
    }

    renderRosterCard(ctx, accent) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.94)';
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

            const isDelTarget = this.mode === 'DELETE' && slot === this.deleteIndex && Boolean(p);
            if (isDelTarget) {
                ctx.fillStyle = Math.floor(this.timer * 6) % 2 === 0 ? '#4A0000' : '#260000';
                ctx.fillRect(px - 2, py - 8, 144, 10);
                ctx.strokeStyle = '#FF2424';
                ctx.strokeRect(px - 2, py - 8, 144, 10);
            }

            if (p) {
                this.renderMiniFlag(ctx, p.sponsor, px, py - 6);
                ctx.fillStyle = isDelTarget ? '#FFFFFF' : (p.sponsor.ui_accent || '#FFFFFF');
                ctx.font = 'bold 7px monospace';
                ctx.fillText(`${slot + 1}.${p.name}`, px + 14, py);
                if (isDelTarget) {
                    ctx.fillStyle = '#FF4949';
                    ctx.fillText('DEL', px + 120, py);
                }
            } else {
                ctx.fillStyle = '#555555';
                ctx.font = '7px monospace';
                ctx.fillText(`${slot + 1}. ----------`, px + 14, py);
            }
        }
    }

    renderNameCard(ctx, accent) {
        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        ctx.fillText(`PLAYER ${this.players.length + 1} - ENTER NAME:`, 16, 100);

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
        const mobile = Boolean(this.input?.isMobileMode());
        ctx.fillText(mobile ? 'TAP THE BOX TO TYPE' : 'TYPE OR GRID + ENTER', 164, 114);
        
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

        const arrowShift = Math.floor(Math.sin(this.timer * 6) * 1.5);
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        ctx.fillText('<', 12 - arrowShift, 136);
        ctx.fillText('>', 298 + arrowShift, 136);

        ctx.fillStyle = '#888888';
        ctx.fillRect(23, 110, 2, 46);
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(22, 108, 4, 2);
        this.renderWavingFlag(ctx, sponsor, 26, 112);

        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        ctx.fillText(sponsor.name.toUpperCase(), 88, 122);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '8px monospace';
        ctx.fillText(`STYLE: ${sponsor.drink_type.toUpperCase()}`, 88, 135);

        const bpm = sponsor.anthemData?.tempo_bpm || sponsor.chiptune_anthem?.tempo_bpm || 120;
        const section = this.musicPlayer?.getCurrentSection();
        const isChorus = section === 'CHORUS';

        ctx.fillStyle = isChorus ? '#FFDB24' : '#AAAAAA';
        ctx.font = '7px monospace';
        ctx.fillText(
            section ? `${section} ${bpm}BPM` : `ANTHEM: ${bpm} BPM`,
            88,
            148
        );

        // Live real-time FFT spectrum equalizer driven by AnalyserNode!
        const isPlaying = this.musicPlayer?.isPlaying && !this.musicPlayer?.isMuted?.();
        const freqData = isPlaying ? this.synth?.getFrequencyData?.() : null;
        const maxBar = isChorus ? 13 : 10;

        for (let i = 0; i < 8; i++) {
            let h = 2;
            if (freqData && freqData.length >= 16) {
                // Spread 8 bars across bass -> mids -> bright harmonics
                const binVal = (freqData[i * 2] + freqData[i * 2 + 1]) * 0.5;
                h = 2 + Math.floor((binVal / 255) * maxBar);
            } else if (isPlaying) {
                h = 2 + Math.floor(Math.abs(Math.sin(this.timer * (11 + i * 2.1) + i)) * (maxBar - 2));
            }
            ctx.fillStyle = isChorus
                ? (i % 2 === 0 ? '#FFDB24' : accent)
                : (i % 2 === 0 ? accent : '#FFFFFF');
            ctx.fillRect(194 + i * 5, 150 - h, 4, h);
        }

        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        const mobile = Boolean(this.input?.isMobileMode());
        ctx.fillText(mobile ? 'TAP PICK TO LOCK IN!' : 'PRESS SPACE / START TO LOCK IN!', 88, 163);    
    }

    renderNextCard(ctx, accent) {
        const canAddMore = this.players.length < this.maxPlayers;

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(this.lastAddedSummary || `${this.players.length} PLAYER(S) READY`, 160, 108);

        // 3 balanced buttons: [+ ADD P<n>] [DEL PLAYER] [START!]
        const btns = [
            {
                id: 0,
                x: 16,
                w: 88,
                label: canAddMore ? `+ ADD P${this.players.length + 1}` : `FULL (${this.maxPlayers})`,
                activeBg: accent,
                disabled: !canAddMore
            },
            {
                id: 1,
                x: 116,
                w: 88,
                label: 'DEL PLAYER',
                activeBg: '#FF4949',
                disabled: false
            },
            {
                id: 2,
                x: 216,
                w: 88,
                label: 'START!',
                activeBg: '#00DB24',
                disabled: false
            }
        ];

        btns.forEach(b => {
            const sel = !b.disabled && this.nextChoice === b.id;
            ctx.fillStyle = b.disabled ? '#141414' : (sel ? b.activeBg : '#222222');
            ctx.fillRect(b.x, 124, b.w, 24);
            ctx.strokeStyle = b.disabled ? '#333333' : (sel ? '#FFFFFF' : '#555555');
            ctx.strokeRect(b.x, 124, b.w, 24);

            ctx.fillStyle = b.disabled ? '#555555' : (sel ? '#000000' : '#CCCCCC');
            ctx.font = 'bold 7px monospace';
            ctx.fillText(b.label, b.x + Math.floor(b.w / 2), 139);
        });

        ctx.fillStyle = '#888888';
        ctx.font = '7px monospace';
        const mobile = Boolean(this.input?.isMobileMode());
        ctx.fillText(
            mobile ? 'TAP A BUTTON TO ADD, DELETE OR START' : 'SPACE TO LAUNCH, ADD OR DELETE A CHALLENGER',
            160,
            163
        );
        ctx.textAlign = 'left';
    }

    renderDeleteCard(ctx) {
        const isCancel = this.deleteIndex === this.players.length;
        const target = this.players[this.deleteIndex];

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FF4949';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('DELETE CHALLENGER', 160, 106);

        if (isCancel) {
            ctx.fillStyle = '#00FF00';
            ctx.font = 'bold 9px monospace';
            ctx.fillText('<  CANCEL (KEEP ALL)  >', 160, 128);
            ctx.fillStyle = '#AAAAAA';
            ctx.font = '7px monospace';
            ctx.fillText(this.input?.isMobileMode() ? 'TAP OK TO RETURN' : 'PRESS SPACE TO RETURN', 160, 149);
        } else if (target) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 9px monospace';
            ctx.fillText(`<  ${this.deleteIndex + 1}. ${target.name}  >`, 160, 128);
            ctx.fillStyle = target.sponsor?.ui_accent || '#FFDB00';
            ctx.font = '7px monospace';
            ctx.fillText(`(${target.sponsor?.name?.toUpperCase() || ''})`, 160, 141);
            ctx.fillStyle = '#FF4949';
            const mobile = Boolean(this.input?.isMobileMode());
            ctx.fillText(mobile ? 'TAP OK TO DELETE | PICK CANCEL' : 'SPACE: DELETE | ESC: CANCEL', 160, 158);
        }
        ctx.textAlign = 'left';
    }

    renderFooter(ctx) {
        const mobile = Boolean(this.input?.isMobileMode());

        ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
        ctx.fillRect(0, 178, 320, 22);
        ctx.textAlign = 'center';

        // Back pill (hitbox in handleCanvasTap)
        ctx.fillStyle = '#1A1A1A';
        ctx.fillRect(4, 181, 52, 16);
        ctx.strokeStyle = '#666666';
        ctx.strokeRect(4, 181, 52, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 7px monospace';
        ctx.fillText(this.getBackLabel(), 30, 192);

        const hints = {
            NAME: mobile ? 'TAP LETTERS OR TYPE, THEN OK' : 'TYPE + ENTER  |  ARROWS + SPACE  |  ESC: BACK',
            SPONSOR: mobile ? 'TAP < > TO BROWSE, PICK TO LOCK IN' : 'LEFT/RIGHT: SPONSOR  |  SPACE: OK  |  ESC: BACK',
            DELETE: mobile ? 'TAP A NAME TWICE TO DELETE IT' : 'LEFT/RIGHT: PICK  |  SPACE: OK  |  ESC: BACK',
            NEXT: mobile ? 'TAP A BUTTON OR USE < OK >' : 'LEFT/RIGHT: SELECT  |  SPACE: OK  |  ESC: BACK'
        };
        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        ctx.fillText(hints[this.mode] || '', 188, 192);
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

        for (let sx = 0; sx < fw; sx++) {
            const waveY = Math.round(Math.sin(this.timer * 4.5 + sx * 0.16) * (sx / fw) * 2);
            const dx = fx + sx;
            const dy = fy + waveY;

            ctx.fillStyle = primary;
            ctx.fillRect(dx, dy, 1, fh);

            if (id === 'heineklon') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(dx, dy + 8, 1, 8);
            } else if (id === 'jaegerkleister') {
                const splitY = Math.floor((sx / fw) * fh);
                ctx.fillStyle = secondary;
                ctx.fillRect(dx, dy + splitY, 1, fh - splitY);
            } else if (id === 'mack_damions_no8') {
                if (sx >= 24) {
                    ctx.fillStyle = '#494949';
                    ctx.fillRect(dx, dy, 1, fh);
                }
            } else if (id === 'caronas_extra') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(dx, dy, 1, fh);
                const waveH = 8 + Math.round(Math.sin(sx * 0.35 + this.timer * 3) * 1.5);
                ctx.fillStyle = primary;
                ctx.fillRect(dx, dy + fh - waveH, 1, waveH);
            } else if (id === 'budweicher') {
                for (let sy = 0; sy < fh; sy += 4) {
                    ctx.fillStyle = (sy / 4) % 2 === 0 ? primary : '#FFFFFF';
                    ctx.fillRect(dx, dy + sy, 1, Math.min(4, fh - sy));
                }
                if (sx < 18) {
                    ctx.fillStyle = border;
                    ctx.fillRect(dx, dy, 1, 12);
                }
            } else if (id === 'schmirnoffski') {
                const dist = Math.hypot(sx - 24, 0);
                if (dist < 10) {
                    const span = Math.floor(Math.sqrt(100 - dist * dist));
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(dx, dy + 12 - span, 1, span * 2);
                }
            } else if (id === 'tyger_brew') {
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

            ctx.fillStyle = border;
            ctx.fillRect(dx, dy, 1, 1);
            ctx.fillRect(dx, dy + fh - 1, 1, 1);
            if (sx === 0 || sx === fw - 1) {
                ctx.fillRect(dx, dy, 1, fh);
            }
        }

        const midWave = Math.round(Math.sin(this.timer * 4.5 + 24 * 0.16) * 1);
        this.drawParodyLogo(ctx, sponsor.flag.logo_symbol, fx + 16, fy + 4 + midWave);
    }

    drawParodyLogo(ctx, symbol, lx, ly) {
        if (symbol === 'lute') {
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 4, ly + 8, 7, 6);
            ctx.fillRect(lx + 3, ly + 9, 9, 4);
            ctx.fillRect(lx + 7, ly + 2, 2, 7);
            ctx.fillRect(lx + 9, ly + 2, 2, 2);
            ctx.fillStyle = '#492400';
            ctx.fillRect(lx + 6, ly + 10, 3, 2);
        } else if (symbol === 'asterisk') {
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(lx + 7, ly + 2, 2, 12);
            ctx.fillRect(lx + 2, ly + 7, 12, 2);
            ctx.fillRect(lx + 4, ly + 4, 2, 2);
            ctx.fillRect(lx + 10, ly + 4, 2, 2);
            ctx.fillRect(lx + 4, ly + 10, 2, 2);
            ctx.fillRect(lx + 10, ly + 10, 2, 2);
        } else if (symbol === 'cross_eyed_elk') {
            ctx.fillStyle = '#492400';
            ctx.fillRect(lx + 1, ly + 2, 2, 4);
            ctx.fillRect(lx + 3, ly + 4, 2, 2);
            ctx.fillRect(lx + 13, ly + 2, 2, 4);
            ctx.fillRect(lx + 11, ly + 4, 2, 2);
            ctx.fillStyle = '#924900';
            ctx.fillRect(lx + 5, ly + 6, 6, 8);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 5, ly + 8, 2, 2);
            ctx.fillRect(lx + 9, ly + 8, 2, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(lx + 6, ly + 8, 1, 1);
            ctx.fillRect(lx + 9, ly + 8, 1, 1);
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 6, ly + 2, 4, 4);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 6, ly + 1, 4, 1);
        } else if (symbol === 'oak_barrel') {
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
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 2, ly + 9, 12, 4);
            ctx.fillRect(lx + 2, ly + 5, 3, 4);
            ctx.fillRect(lx + 6, ly + 3, 4, 6);
            ctx.fillRect(lx + 11, ly + 6, 3, 3);
            ctx.fillStyle = '#00FF00';
            ctx.fillRect(lx + 6, ly + 1, 4, 2);
        } else if (symbol === 'drooping_bowtie') {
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
            ctx.fillStyle = '#000000';
            ctx.fillRect(lx + 4, ly + 2, 8, 12);
            ctx.fillStyle = '#B6B6B6';
            ctx.fillRect(lx + 5, ly + 3, 6, 10);
            ctx.fillStyle = '#6DB6FF';
            ctx.fillRect(lx + 6, ly + 5, 4, 5);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 6, ly + 5, 2, 2);
        } else if (symbol === 'derpy_tabby') {
            ctx.fillStyle = '#FFDB00';
            ctx.fillRect(lx + 2, ly + 2, 12, 5);
            ctx.fillStyle = '#FF9200';
            ctx.fillRect(lx + 3, ly + 3, 3, 3);
            ctx.fillRect(lx + 10, ly + 3, 3, 3);
            ctx.fillStyle = '#FF9292';
            ctx.fillRect(lx + 4, ly + 4, 1, 1);
            ctx.fillRect(lx + 11, ly + 4, 1, 1);
            ctx.fillStyle = '#FF9200';
            ctx.fillRect(lx + 3, ly + 5, 10, 8);
            ctx.fillRect(lx + 2, ly + 6, 12, 6);
            ctx.fillStyle = '#492400';
            ctx.fillRect(lx + 7, ly + 5, 2, 2);
            ctx.fillRect(lx + 2, ly + 8, 2, 1);
            ctx.fillRect(lx + 12, ly + 8, 2, 1);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 4, ly + 7, 3, 3);
            ctx.fillRect(lx + 9, ly + 8, 3, 2);
            ctx.fillStyle = '#000000';
            ctx.fillRect(lx + 6, ly + 8, 1, 1);
            ctx.fillRect(lx + 9, ly + 8, 1, 1);
            ctx.fillStyle = '#FF9292';
            ctx.fillRect(lx + 7, ly + 10, 2, 1);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(lx + 1, ly + 10, 2, 1);
            ctx.fillRect(lx + 13, ly + 10, 2, 1);
            ctx.fillRect(lx + 6, ly + 12, 4, 1);
        }
    }
}
