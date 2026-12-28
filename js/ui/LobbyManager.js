import { inLight } from '../render/light.js';
import { rgb } from '../render/palette.js';
import { drawWavingFlag } from '../shared/Flags.js';
import { shouldersUp } from '../shared/athlete/builds.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { drawAura } from '../shared/athlete/quirks.js';
import { LOOKS, MEN, getLook, suggestLook } from '../shared/athlete/looks.js';
import { PERKS } from '../shared/athlete/perks.js';
import { STORIES } from '../shared/athlete/stories.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { painted } from '../render/painted.js';
import { view } from '../render/view.js';
import { box as fill, chalkDust, chalkLine, drawShelf, drawShelfHint, drawSign, drawWall } from '../render/woodwork.js';
import { board } from '../shared/Hud.js';
import { FULL_BENCH, NOBODY_GOES, REMARKS, WELCOME_BACK, WHO_GOES, gone } from '../shared/inn/clerk.js';
import { playStamp, playStrike } from '../shared/inn/sounds.js';
import { FADED, INK, drawNote } from '../shared/inn/paper.js';
import { drawTeam, seatAt } from './wings.js';
import { backdropOf } from './backdrops/index.js';
import { KEYS, OK_KEY, centreOf, cleanName, keyAt, stepKey, stepRow } from './nameKeyboard.js';
import { drawChoices, drawMats, drawOffice, drawRoster, slotAt } from './signUpDesk.js';

// The figure picker: a row of men and a row of women, indexes as in LOOKS.
const FIGURES_PER_ROW = MEN.length;
const FIGURE_CELL = { x: 95, w: 26, h: 42, rows: [34, 75] };
const PHOTO = { dx: 1, w: 23, h: 38 }; // of a cell: a photograph with its white edge

const GOAL_LABEL = 'HERE FOR:';

// Everybody hangs on the wall of the clubhouse: head and shoulders, all shoulders at the same height, so that sixteen
// of them make a row and not a crowd. Whose hat is too high for that moves down until it fits.
const HEADROOM = 40;
const WAIST = 47;    // px from there to the ground, for somebody of ordinary size
const portraits = (w, h, shoulders, light = null) => new Map(LOOKS.map((look) => [look, painted(w, h, (ctx) => {
    const sheet = document.createElement('canvas');
    [sheet.width, sheet.height] = [w, h + HEADROOM];
    const paper = sheet.getContext('2d');
    inLight(paper, light, () => drawFrontFigure(paper, look, w >> 1, HEADROOM + shoulders + WAIST + shouldersUp(look)));
    const { data } = paper.getImageData(0, 0, w, h + HEADROOM);
    const top = Math.floor(data.findIndex((value, at) => at % 4 === 3 && value > 0) / 4 / w);
    ctx.drawImage(sheet, 0, Math.max(0, HEADROOM + 1 - top) - HEADROOM);
})]));
const inColour = portraits(PHOTO.w - 2, PHOTO.h - 2, 32);
const inBrown = portraits(PHOTO.w - 2, PHOTO.h - 2, 32, 'photo');
const busts = portraits(25, 43, 31); // for the seats of the team
const bustOf = (look) => busts.get(look)();

const PHRASE = { '6/8': 24 }; // beats, else 16: after a sponsor's song the lobby's tune goes on with the phrase it was in
const PULSE = { '6/8': 1.5 }; // beats, else 1: to that they nod

// The name field above the on-screen keyboard, and the RENAME area next to the name
const NAME_BOX = { x: 80, y: 32, w: 160, h: 18 };
const RENAME_AREA = { right: 170, top: 88, bottom: 108 };
// The sponsor card: left of ARROW_LEFT a tap goes back one sponsor, the text stands right of the flag
const ARROW_LEFT = 44;
const SPONSOR_TEXT = 134;
// On a phone held sideways there are no buttons beside the picture, so PICK is in it
const PICK_PILL = { x: 264, y: 181, w: 52, h: 16 };
const BACK_PILL = { x: 4, y: 181, w: 52, h: 16 };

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
        this.remark = '';          // what Frau Huber has to say
        this.remarkAt = 0;
        this.stampedAt = null;     // when her stamp came down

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
            this.stampedAt = null;
            this.comment(WELCOME_BACK);
            this.input?.setTextEntryMode(false);
        } else {
            this.startRegistration();
        }
        this.syncNameBarVisibility();
    }

    /** Frau Huber says something, one letter after the other. */
    comment(text) {
        this.remark = text;
        this.remarkAt = this.timer;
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
        const phrase = PHRASE[this.tune.meter] ?? 16;
        this.tuneBeat = Math.floor(this.musicPlayer.getCurrentBeat() / phrase) * phrase;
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
        const pulse = this.musicPlayer?.currentTrackId === this.tune?.id ? PULSE[this.tune?.meter] ?? 1 : 1;
        return this.musicPlayer?.isPlaying ? this.musicPlayer.getCurrentBeat() / pulse : this.timer * 2;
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
        this.stampedAt = null;
        this.comment(WHO_GOES);
        this.actionLock = 0.18;
        this.playTune();
        this.input?.setTextEntryMode(false);
        this.syncNameBarVisibility();
    }

    /** Out of the book. If nobody is left it begins again with an empty page. */
    crossOut(slot) {
        const [removed] = this.players.splice(slot, 1);
        playStrike(this.synth);
        if (this.players.length === 0) {
            this.lastAddedSummary = '';
            this.startRegistration();
            return;
        }
        this.lastAddedSummary = `${removed.name} IS OUT`;
        this.comment(gone(removed.name));
        this.mode = 'NEXT';
        this.nextChoice = 2; // START!
        this.actionLock = 0.2;
        this.syncNameBarVisibility();
    }

    keepAll() {
        this.synth.playSelectSFX();
        this.comment(NOBODY_GOES);
        this.mode = 'NEXT';
        this.nextChoice = 1;
        this.actionLock = 0.16;
        this.syncNameBarVisibility();
    }

    confirmPlayer() {
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        if (!sponsor) return;

        playStamp(this.synth, 0.16);
        const added = {
            id: `p${Date.now()}_${this.players.length + 1}`,
            name: this.playerName,
            sponsor,
            look: LOOKS[this.lookIndex].id,
            promille: 0.0
        };
        this.players.push(added);

        this.lastAddedSummary = `${added.name} FOR ${sponsor.name.toUpperCase()}`;
        this.stampedAt = this.timer;
        this.comment(this.players.length < this.maxPlayers ? REMARKS[added.look] : FULL_BENCH);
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
            // A name in the book, or the figure beside the stage: the second tap crosses it out
            const seat = seatAt(vx, vy);
            const slot = seat >= 0 ? seat : slotAt(vx, vy);
            if (slot >= 0 && slot < this.players.length) {
                if (this.deleteIndex === slot) {
                    this.crossOut(slot);
                } else {
                    this.deleteIndex = slot;
                    this.synth.playSelectSFX();
                }
            } else if (seat < 0 && vy >= 94 && vy <= 170) {
                this.keepAll();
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
                if (this.deleteIndex === this.players.length) this.keepAll();
                else this.crossOut(this.deleteIndex);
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

    // --- Drawing ----------------------------------------------------------------

    render() {
        const { ctx } = this.renderer;
        const sponsor = this.sponsors[this.selectedSponsorIndex];
        const accent = sponsor?.ui_accent || '#FFDB00';

        drawWall(ctx);
        drawTeam(ctx, {
            players: this.players,
            bust: (player) => bustOf(getLook(player.look)),
            beat: Math.floor(this.beat),
            time: this.timer,
            marked: this.mode === 'DELETE' ? this.deleteIndex : -1
        });

        const turn = `PLAYER ${this.players.length + 1}`;
        if (this.mode === 'FIGURE') {
            this.renderer.renderStatusHeader('WHO ARE YOU?', turn);
            this.renderFigureCard(ctx, accent);
        } else if (this.mode === 'NAME') {
            this.renderer.renderStatusHeader('AND YOUR NAME IS?', turn);
            this.renderNameCard(ctx, accent);
        } else {
            this.renderer.renderStatusHeader('SIGN-UP DESK', `SEATS TAKEN: ${this.players.length}/${this.maxPlayers}`);
            drawRoster(ctx, {
                players: this.players,
                time: this.timer,
                marked: this.mode === 'DELETE' ? this.deleteIndex : -1,
                stamped: this.stampedAt === null ? null : this.timer - this.stampedAt
            });
            if (this.mode === 'SPONSOR') this.renderSponsorCard(ctx, sponsor, accent);
            else if (this.mode === 'DELETE') this.renderDeleteCard(ctx);
            else this.renderNextCard(ctx);
        }
        this.renderFooter(ctx);
    }

    get mobile() {
        return Boolean(this.input?.isMobileMode());
    }

    /** A strip of paper for the name, and beer mats for the letters. */
    renderNameCard(ctx, accent) {
        const { x, y, w, h } = NAME_BOX;
        drawNote(ctx, x, y, w, h, { pin: false });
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
        ctx.fillStyle = selected ? '#000000' : INK;
        drawText(ctx, this.inputName, left, y + 13);
        ctx.fillStyle = FADED;
        for (let dx = 0; dx < 116; dx += 3) ctx.fillRect(left + dx, y + 15, 2, 1); // the dotted line
        if (!selected && this.inputName.length < this.maxNameLen && Math.floor(this.timer * 3) % 2 === 0) {
            fill(ctx, INK, left + width + (width ? 2 : 0), y + 6, 1, 8);
        }
        drawShelfHint(ctx, this.mobile ? 'TAP THE PAPER FOR YOUR PHONE KEYBOARD' : 'TYPE, OR PICK BEER MATS WITH THE ARROWS', 160, 58);
        drawMats(ctx, this.keyIndex);
        ctx.textAlign = 'left';
    }

    renderFigureCard(ctx, accent) {
        const look = LOOKS[this.lookIndex];
        const beat = Math.floor(this.beat);

        board(ctx, 11, 31, 298, 143);

        // The highlighted one, large, and where they come from; it moves twice per beat
        const home = backdropOf(look.id, Math.floor(this.beat * 2));
        if (home) ctx.drawImage(home, 10, 30);
        else fill(ctx, [1, 1, 3], 10, 30, 84, 118);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        if (this.playerName !== look.name) {
            const width = Math.min(80, textWidth(this.playerName, ctx.font));
            fill(ctx, '#000000', 50 - Math.ceil(width / 2), 32, width + 4, 12);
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

        this.renderPhotoWall(ctx, beat);
        this.renderFigureStory(ctx, look, accent);
        ctx.textAlign = 'left';
    }

    /**
     * All sixteen, brown and still; whoever is taken hangs the wrong way round, with the owner's number on the back.
     * Only the one it is about has colours, a golden frame, and nods.
     */
    renderPhotoWall(ctx, beat) {
        const { x: left, w: cell, rows } = FIGURE_CELL;
        const { dx, w, h } = PHOTO;
        const hang = (index, chosen) => {
            const [x, y] = [left + dx + (index % FIGURES_PER_ROW) * cell, rows[Math.floor(index / FIGURES_PER_ROW)]];
            const owner = this.lookOwner(index);
            if (chosen) {
                fill(ctx, '#000000', x - 4, y - 4, w + 8, h + 8);
                fill(ctx, Math.floor(this.timer * 4) % 2 ? [7, 7, 4] : [7, 5, 0], x - 3, y - 3, w + 6, h + 6);
                fill(ctx, [4, 2, 0], x - 1, y - 1, w + 2, h + 2);
            }
            if (owner >= 0) { // the back of it: paper, two corners of glue, a number
                fill(ctx, [4, 4, 3], x, y, w, h);
                fill(ctx, [3, 3, 2], x, y + h - 1, w, 1);
                for (const [cx, cy] of [[1, 1], [w - 4, 1], [1, h - 4], [w - 4, h - 4]]) fill(ctx, [3, 3, 2], x + cx, y + cy, 3, 3);
                ctx.textAlign = 'center';
                ctx.font = 'bold 8px monospace';
                ctx.fillStyle = INK;
                drawText(ctx, `P${owner + 1}`, x + (w >> 1) + 1, y + 23);
                return;
            }
            fill(ctx, chosen ? [1, 1, 4] : [7, 7, 5], x, y, w, h);
            if (!chosen) fill(ctx, [4, 3, 2], x + 1, y + 1, w - 2, h - 2);
            const nod = chosen ? beat % 2 : 0;
            ctx.drawImage((chosen ? inColour : inBrown).get(LOOKS[index])(), 0, nod, w - 2, h - 2 - nod, x + 1, y + 1, w - 2, h - 2 - nod);
        };
        LOOKS.forEach((_, index) => { if (index !== this.lookIndex) hang(index, false); });
        hang(this.lookIndex, true); // in front of its neighbours
    }

    /** Below the wall: first who that is, then, below a line of chalk, what it means for the game. */
    renderFigureStory(ctx, look, accent) {
        const x = FIGURE_CELL.x + 4;
        const perk = PERKS[look.perk];
        const { tale, goal } = STORIES[look.id];
        ctx.textAlign = 'left';
        ctx.font = '7px monospace';
        ctx.fillStyle = '#BBBBBB';
        tale.forEach((line, i) => drawText(ctx, line, x, 123 + i * 7));
        ctx.fillStyle = accent;
        drawText(ctx, GOAL_LABEL, x, 145);
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, goal, x + textWidth(GOAL_LABEL, 7) + 4, 145);
        chalkLine(ctx, x, 147, 206);

        ctx.fillStyle = accent;
        ctx.font = 'bold 8px monospace';
        drawText(ctx, perk.name, x, 158);
        ctx.font = '7px monospace';
        ctx.fillStyle = rgb([2, 7, 2]);
        drawText(ctx, `+ ${perk.pro}`, x, 166, 208);
        ctx.fillStyle = perk.con ? rgb([7, 3, 2]) : '#888888';
        drawText(ctx, perk.con ? `- ${perk.con}` : 'NO CATCH', x, 173, 208);
    }

    renderSponsorCard(ctx, sponsor, accent) {
        if (!sponsor) return;
        board(ctx, 11, 91, 298, 78);
        chalkDust(ctx, 11, 91, 298, 78);

        // Who this is; the name can be changed here if wanted
        drawPortrait(ctx, LOOKS[this.lookIndex], 16, 92);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        const name = this.playerName;
        drawText(ctx, name, 29, 100);
        const chip = 29 + textWidth(name, ctx.font) + 7;
        drawSign(ctx, { x: chip, y: 92, w: 35, h: 11 }, 'RENAME', { font: '7px monospace', base: 8 });
        ctx.fillStyle = accent;
        ctx.font = '7px monospace';
        drawText(ctx, `WHO PAYS? ${this.selectedSponsorIndex + 1}/${this.sponsors.length}`, 240, 100);

        const arrowShift = Math.floor(Math.sin(this.timer * 6) * 1.5);
        ctx.font = 'bold 10px monospace';
        drawText(ctx, '<', 13 - arrowShift, 136);
        drawText(ctx, '>', 298 + arrowShift, 136);

        fill(ctx, '#888888', 24, 109, 2, 60);
        fill(ctx, '#FFDB00', 23, 107, 4, 3);
        drawWavingFlag(ctx, sponsor, 27, 112, this.timer, 2);

        ctx.fillStyle = accent;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, sponsor.name.toUpperCase(), SPONSOR_TEXT, 122);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '8px monospace';
        drawText(ctx, `POURS: ${sponsor.drink_type.toUpperCase()}`, SPONSOR_TEXT, 135, 160);
        this.renderAnthem(ctx, sponsor, accent);

        ctx.fillStyle = rgb([7, 6, 4]);
        ctx.font = '7px monospace';
        drawText(ctx, this.mobile ? 'TAP PICK TO SIGN!' : 'PRESS SPACE / START TO SIGN!', SPONSOR_TEXT, 163);
    }

    /** Which part of the song is on, and how loud it is. */
    renderAnthem(ctx, sponsor, accent) {
        const bpm = sponsor.anthemData?.tempo_bpm || sponsor.chiptune_anthem?.tempo_bpm || 120;
        const section = this.musicPlayer?.getCurrentSection();
        const isChorus = section === 'CHORUS';
        ctx.fillStyle = isChorus ? '#FFDB24' : '#AAAAAA';
        ctx.font = '7px monospace';
        drawText(ctx, section ? `${section} ${bpm}BPM` : `ANTHEM: ${bpm} BPM`, SPONSOR_TEXT, 148);

        const isPlaying = this.musicPlayer?.isPlaying && !this.musicPlayer?.isMuted?.();
        const freqData = isPlaying ? this.synth?.getFrequencyData?.() : null;
        const maxBar = isChorus ? 13 : 10;
        for (let i = 0; i < 8; i++) { // eight bars across bass, middle and treble
            let h = 2;
            if (freqData && freqData.length >= 16) {
                h = 2 + Math.floor(((freqData[i * 2] + freqData[i * 2 + 1]) / 510) * maxBar);
            } else if (isPlaying) {
                h = 2 + Math.floor(Math.abs(Math.sin(this.timer * (11 + i * 2.1) + i)) * (maxBar - 2));
            }
            fill(ctx, isChorus ? (i % 2 ? accent : '#FFDB24') : (i % 2 ? '#FFFFFF' : accent), 240 + i * 5, 150 - h, 4, h);
        }
    }

    /** What the desk shows in either mode. */
    renderOffice(ctx, headline, extra = {}) {
        drawOffice(ctx, {
            time: this.timer,
            headline,
            said: this.remark,
            since: this.timer - this.remarkAt,
            stamped: this.stampedAt === null ? null : this.timer - this.stampedAt,
            ...extra
        });
    }

    renderNextCard(ctx) {
        const canAddMore = this.players.length < this.maxPlayers;
        this.renderOffice(ctx, this.lastAddedSummary || `${this.players.length} PLAYER${this.players.length === 1 ? '' : 'S'} READY`, { look: 1 - this.nextChoice === 1 ? 0 : 1 });
        drawChoices(ctx, [
            { x: 16, w: 88, label: canAddMore ? `+ ADD P${this.players.length + 1}` : `FULL (${this.maxPlayers})`, kind: canAddMore ? 'plain' : 'off' },
            { x: 116, w: 88, label: 'CROSS OUT', kind: 'bad' },
            { x: 216, w: 88, label: 'START!', kind: 'go' }
        ], this.nextChoice);
        drawShelfHint(ctx, this.mobile ? 'TAP A BOARD TO ADD, CROSS OUT OR START' : 'SPACE TO START, ADD OR CROSS OUT A NAME', 160, 163);
    }

    renderDeleteCard(ctx) {
        const isCancel = this.deleteIndex === this.players.length;
        const target = this.players[this.deleteIndex];
        this.renderOffice(ctx, isCancel || !target ? 'NOBODY' : `CROSS OUT ${target.name}?`, { cross: true });

        const { mobile } = this;
        const name = isCancel || !target ? '<  KEEP EVERYBODY  >' : `<  ${this.deleteIndex + 1}. ${target.name}  >`;
        drawSign(ctx, { x: 60, y: 126, w: 200, h: 22 }, name, { kind: isCancel ? 'go' : 'bad', hot: true, font: 'bold 8px monospace', base: 15 });
        const back = mobile ? (view.thumbs ? 'TAP HERE TO KEEP THEM ALL' : 'TAP OK TO KEEP THEM ALL') : 'PRESS SPACE TO KEEP THEM ALL';
        const out = mobile ? (view.thumbs ? 'TAP THE NAME AGAIN: OUT  |  TAP HERE: KEEP' : 'TAP OK: OUT  |  OR PICK KEEP') : 'SPACE: OUT  |  ESC: KEEP';
        drawShelfHint(ctx, isCancel ? back : out, 160, 163);
    }

    renderFooter(ctx) {
        const { mobile } = this;
        drawShelf(ctx);
        drawSign(ctx, BACK_PILL, this.getBackLabel()); // tapped in handleCanvasTap

        const hints = {
            NAME: mobile ? 'TAP LETTERS OR TYPE, THEN OK' : 'TYPE + ENTER  |  ARROWS + SPACE  |  ESC: BACK',
            FIGURE: mobile ? 'TAP A FIGURE, THEN PICK' : 'ARROWS: CHOOSE  |  SPACE: OK  |  ESC: BACK',
            SPONSOR: mobile ? 'TAP < > TO BROWSE, THEN PICK' : 'LEFT/RIGHT: SPONSOR | UP: RENAME | SPACE: OK | ESC: BACK',
            DELETE: mobile ? 'TAP A NAME TWICE TO CROSS IT OUT' : 'LEFT/RIGHT: PICK  |  SPACE: OK  |  ESC: BACK',
            NEXT: mobile ? (view.thumbs ? 'ROOM FOR UP TO 8 ON THE BENCH' : 'TAP A BOARD OR USE < OK >') : 'LEFT/RIGHT: SELECT  |  SPACE: OK  |  ESC: BACK'
        };
        const pick = this.showsPick();
        if (pick) drawSign(ctx, PICK_PILL, 'PICK >', { kind: 'go', hot: Math.floor(this.timer * 3) % 2 === 0 });
        drawShelfHint(ctx, hints[this.mode] || '', pick ? 160 : 188);
    }
}
