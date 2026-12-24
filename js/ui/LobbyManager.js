import { drawMiniFlag, drawWavingFlag } from '../shared/Flags.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { LOOKS, MEN, WOMEN, getLook, suggestLook } from '../shared/athlete/looks.js';
import { PERKS } from '../shared/athlete/perks.js';
import { STORIES } from '../shared/athlete/stories.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { drawText } from '../render/PixelFont.js';

/**
 * Pass-and-Play Lobby Registration Manager (1 to 8 Players)
 * Modes:
 *  - 'NAME': Physical keyboard typing OR virtual Atari character grid (cursor starts on OK)
 *  - 'FIGURE': Pick one of the 16 figures; nobody can have the same one twice
 *  - 'SPONSOR': Cycle 8 parody sponsors with live 9-bit palette swap, waving 48x24 flag & anthem
 *  - 'NEXT': Action hub -> [+ ADD P<n>], [DEL PLAYER], [START!]
 *  - 'DELETE': Pick any registered player (highlighted red in roster) to remove, or CANCEL
 */
const CHAR_GRID = [
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'],
    ['N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'],
    ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-', ' ', '<', 'OK']
];
const OK_COL = CHAR_GRID[2].indexOf('OK');

// The figure picker: a row of men and a row of women, indexes as in LOOKS.
const FIGURES_PER_ROW = MEN.length;
const FIGURE_CELL = { x: 96, w: 27, h: 42, rows: [29, 72] };

/** Screen rectangle of one grid key; the longer bottom row has narrower keys. */
function gridCell(row, col) {
    const w = CHAR_GRID[row].length > 13 ? 20 : 22;
    const x = Math.floor((320 - w * CHAR_GRID[row].length) / 2) + 1;
    return { x: x + col * w, y: 123 + row * 14, w, h: 14 };
}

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
        this.cursorCol = OK_COL;
        this.typing = false; // last input came from a real keyboard: Space is then a space

        this.selectedSponsorIndex = 0;
        this.lookIndex = null; // highlighted figure of the player being registered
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
        this.lookIndex = null;
        this.cursorRow = 2;
        this.cursorCol = OK_COL;
        this.typing = false;
        this.actionLock = 0.16;
        this.musicPlayer?.stop();
        this.input?.setTextEntryMode(true);
        this.syncNameBarVisibility();
    }

    startFigureSelect() {
        if (!this.inputName.trim()) {
            this.inputName = `PLAYER ${this.players.length + 1}`;
        }
        if (this.lookIndex === null || this.lookOwner(this.lookIndex) >= 0) {
            this.lookIndex = LOOKS.indexOf(suggestLook(this.players.map((player) => player.look)));
        }
        this.mode = 'FIGURE';
        this.actionLock = 0.18;
        this.input?.setTextEntryMode(false);
        this.musicPlayer?.stop();
        this.syncNameBarVisibility();
    }

    startSponsorSelect() {
        this.mode = 'SPONSOR';
        this.actionLock = 0.18;
        this.playSponsorAudioPreview();
        this.syncNameBarVisibility();
    }

    /** The roster slot that has this figure, or -1. */
    lookOwner(index) {
        return this.players.findIndex((player) => player.look === LOOKS[index].id);
    }

    /** The next free figure to the left or right. */
    stepLook(delta) {
        for (let i = 1; i < LOOKS.length; i++) {
            const index = (this.lookIndex + delta * i + LOOKS.length * i) % LOOKS.length;
            if (this.lookOwner(index) < 0) {
                this.lookIndex = index;
                this.synth.playSelectSFX();
                return;
            }
        }
    }

    /** To the other row, as close to the same column as is free. */
    switchLookRow() {
        const column = this.lookIndex % FIGURES_PER_ROW;
        const rowStart = this.lookIndex < FIGURES_PER_ROW ? FIGURES_PER_ROW : 0;
        const [index] = Array.from({ length: FIGURES_PER_ROW }, (_, c) => rowStart + c)
            .filter((candidate) => this.lookOwner(candidate) < 0)
            .sort((a, b) => Math.abs(a % FIGURES_PER_ROW - column) - Math.abs(b % FIGURES_PER_ROW - column));
        if (index === undefined) return;
        this.lookIndex = index;
        this.synth.playSelectSFX();
    }

    confirmLook() {
        this.synth.playConfirmSFX();
        this.startSponsorSelect();
    }

    /** One step back; from the first step of the lobby back to the title screen. */
    goBack() {
        this.synth.playSelectSFX();
        this.actionLock = 0.2;
        if (this.mode === 'SPONSOR') {
            this.startFigureSelect();
        } else if (this.mode === 'FIGURE') {
            // back to the name, keeping what was typed
            this.mode = 'NAME';
            this.isDefaultName = this.inputName === `PLAYER ${this.players.length + 1}`;
            this.cursorRow = 2;
            this.cursorCol = OK_COL;
            this.typing = false;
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
            look: LOOKS[this.lookIndex].id,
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
                .replace(/ {2,}/g, ' ')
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
                this.startFigureSelect();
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
                this.startFigureSelect();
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
            // Tap directly on any key of the retro keyboard grid!
            for (let row = 0; row < CHAR_GRID.length; row++) {
                for (let col = 0; col < CHAR_GRID[row].length; col++) {
                    const cell = gridCell(row, col);
                    if (vx >= cell.x && vx < cell.x + cell.w && vy >= cell.y && vy < cell.y + cell.h) {
                        this.cursorRow = row;
                        this.cursorCol = col;
                        this.typing = false;
                        this.activateGridKey();
                        return true;
                    }
                }
            }
            return true;
        }

        if (this.mode === 'FIGURE') return this.handleFigureTap(vx, vy);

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

    /** A tap picks a figure, a second tap on it (or on the big one) takes it. */
    handleFigureTap(vx, vy) {
        if (vy < 28 || vy > 176) return false;
        if (vx < FIGURE_CELL.x) {
            this.confirmLook();
            return true;
        }
        const column = Math.floor((vx - FIGURE_CELL.x) / FIGURE_CELL.w);
        const [, second] = FIGURE_CELL.rows;
        if (column >= FIGURES_PER_ROW || vy >= second + FIGURE_CELL.h) return true; // the story
        const index = column + (vy < second ? 0 : FIGURES_PER_ROW);
        if (this.lookOwner(index) >= 0) {
            this.synth.playErrorSFX();
        } else if (index === this.lookIndex) {
            this.confirmLook();
        } else {
            this.lookIndex = index;
            this.synth.playSelectSFX();
        }
        return true;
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
                this.typing = true;
                this.isDefaultName = false;
                this.inputName = this.inputName.slice(0, -1);
                this.synth.playSelectSFX();
                return;
            }
            if (e.key === 'Enter') {
                e.preventDefault();
                this.synth.playConfirmSFX();
                this.startFigureSelect();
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
                this.moveGridRow(-1);
                return;
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.moveGridRow(1);
                return;
            }
            if (e.key === ' ') {
                // While typing it is a space; after steering the grid it presses the key.
                e.preventDefault();
                if (this.typing) this.appendChar(' ');
                else this.activateGridKey();
                return;
            }
            if (e.key.length === 1 && /^[a-zA-Z0-9-]$/.test(e.key)) {
                this.typing = true;
                this.appendChar(e.key.toUpperCase());
            }
            return;
        }

        if (this.mode === 'FIGURE' && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && this.actionLock <= 0) {
            e.preventDefault();
            this.switchLookRow();
            return;
        }

        if (this.mode === 'NEXT' && e.key === 'Backspace' && this.players.length > 0) {
            e.preventDefault();
            this.synth.playSelectSFX();
            this.startDeleteMode();
        }
    }

    appendChar(ch) {
        // no space in front, and never two in a row
        if (ch === ' ' && (this.isDefaultName || !this.inputName || this.inputName.endsWith(' '))) return;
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
        const keys = CHAR_GRID.flatMap((row, r) => row.map((_, c) => [r, c]));
        const at = keys.findIndex(([r, c]) => r === this.cursorRow && c === this.cursorCol);
        [this.cursorRow, this.cursorCol] = keys[(at + delta + keys.length) % keys.length];
        this.typing = false;
        this.synth.playSelectSFX();
    }

    moveGridRow(delta) {
        this.cursorRow = (this.cursorRow + delta + CHAR_GRID.length) % CHAR_GRID.length;
        this.cursorCol = Math.min(this.cursorCol, CHAR_GRID[this.cursorRow].length - 1);
        this.typing = false;
        this.synth.playSelectSFX();
    }

    activateGridKey() {
        const key = CHAR_GRID[this.cursorRow][this.cursorCol];
        if (key === 'OK') {
            this.synth.playConfirmSFX();
            this.startFigureSelect();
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

        if (this.mode === 'FIGURE') {
            if (input.isJustPressed('BUTTON_A')) this.stepLook(-1);
            else if (input.isJustPressed('BUTTON_B')) this.stepLook(1);
            else if (input.isJustPressed('START')) this.confirmLook();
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


    render() {
        const ctx = this.renderer.ctx;
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        const accent = sponsor?.ui_accent || '#FFDB00';

        // 1. Live sponsor-themed background + stepped Copperbars
        this.renderer.clear(sponsor?.theme_color || '#050508');
        this.renderer.updateAndRenderCopperbars();

        // 2. The figure picker needs the whole screen
        if (this.mode === 'FIGURE') {
            this.renderer.renderStatusHeader('CHOOSE YOUR FIGURE', `PLAYER ${this.players.length + 1}`);
            this.renderFigureCard(ctx, accent);
            this.renderFooter(ctx);
            return;
        }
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
        drawText(ctx, `REGISTERED CHALLENGERS (${this.players.length}/${this.maxPlayers}):`, 14, 37);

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
                drawPortrait(ctx, getLook(p.look), px, py - 7);
                drawMiniFlag(ctx, p.sponsor, px + 12, py - 6);
                ctx.fillStyle = isDelTarget ? '#FFFFFF' : (p.sponsor.ui_accent || '#FFFFFF');
                ctx.font = 'bold 7px monospace';
                drawText(ctx, `${slot + 1}.${p.name}`, px + 26, py);
                if (isDelTarget) {
                    ctx.fillStyle = '#FF4949';
                    drawText(ctx, 'DEL', px + 120, py);
                }
            } else {
                ctx.fillStyle = '#555555';
                ctx.font = '7px monospace';
                drawText(ctx, `${slot + 1}. ----------`, px + 26, py);
            }
        }
    }

    renderNameCard(ctx, accent) {
        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        drawText(ctx, `PLAYER ${this.players.length + 1} - ENTER NAME:`, 16, 100);

        ctx.fillStyle = '#111111';
        ctx.fillRect(16, 104, 140, 14);
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(16, 104, 140, 14);

        const blink = Math.floor(this.timer * 3) % 2 === 0 ? '_' : ' ';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, `${this.inputName}${this.inputName.length < this.maxNameLen ? blink : ''}`, 22, 114);

        ctx.fillStyle = '#AAAAAA';
        ctx.font = '7px monospace';
        const mobile = Boolean(this.input?.isMobileMode());
        drawText(ctx, mobile ? 'TAP THE BOX TO TYPE' : 'TYPE OR GRID + ENTER', 164, 114);
        
        for (let r = 0; r < CHAR_GRID.length; r++) {
            for (let c = 0; c < CHAR_GRID[r].length; c++) {
                const label = CHAR_GRID[r][c];
                const isSel = (r === this.cursorRow && c === this.cursorCol);
                const { x, y, w, h } = gridCell(r, c);

                if (isSel) {
                    ctx.fillStyle = accent;
                    ctx.fillRect(x, y, w - 2, h - 2);
                    ctx.fillStyle = '#000000';
                } else {
                    ctx.fillStyle = label === 'OK' ? '#004900' : '#222222';
                    ctx.fillRect(x, y, w - 2, h - 2);
                    ctx.fillStyle = label === 'OK' ? '#00FF00' : '#CCCCCC';
                }

                if (label === ' ') { // the space bar, drawn so that every device shows it
                    ctx.fillRect(x + 4, y + 8, 10, 1);
                    ctx.fillRect(x + 4, y + 5, 1, 3);
                    ctx.fillRect(x + 13, y + 5, 1, 3);
                    continue;
                }
                ctx.font = 'bold 7px monospace';
                const tx = label.length === 2 ? x + w / 2 - 6 : x + w / 2 - 4;
                drawText(ctx, label, tx, y + 9);
            }
        }
    }

    renderFigureCard(ctx, accent) {
        const look = LOOKS[this.lookIndex];
        const blink = Math.floor(this.timer * 4) % 2 === 0;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.94)';
        ctx.fillRect(8, 28, 304, 148);
        ctx.strokeStyle = accent;
        ctx.strokeRect(8, 28, 304, 148);

        // The highlighted one, large
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, this.inputName, 52, 41, 80);
        drawFrontFigure(ctx, look, 52, 140, { bob: Math.floor(this.timer * 2) % 2 });
        ctx.fillStyle = accent;
        drawText(ctx, look.name, 52, 158);

        // All sixteen; taken ones are dark and carry the owner's number
        const { x: left, w, h } = FIGURE_CELL;
        [MEN, WOMEN].forEach((row, r) => {
            row.forEach((candidate, c) => {
                const index = r * FIGURES_PER_ROW + c;
                const x = left + c * w;
                const y = FIGURE_CELL.rows[r];
                const owner = this.lookOwner(index);

                ctx.save();
                ctx.beginPath();
                ctx.rect(x + 1, y, w - 2, h);
                ctx.clip();
                drawFrontFigure(ctx, candidate, x + 13, y + 79); // head and chest
                ctx.restore();

                if (owner >= 0) {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
                    ctx.fillRect(x, y, w, h);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.font = 'bold 8px monospace';
                    drawText(ctx, `P${owner + 1}`, x + 13, y + 25);
                }
                if (index === this.lookIndex) {
                    ctx.strokeStyle = blink ? '#FFFFFF' : accent;
                    ctx.strokeRect(x, y - 1, w, h + 1);
                }
            });
        });

        this.renderFigureStory(ctx, look, accent);
        ctx.textAlign = 'left';
    }

    /** Below the grid: who that is, and what their trick is. */
    renderFigureStory(ctx, look, accent) {
        const x = FIGURE_CELL.x + 4;
        const perk = PERKS[look.perk];
        ctx.textAlign = 'left';
        ctx.fillStyle = '#444444';
        ctx.fillRect(x, 116, 208, 1);

        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        drawText(ctx, perk.name, x, 126);

        ctx.font = '7px monospace';
        ctx.fillStyle = '#DDDDDD';
        STORIES[look.id].forEach((line, i) => drawText(ctx, line, x, 136 + i * 8, 208));

        ctx.fillStyle = this.renderer.atari9BitToRgb([2, 7, 2]);
        drawText(ctx, `+ ${perk.pro}`, x, 164, 208);
        ctx.fillStyle = perk.con ? this.renderer.atari9BitToRgb([7, 3, 2]) : '#888888';
        drawText(ctx, perk.con ? `- ${perk.con}` : 'NO CATCH', x, 173, 208);
    }

    renderSponsorCard(ctx, sponsor, accent) {
        if (!sponsor) return;

        ctx.fillStyle = '#CCCCCC';
        ctx.font = '7px monospace';
        drawText(ctx, `CHALLENGER: ${this.inputName}`, 16, 100);
        ctx.fillStyle = accent;
        drawText(ctx, `SPONSOR ${this.selectedSponsorIndex + 1}/${this.sponsors.length}`, 226, 100);

        const arrowShift = Math.floor(Math.sin(this.timer * 6) * 1.5);
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, '<', 12 - arrowShift, 136);
        drawText(ctx, '>', 298 + arrowShift, 136);

        ctx.fillStyle = '#888888';
        ctx.fillRect(23, 110, 2, 46);
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(22, 108, 4, 2);
        drawWavingFlag(ctx, sponsor, 26, 112, this.timer);

        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, sponsor.name.toUpperCase(), 88, 122);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '8px monospace';
        drawText(ctx, `STYLE: ${sponsor.drink_type.toUpperCase()}`, 88, 135);

        const bpm = sponsor.anthemData?.tempo_bpm || sponsor.chiptune_anthem?.tempo_bpm || 120;
        const section = this.musicPlayer?.getCurrentSection();
        const isChorus = section === 'CHORUS';

        ctx.fillStyle = isChorus ? '#FFDB24' : '#AAAAAA';
        ctx.font = '7px monospace';
        drawText(ctx,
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
        drawText(ctx, mobile ? 'TAP PICK TO LOCK IN!' : 'PRESS SPACE / START TO LOCK IN!', 88, 163);
    }

    renderNextCard(ctx, accent) {
        const canAddMore = this.players.length < this.maxPlayers;

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, this.lastAddedSummary || `${this.players.length} PLAYER(S) READY`, 160, 108);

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
            drawText(ctx, b.label, b.x + Math.floor(b.w / 2), 139);
        });

        ctx.fillStyle = '#888888';
        ctx.font = '7px monospace';
        const mobile = Boolean(this.input?.isMobileMode());
        drawText(ctx,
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
        drawText(ctx, 'DELETE CHALLENGER', 160, 106);

        if (isCancel) {
            ctx.fillStyle = '#00FF00';
            ctx.font = 'bold 9px monospace';
            drawText(ctx, '<  CANCEL (KEEP ALL)  >', 160, 128);
            ctx.fillStyle = '#AAAAAA';
            ctx.font = '7px monospace';
            drawText(ctx, this.input?.isMobileMode() ? 'TAP OK TO RETURN' : 'PRESS SPACE TO RETURN', 160, 149);
        } else if (target) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 9px monospace';
            drawText(ctx, `<  ${this.deleteIndex + 1}. ${target.name}  >`, 160, 128);
            ctx.fillStyle = target.sponsor?.ui_accent || '#FFDB00';
            ctx.font = '7px monospace';
            drawText(ctx, `(${target.sponsor?.name?.toUpperCase() || ''})`, 160, 141);
            ctx.fillStyle = '#FF4949';
            const mobile = Boolean(this.input?.isMobileMode());
            drawText(ctx, mobile ? 'TAP OK TO DELETE | PICK CANCEL' : 'SPACE: DELETE | ESC: CANCEL', 160, 158);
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
        drawText(ctx, this.getBackLabel(), 30, 192);

        const hints = {
            NAME: mobile ? 'TAP LETTERS OR TYPE, THEN OK' : 'TYPE + ENTER  |  ARROWS + SPACE  |  ESC: BACK',
            FIGURE: mobile ? 'TAP A FIGURE, THEN AGAIN OR PICK' : 'ARROWS: CHOOSE  |  SPACE: OK  |  ESC: BACK',
            SPONSOR: mobile ? 'TAP < > TO BROWSE, PICK TO LOCK IN' : 'LEFT/RIGHT: SPONSOR  |  SPACE: OK  |  ESC: BACK',
            DELETE: mobile ? 'TAP A NAME TWICE TO DELETE IT' : 'LEFT/RIGHT: PICK  |  SPACE: OK  |  ESC: BACK',
            NEXT: mobile ? 'TAP A BUTTON OR USE < OK >' : 'LEFT/RIGHT: SELECT  |  SPACE: OK  |  ESC: BACK'
        };
        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        drawText(ctx, hints[this.mode] || '', 188, 192);
        ctx.textAlign = 'left';
    }
}
