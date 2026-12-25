import { drawMiniFlag, drawWavingFlag } from '../shared/Flags.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { drawAura } from '../shared/athlete/quirks.js';
import { LOOKS, MEN, WOMEN, getLook, suggestLook } from '../shared/athlete/looks.js';
import { PERKS } from '../shared/athlete/perks.js';
import { STORIES } from '../shared/athlete/stories.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { painted } from '../render/painted.js';
import { view } from '../render/view.js';
import { drawTeam, seatAt } from './wings.js';
import { backdropOf } from './backdrops/index.js';
import { KEYS, OK_KEY, centreOf, cleanName, keyAt, stepKey, stepRow } from './nameKeyboard.js';

// The figure picker: a row of men and a row of women, indexes as in LOOKS.
const FIGURES_PER_ROW = MEN.length;
const FIGURE_CELL = { x: 96, w: 27, h: 42, rows: [29, 72] };

const GOAL_LABEL = 'HERE FOR:';

// Head and chest of each candidate for the grid, with a row to spare on top for the nodding
const busts = new Map(LOOKS.map((look) => [look, painted(FIGURE_CELL.w - 2, FIGURE_CELL.h + 1, (ctx) => {
    drawFrontFigure(ctx, look, 12, 80);
})]));
const bustOf = (look) => busts.get(look)();

const PHRASE = 16; // beats: after a sponsor's song the lobby's tune goes on with the phrase it was in

// The name field above the on-screen keyboard, and the RENAME area next to the name
const NAME_BOX = { x: 80, y: 32, w: 160, h: 18 };
const RENAME_AREA = { right: 170, top: 88, bottom: 108 };
// The sponsor card: left of ARROW_LEFT a tap goes back one sponsor, the text stands right of the flag
const ARROW_LEFT = 44;
const SPONSOR_TEXT = 134;
// On a phone held sideways there are no buttons beside the picture, so PICK is in it
const PICK_PILL = { x: 264, y: 181, w: 52, h: 16 };

/**
 * Pass-and-Play Lobby Registration Manager (1 to 8 Players)
 * Modes:
 *  - 'FIGURE': Pick one of the 16 figures; nobody can have the same one twice. The player
 *    gets the figure's name
 *  - 'SPONSOR': Cycle 8 parody sponsors with live 9-bit palette swap, waving flag & anthem
 *  - 'NAME': Only via RENAME: physical keyboard, the phone's own, or the QWERTZ keys on screen
 *  - 'NEXT': Action hub -> [+ ADD P<n>], [DEL PLAYER], [START!]
 *  - 'DELETE': Pick any registered player (highlighted red in roster) to remove, or CANCEL
 */
export default class LobbyManager {
    constructor(renderer, synth, musicPlayer, sponsorsData, input, tune = null) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.tune = tune; // the track that plays wherever no sponsor's does
        this.tuneBeat = 0;
        this.sponsors = Array.isArray(sponsorsData) ? sponsorsData : [];
        this.input = input;

        this.players = [];
        this.maxPlayers = 8;
        this.maxNameLen = 10;

        this.isActive = false;
        this.isReadyToStart = false;
        this.wantsTitle = false;
        this.mode = 'FIGURE'; // 'FIGURE' | 'SPONSOR' | 'NAME' | 'NEXT' | 'DELETE'
        this.timer = 0;
        this.actionLock = 0;

        this.customName = null; // set by RENAME; otherwise the figure's name counts
        this.inputName = ''; // what the keyboard is editing
        this.isDefaultName = true; // all of it is selected: typing replaces it
        this.keyIndex = OK_KEY;
        this.keyAim = centreOf(OK_KEY); // the column that up and down try to keep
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
        this.tuneBeat = 0;
        this.playTune();

        if (this.players.length > 0) {
            // Returning from a match: keep existing roster and let user start immediately, add, or delete!
            this.mode = 'NEXT';
            this.nextChoice = 2; // Pre-select START!
            this.lastAddedSummary = `${this.players.length} ${this.players.length === 1 ? 'PLAYER' : 'PLAYERS'} READY`;
            this.input?.setTextEntryMode(false);
        } else {
            this.startRegistration();
        }
        this.syncNameBarVisibility();
    }

    exit() {
        this.isActive = false;
        this.input?.setTextEntryMode(false);
        this.musicPlayer?.stop();
        this.syncNameBarVisibility();
    }

    /** The lobby's own tune: from the top, or from where a sponsor's song took over. */
    playTune() {
        if (!this.tune) {
            this.musicPlayer?.stop();
            return;
        }
        if (this.musicPlayer?.isPlaying && this.musicPlayer.currentTrackId === this.tune.id) return;
        this.musicPlayer?.playTrack(this.tune, 0, { loop: true, startAtBeat: this.tuneBeat });
    }

    /** Before something else plays: keeps the phrase the tune was in. */
    leaveTune() {
        if (!this.musicPlayer?.isPlaying || this.musicPlayer.currentTrackId !== this.tune?.id) return;
        this.tuneBeat = Math.floor(this.musicPlayer.getCurrentBeat() / PHRASE) * PHRASE;
    }

    /** The phone is locked or the tab is away: silence, and the same music again afterwards. */
    setHidden(hidden) {
        if (hidden) {
            this.leaveTune();
            this.musicPlayer?.stop();
        } else if (this.mode === 'SPONSOR' || this.mode === 'NAME') {
            this.playSponsorAudioPreview();
        } else {
            this.playTune();
        }
    }

    /** For everything that moves to the music. */
    get beat() {
        return this.musicPlayer?.isPlaying ? this.musicPlayer.getCurrentBeat() : this.timer * 2;
    }

    /** A new player: first the figure, whose name they take over. */
    startRegistration() {
        this.customName = null;
        this.lookIndex = LOOKS.indexOf(suggestLook(this.players.map((player) => player.look)));
        this.showFigures();
    }

    showFigures() {
        this.mode = 'FIGURE';
        this.actionLock = 0.18;
        this.input?.setTextEntryMode(false);
        this.playTune();
        this.syncNameBarVisibility();
    }

    /** The chosen figure's name, numbered if somebody else already took it for themselves. */
    figureName() {
        const { name } = LOOKS[this.lookIndex];
        let candidate = name;
        for (let n = 2; this.players.some((player) => player.name === candidate); n++) candidate = `${name} ${n}`;
        return candidate;
    }

    get playerName() {
        return this.customName ?? this.figureName();
    }

    /** Only if wanted: another name, typed on the keyboard. */
    startRename() {
        this.mode = 'NAME';
        this.inputName = this.playerName;
        this.isDefaultName = this.customName === null;
        this.keyIndex = OK_KEY;
        this.keyAim = centreOf(OK_KEY);
        this.typing = false;
        this.actionLock = 0.16;
        this.synth.playSelectSFX();
        this.input?.setTextEntryMode(true);
        this.syncNameBarVisibility();
    }

    /** Back to the sponsor. An empty name falls back to the figure's. */
    finishRename(keep = true) {
        if (keep) {
            const typed = this.inputName.trim();
            this.customName = typed && typed !== this.figureName() ? typed : null;
        }
        this.mode = 'SPONSOR';
        this.actionLock = 0.18;
        this.input?.setTextEntryMode(false);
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
        if (this.mode === 'NAME') {
            this.finishRename(false); // the name stays as it was
        } else if (this.mode === 'SPONSOR') {
            this.showFigures();
        } else if (this.mode === 'DELETE') {
            this.mode = 'NEXT';
            this.nextChoice = 1;
        } else if (this.mode === 'FIGURE' && this.players.length > 0) {
            this.mode = 'NEXT';
            this.nextChoice = 2;
            this.playTune();
        } else {
            this.exit();
            this.wantsTitle = true;
            return;
        }
        this.syncNameBarVisibility();
    }

    getBackLabel() {
        const leavesLobby = this.mode === 'NEXT' || (this.mode === 'FIGURE' && this.players.length === 0);
        return leavesLobby ? '< TITLE' : '< BACK';
    }

    startDeleteMode() {
        if (this.players.length === 0) return;
        this.mode = 'DELETE';
        this.deleteIndex = 0;
        this.actionLock = 0.18;
        this.playTune();
        this.input?.setTextEntryMode(false);
        this.syncNameBarVisibility();
    }

    confirmPlayer() {
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        if (!sponsor) return;

        this.synth.playConfirmSFX();
        const added = {
            id: `p${Date.now()}_${this.players.length + 1}`,
            name: this.playerName,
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
        this.playTune();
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
            const cleaned = cleanName(this.nameBarInput.value, this.maxNameLen);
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
                this.finishRename();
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
                this.finishRename();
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

    showsPick() {
        return view.thumbs && (this.mode === 'FIGURE' || this.mode === 'SPONSOR');
    }

    handleCanvasTap(vx, vy) {
        if (!this.isActive || this.actionLock > 0) return true;

        // "< BACK" pill, bottom left
        if (vx <= 58 && vy >= 178) {
            this.goBack();
            return true;
        }

        if (this.showsPick() && vx >= PICK_PILL.x - 4 && vy >= 178) {
            if (this.mode === 'FIGURE') this.confirmLook();
            else this.confirmPlayer();
            return true;
        }

        if (this.mode === 'NAME') {
            // Tap on the Name Box -> open native smartphone keyboard immediately!
            const { x, y, w, h } = NAME_BOX;
            if (vx >= x && vx <= x + w && vy >= y && vy <= y + h) {
                this.nameBarInput?.focus();
                return true;
            }
            const index = keyAt(vx, vy);
            if (index >= 0) {
                this.keyIndex = index;
                this.keyAim = centreOf(index);
                this.typing = false;
                this.pressKey();
            }
            return true;
        }

        if (this.mode === 'FIGURE') return this.handleFigureTap(vx, vy);

        if (this.mode === 'SPONSOR') {
            if (vx <= RENAME_AREA.right && vy >= RENAME_AREA.top && vy < RENAME_AREA.bottom) {
                this.startRename();
                return true;
            }
            if (vy >= 88 && vy <= 172) {
                if (vx < ARROW_LEFT) {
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
                    this.startRegistration();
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
            const seat = seatAt(vx, vy); // or on the figure beside the stage
            for (let slot = 0; slot < this.players.length; slot++) {
                const col = slot < 4 ? 0 : 1;
                const row = slot % 4;
                const px = col === 0 ? 14 : 164;
                const py = 47 + row * 10;
                if (slot === seat || (vx >= px - 2 && vx <= px + 142 && vy >= py - 8 && vy <= py + 2)) {
                    if (this.deleteIndex === slot) {
                        const [removed] = this.players.splice(slot, 1);
                        this.synth.playErrorSFX();
                        if (this.players.length === 0) {
                            this.lastAddedSummary = '';
                            this.startRegistration();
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
            if (seat < 0 && vy >= 94 && vy <= 170) {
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
            const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
            if (e.key === 'Backspace') {
                e.preventDefault();
                this.typing = true;
                this.deleteChar();
            } else if (e.key === 'Enter') {
                e.preventDefault();
                this.synth.playConfirmSFX();
                this.finishRename();
            } else if (arrows[e.key]) {
                e.preventDefault();
                const [dx, dy] = arrows[e.key];
                if (dx) this.moveKey(dx);
                else this.moveKeyRow(dy);
            } else if (e.key === ' ') {
                // While typing it is a space; after steering the keys it presses one.
                e.preventDefault();
                if (this.typing) this.appendChar(' ');
                else this.pressKey();
            } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
                const char = cleanName(e.key, 1);
                if (char) {
                    this.typing = true;
                    this.appendChar(char);
                }
            }
            return;
        }

        if (this.mode === 'SPONSOR' && e.key === 'ArrowUp' && this.actionLock <= 0) {
            e.preventDefault();
            this.startRename();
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
            this.syncNameField();
            this.synth.playSelectSFX();
        }
    }

    deleteChar() {
        this.isDefaultName = false;
        this.inputName = this.inputName.slice(0, -1);
        this.syncNameField();
        this.synth.playSelectSFX();
    }

    /** The keys on screen keep the phone's name field in step, should it be open. */
    syncNameField() {
        if (this.nameBarInput) this.nameBarInput.value = this.inputName;
    }

    moveKey(delta) {
        this.keyIndex = stepKey(this.keyIndex, delta);
        this.keyAim = centreOf(this.keyIndex);
        this.typing = false;
        this.synth.playSelectSFX();
    }

    moveKeyRow(delta) {
        this.keyIndex = stepRow(this.keyIndex, delta, this.keyAim);
        this.typing = false;
        this.synth.playSelectSFX();
    }

    pressKey() {
        const { key } = KEYS[this.keyIndex];
        if (key === 'OK') {
            this.synth.playConfirmSFX();
            this.finishRename();
        } else if (key === 'DEL') {
            this.deleteChar();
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
            if (input.isJustPressed('BUTTON_A')) this.moveKey(-1);
            if (input.isJustPressed('BUTTON_B')) this.moveKey(1);
            if (input.isJustPressed('UP')) this.moveKeyRow(-1);
            if (input.isJustPressed('DOWN')) this.moveKeyRow(1);
            if (input.isJustPressed('START')) this.pressKey();
            return;
        }

        if (this.mode === 'FIGURE') {
            if (input.isJustPressed('BUTTON_A')) this.stepLook(-1);
            else if (input.isJustPressed('BUTTON_B')) this.stepLook(1);
            else if (input.isJustPressed('UP') || input.isJustPressed('DOWN')) this.switchLookRow();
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
            } else if (input.isJustPressed('UP')) {
                this.startRename();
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
                    this.startRegistration();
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
                        this.startRegistration();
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
            this.leaveTune();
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

        drawTeam(ctx, {
            players: this.players,
            bust: (player) => bustOf(getLook(player.look)),
            beat: Math.floor(this.beat),
            time: this.timer,
            marked: this.mode === 'DELETE' ? this.deleteIndex : -1
        });

        // 2. Figure picker and keyboard need the whole screen
        if (this.mode === 'FIGURE' || this.mode === 'NAME') {
            const picking = this.mode === 'FIGURE';
            this.renderer.renderStatusHeader(picking ? 'CHOOSE YOUR FIGURE' : 'CHANGE NAME', `PLAYER ${this.players.length + 1}`);
            if (picking) this.renderFigureCard(ctx, accent);
            else this.renderNameCard(ctx, accent);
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

        if (this.mode === 'SPONSOR') {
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
        ctx.fillStyle = 'rgba(0, 0, 0, 0.94)';
        ctx.fillRect(8, 28, 304, 148);
        ctx.strokeStyle = accent;
        ctx.strokeRect(8, 28, 304, 148);

        // The name field with the figure's face
        const { x, y, w, h } = NAME_BOX;
        ctx.fillStyle = '#111111';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(x, y, w, h);
        drawPortrait(ctx, LOOKS[this.lookIndex], x + 5, y + 5);

        ctx.textAlign = 'left';
        ctx.font = 'bold 8px monospace';
        const left = x + 22;
        const width = textWidth(this.inputName, ctx.font);
        const selected = this.isDefaultName && width > 0;
        if (selected) { // typing replaces it
            ctx.fillStyle = accent;
            ctx.fillRect(left - 2, y + 4, width + 4, 11);
        }
        ctx.fillStyle = selected ? '#000000' : '#FFFFFF';
        drawText(ctx, this.inputName, left, y + 13);
        if (!selected && this.inputName.length < this.maxNameLen && Math.floor(this.timer * 3) % 2 === 0) {
            ctx.fillStyle = '#FFFFFF';
            drawText(ctx, '_', left + width + (width ? 1 : 0), y + 13);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '7px monospace';
        const mobile = Boolean(this.input?.isMobileMode());
        drawText(ctx, mobile ? 'TAP THE NAME FOR YOUR PHONE KEYBOARD' : 'TYPE, OR PICK KEYS WITH THE ARROWS', 160, 58);

        ctx.font = 'bold 8px monospace';
        KEYS.forEach((cell, i) => {
            const ok = cell.key === 'OK';
            const selectedKey = i === this.keyIndex;
            ctx.fillStyle = selectedKey ? accent : ok ? '#004900' : '#222222';
            ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
            ctx.fillStyle = selectedKey ? '#000000' : ok ? '#00FF00' : '#CCCCCC';
            drawText(ctx, cell.key === ' ' ? 'SPACE' : cell.key, centreOf(i), cell.y + 14);
        });
        ctx.textAlign = 'left';
    }

    renderFigureCard(ctx, accent) {
        const look = LOOKS[this.lookIndex];
        const blink = Math.floor(this.timer * 4) % 2 === 0;
        const beat = Math.floor(this.beat);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.94)';
        ctx.fillRect(8, 28, 304, 148);
        ctx.strokeStyle = accent;
        ctx.strokeRect(8, 28, 304, 148);

        // Dark blue behind the figures: their outlines and black hats need something to stand out from
        ctx.fillStyle = this.renderer.atari9BitToRgb([1, 1, 3]);
        ctx.fillRect(FIGURE_CELL.x, FIGURE_CELL.rows[0], FIGURE_CELL.w * FIGURES_PER_ROW - 1, FIGURE_CELL.rows[1] + FIGURE_CELL.h - FIGURE_CELL.rows[0]);

        // The highlighted one, large, and where they come from; it moves twice per beat
        const home = backdropOf(look.id, Math.floor(this.beat * 2));
        if (home) ctx.drawImage(home, 10, 30);
        else ctx.fillRect(10, 30, 84, 118);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        if (this.playerName !== look.name) {
            const width = Math.min(80, textWidth(this.playerName, ctx.font));
            ctx.fillStyle = '#000000';
            ctx.fillRect(50 - Math.ceil(width / 2), 32, width + 4, 12);
            ctx.fillStyle = '#FFFFFF';
            drawText(ctx, this.playerName, 52, 41, 80);
        }
        drawFrontFigure(ctx, look, 52, 140, { bob: beat % 2, time: this.timer });
        drawAura(ctx, look, 52, 140, this.timer);
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = accent;
        drawText(ctx, look.name, 52, 158);
        ctx.font = '6px monospace';
        ctx.fillStyle = '#DDDDDD';
        drawText(ctx, STORIES[look.id].job, 52, 168);

        // All sixteen; taken ones are dark and carry the owner's number
        const { x: left, w, h } = FIGURE_CELL;
        [MEN, WOMEN].forEach((row, r) => {
            row.forEach((candidate, c) => {
                const index = r * FIGURES_PER_ROW + c;
                const x = left + c * w;
                const y = FIGURE_CELL.rows[r];
                const owner = this.lookOwner(index);

                const nod = owner < 0 ? (beat + r + c) % 2 : 0; // whoever is still free cannot sit still
                ctx.drawImage(bustOf(candidate), 0, 1 - nod, w - 2, h, x + 1, y, w - 2, h);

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
        drawText(ctx, perk.name, x, 125);

        const { tale, goal } = STORIES[look.id];
        ctx.font = '7px monospace';
        ctx.fillStyle = '#DDDDDD';
        tale.forEach((line, i) => drawText(ctx, line, x, 133 + i * 7));
        ctx.fillStyle = accent;
        drawText(ctx, GOAL_LABEL, x, 156);
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, goal, x + textWidth(GOAL_LABEL, 7) + 4, 156);

        ctx.fillStyle = this.renderer.atari9BitToRgb([2, 7, 2]);
        drawText(ctx, `+ ${perk.pro}`, x, 165, 208);
        ctx.fillStyle = perk.con ? this.renderer.atari9BitToRgb([7, 3, 2]) : '#888888';
        drawText(ctx, perk.con ? `- ${perk.con}` : 'NO CATCH', x, 173, 208);
    }

    renderSponsorCard(ctx, sponsor, accent) {
        if (!sponsor) return;

        // Who this is; the name can be changed here if wanted
        drawPortrait(ctx, LOOKS[this.lookIndex], 16, 92);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        const name = this.playerName;
        drawText(ctx, name, 29, 100);
        const chip = 29 + textWidth(name, ctx.font) + 7;
        ctx.fillStyle = '#222222';
        ctx.fillRect(chip, 92, 33, 11);
        ctx.strokeStyle = accent;
        ctx.strokeRect(chip, 92, 33, 11);
        ctx.fillStyle = accent;
        ctx.font = '7px monospace';
        drawText(ctx, 'RENAME', chip + 5, 100);
        drawText(ctx, `SPONSOR ${this.selectedSponsorIndex + 1}/${this.sponsors.length}`, 226, 100);

        const arrowShift = Math.floor(Math.sin(this.timer * 6) * 1.5);
        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, '<', 12 - arrowShift, 136);
        drawText(ctx, '>', 298 + arrowShift, 136);

        ctx.fillStyle = '#888888';
        ctx.fillRect(24, 109, 2, 62);
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(23, 107, 4, 3);
        drawWavingFlag(ctx, sponsor, 27, 112, this.timer, 2);

        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, sponsor.name.toUpperCase(), SPONSOR_TEXT, 122);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '8px monospace';
        drawText(ctx, `STYLE: ${sponsor.drink_type.toUpperCase()}`, SPONSOR_TEXT, 135, 160);

        const bpm = sponsor.anthemData?.tempo_bpm || sponsor.chiptune_anthem?.tempo_bpm || 120;
        const section = this.musicPlayer?.getCurrentSection();
        const isChorus = section === 'CHORUS';

        ctx.fillStyle = isChorus ? '#FFDB24' : '#AAAAAA';
        ctx.font = '7px monospace';
        drawText(ctx,
            section ? `${section} ${bpm}BPM` : `ANTHEM: ${bpm} BPM`,
            SPONSOR_TEXT,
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
            ctx.fillRect(240 + i * 5, 150 - h, 4, h);
        }

        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        const mobile = Boolean(this.input?.isMobileMode());
        drawText(ctx, mobile ? 'TAP PICK TO LOCK IN!' : 'PRESS SPACE / START TO LOCK IN!', SPONSOR_TEXT, 163);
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
            drawText(ctx, this.input?.isMobileMode() ? (view.thumbs ? 'TAP HERE TO RETURN' : 'TAP OK TO RETURN') : 'PRESS SPACE TO RETURN', 160, 149);
        } else if (target) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 9px monospace';
            drawText(ctx, `<  ${this.deleteIndex + 1}. ${target.name}  >`, 160, 128);
            ctx.fillStyle = target.sponsor?.ui_accent || '#FFDB00';
            ctx.font = '7px monospace';
            drawText(ctx, `(${target.sponsor?.name?.toUpperCase() || ''})`, 160, 141);
            ctx.fillStyle = '#FF4949';
            const mobile = Boolean(this.input?.isMobileMode());
            const touch = view.thumbs ? 'TAP THE NAME AGAIN: DELETE  |  TAP HERE: KEEP' : 'TAP OK TO DELETE | PICK CANCEL';
            drawText(ctx, mobile ? touch : 'SPACE: DELETE | ESC: CANCEL', 160, 158);
        }
        ctx.textAlign = 'left';
    }

    renderFooter(ctx) {
        const mobile = Boolean(this.input?.isMobileMode());

        ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
        ctx.fillRect(view.left, 178, view.width, 22);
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
            FIGURE: mobile ? 'TAP A FIGURE, THEN PICK' : 'ARROWS: CHOOSE  |  SPACE: OK  |  ESC: BACK',
            SPONSOR: mobile ? 'TAP < > TO BROWSE, THEN PICK' : 'LEFT/RIGHT: SPONSOR | UP: RENAME | SPACE: OK | ESC: BACK',
            DELETE: mobile ? 'TAP A NAME TWICE TO DELETE IT' : 'LEFT/RIGHT: PICK  |  SPACE: OK  |  ESC: BACK',
            NEXT: mobile ? (view.thumbs ? 'ROOM FOR UP TO 8 AT THE TABLE' : 'TAP A BUTTON OR USE < OK >') : 'LEFT/RIGHT: SELECT  |  SPACE: OK  |  ESC: BACK'
        };
        const pick = this.showsPick();
        if (pick) {
            const { x, y, w, h } = PICK_PILL;
            ctx.fillStyle = '#002400';
            ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = '#00DB24';
            ctx.strokeRect(x, y, w, h);
            ctx.fillStyle = '#00FF00';
            drawText(ctx, 'PICK >', x + w / 2, y + 11);
        }
        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        drawText(ctx, hints[this.mode] || '', pick ? 160 : 188, 192);
        ctx.textAlign = 'left';
    }
}
