import AtariRenderer from '../render/AtariRenderer.js';
import GameLoop from './GameLoop.js';
import UnifiedInput from '../input/UnifiedInput.js';
import ChiptuneSynth from '../audio/ChiptuneSynth.js';
import MusicPlayer from '../audio/MusicPlayer.js';
import AssetLoader from './AssetLoader.js';
import StateMachine, { STATES } from './StateMachine.js';
import IntroAnimation from '../ui/IntroAnimation.js';
import LobbyManager from '../ui/LobbyManager.js';
import ChugSiphon from '../disciplines/ChugSiphon.js';
import ScoringScreen from '../ui/ScoringScreen.js';
import VictoryPodium from '../ui/VictoryPodium.js';
import JukeboxScreen from '../ui/JukeboxScreen.js';
import OverlayMenu from '../ui/OverlayMenu.js';
import { SUMMARY_BUTTONS, PODIUM_BUTTONS, hitFooterButton, drawFooterButtons } from '../ui/FooterButtons.js';
import Tournament from './Tournament.js';
import { reportError } from './ErrorBanner.js';

const TITLE_FONT_5X7 = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
    I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110']
};

/**
 * Main Application Controller
 */
class App {
    constructor() {
        this.version = "v0.3.0";
        this.renderer = new AtariRenderer('atari-canvas');
        this.input = new UnifiedInput();
        this.synth = new ChiptuneSynth();
        this.musicPlayer = new MusicPlayer(this.synth);
        this.assetLoader = new AssetLoader();
        this.summaryTimer = 0;
        this.sponsors = [];
        this.musicAssets = {};
        this.stateMachine = new StateMachine();
        this.tournament = new Tournament();
        this.menu = new OverlayMenu(this.renderer, this.synth, this.input);
        this.resumeTimer = 0; // short "get ready" after closing the pause menu

        // Boot & Loading State Variables
        this.isLoaded = false;
        this.blinkTimer = 0;

        this.startScreenTimer = 0;
        this.stars = Array.from({ length: 36 }, (_, i) => ({
            x: (i * 53) % 320,
            y: 26 + ((i * 37) % 148),
            speed: 6 + (i % 3) * 8,
            bright: i % 3 === 0 ? [7, 7, 7] : (i % 3 === 1 ? [5, 5, 6] : [3, 3, 4])
        }));
        this.scrollerText = '   (C) 1988 GEMINI SOFT   ***   8 PARODY SPONSORS   ***   UP TO 8 PLAYERS   ***   TAP THE KEG & CHUG!   ***   PROST!   ';

        // Direct WebAudio unlock inside real touch/pointer/key gesture (iOS Safari / Android Chrome!)
        this.input.onUserGesture = () => this.synth.resume();

        this.btnMute = document.getElementById('btn-mute');
        this.initMuteControl();
        this.btnPause = document.getElementById('btn-pause');
        this.initPauseControls();

        this.input.onCanvasTap = (vx, vy) => {
            if (this.menu.isOpen) return this.menu.handleCanvasTap(vx, vy);
            if (this.stateMachine.currentState === STATES.SUMMARY) return this.handleSummaryTap(vx, vy);
            if (this.stateMachine.currentState === STATES.PODIUM) return this.handlePodiumTap(vx, vy);
            if (this.stateMachine.currentState === STATES.LOBBY && this.lobby) {
                return this.lobby.handleCanvasTap(vx, vy);
            }
            if (this.stateMachine.currentState === STATES.JUKEBOX && this.jukebox) {
                return this.jukebox.handleCanvasTap(vx, vy);
            }
            // Click/Tap directly on the [ JUKEBOX ] pill in START_SCREEN!
            if (
                this.stateMachine.currentState === STATES.START_SCREEN &&
                vx >= 112 && vx <= 208 && vy >= 163 && vy <= 178
            ) {
                this.synth.playConfirmSFX();
                this.stateMachine.transitionTo(STATES.JUKEBOX);
                return true;
            }
            return false;
        };

        // Register BOOT State (Shows System Info, Revision Number, Progress & Keypress Prompt)
        this.stateMachine.registerState(STATES.BOOT, {
            update: (dt, input) => {
                this.blinkTimer += dt;

                // Wait for explicit user input once loading hits 100%
                if (this.isLoaded) {
                    if (input.isJustPressed('START') || input.isJustPressed('BUTTON_A') || input.isJustPressed('BUTTON_B')) {
                        this.synth.resume();
                        this.synth.playConfirmSFX();
                        this.stateMachine.transitionTo(STATES.INTRO);
                    }
                }
            },
render: () => {
                this.renderer.clear('#000000');
                const ctx = this.renderer.ctx;
                const progress = this.assetLoader.getProgress();
                const gold = this.renderer.atari9BitToRgb([7, 6, 1]);
                const amber = this.renderer.atari9BitToRgb([7, 5, 0]);
                const green = this.renderer.atari9BitToRgb([0, 7, 1]);
                const dimGreen = this.renderer.atari9BitToRgb([0, 4, 1]);

                // Subtle top & bottom Atari ST bezel rules
                ctx.fillStyle = amber;
                ctx.fillRect(20, 18, 280, 1);
                ctx.fillRect(20, 170, 280, 1);

                // Centered title & revision
                ctx.save();
                ctx.textAlign = 'center';

                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 10px monospace';
                ctx.fillText('ATARI ST DRINKING GAMES', 160, 40);

                ctx.fillStyle = amber;
                ctx.font = 'bold 8px monospace';
                ctx.fillText(`SYSTEM REVISION ${this.version}`, 160, 54);

                // Retro system check lines (gives authentic 1988 TOS boot vibe)
                ctx.font = '7px monospace';
                ctx.textAlign = 'left';
                const checks = [
                    { label: 'SHIFTER 320x200 9-BIT', done: true },
                    { label: 'YM2149 PSG AUDIO CHIP', done: true },
                    { label: 'ASSETS & SPRITESHEETS', done: progress >= 1 },
                    { label: '8 PARODY SPONSORS',     done: this.sponsors.length > 0 }
                ];
                checks.forEach((chk, i) => {
                    const y = 70 + i * 9;
                    ctx.fillStyle = '#AAAAAA';
                    ctx.fillText(chk.label, 52, y);
                    ctx.fillStyle = chk.done ? green : amber;
                    ctx.textAlign = 'right';
                    ctx.fillText(chk.done ? 'OK' : '...', 268, y);
                    ctx.textAlign = 'left';
                });

                // Segmented Atari ST progress bar (20 discrete blocks)
                const bx = 38;
                const by = 112;
                const bw = 244;
                const bh = 16;
                ctx.strokeStyle = '#FFFFFF';
                ctx.strokeRect(bx, by, bw, bh);

                const totalBlocks = 20;
                const filledBlocks = Math.floor(progress * totalBlocks);
                for (let i = 0; i < filledBlocks; i++) {
                    ctx.fillStyle = i >= 16 ? gold : green;
                    ctx.fillRect(bx + 3 + i * 12, by + 3, 10, bh - 6);
                }

                // Centered status / always-readable prompt
                ctx.textAlign = 'center';
                if (!this.isLoaded) {
                    ctx.fillStyle = '#CCCCCC';
                    ctx.font = 'bold 8px monospace';
                    ctx.fillText(`LOADING... ${Math.floor(progress * 100)}%`, 160, 146);
                } else {
                    const pulse = Math.floor(this.blinkTimer * 3) % 2 === 0;
                    ctx.fillStyle = pulse ? '#00FF00' : dimGreen;
                    ctx.font = 'bold 8px monospace';
                    ctx.fillText(
                        this.input.isMobileMode()
                            ? 'TAP SCREEN OR START TO BEGIN'
                            : 'PRESS SPACE / START TO BEGIN',
                        160,
                        146
                    );
                }

                ctx.fillStyle = '#777777';
                ctx.font = '7px monospace';
                ctx.fillText('(C) 1988 GEMINI SOFT - ATARI ST', 160, 185);
                ctx.restore();
            }
        });

        // Start Game Loop IMMEDIATELY in BOOT state
        this.loop = new GameLoop(
            (dt) => this.update(dt),
            () => this.render(),
            (error) => {
                this.renderer.resetState();
                reportError(error);
            }
        );
        this.loop.start();

        window.addEventListener('error', (e) => reportError(e.error ?? e.message));
        window.addEventListener('unhandledrejection', (e) => reportError(e.reason));
        this.init().catch(reportError);
    }

    async init() {
        // 1. Load Graphic & Sprite Metadata Assets in parallel
        await Promise.all([
            this.assetLoader.loadManifest({
                'stadium_bg': 'assets/gfx/background/stadium_intro.png',
                'podium_scene': 'assets/gfx/background/podium_scene.png',
                'judges_sheet': 'assets/gfx/judges/judges_sheet.png',
                'bavarian_athlete': 'assets/gfx/sprites/bavarian_athlete_spritesheet.png',
                'dirndl_sheet': 'assets/gfx/sprites/dirndl_cheerleader.png'
            }),
            this.assetLoader.loadJsonManifest({
                'bavarian_athlete_json': 'assets/gfx/sprites/bavarian_athlete_spritesheet.json',
                'dirndl_json': 'assets/gfx/sprites/dirndl_cheerleader.json',
                'judges_json': 'assets/gfx/judges/judges_sheet.json'
            })
        ]);

        // 2. Load Data & Music
        await Promise.all([
            this.loadSponsorsData(),
            this.loadMusicAssets()
        ]);

        // Instantiate Components
        this.intro = new IntroAnimation(this.renderer, this.synth, this.musicPlayer, this.assetLoader);
        this.lobby = new LobbyManager(this.renderer, this.synth, this.musicPlayer, this.sponsors, this.input);
        this.chugSiphon = new ChugSiphon(this.renderer, this.synth, this.musicPlayer, this.lobby);
        this.scoringScreen = new ScoringScreen(this.renderer, this.synth, this.lobby, this.assetLoader);        
        this.podium = new VictoryPodium(this.renderer, this.synth, this.musicPlayer, this.lobby, this.assetLoader);
        this.jukebox = new JukeboxScreen(
            this.renderer,
            this.synth,
            this.musicPlayer,
            this.lobby,
            this.sponsors,
            this.musicAssets
        );

        this.stateMachine.registerState(STATES.JUKEBOX, {
            onEnter: () => this.jukebox.enter(),
            update: (dt, input) => {
                this.jukebox.update(dt, input);
                if (this.jukebox.wantsExit) {
                    this.stateMachine.transitionTo(STATES.START_SCREEN);
                }
            },
            render: () => this.jukebox.render()
        });

        this.summaryLockTimer = 0;

        // Register States
        this.stateMachine.registerState(STATES.INTRO, {
            onEnter: () => {
                this.intro.reset(
                    this.titleTrack(),
                    this.assetLoader.getJson('bavarian_athlete_json'),
                    this.assetLoader.getJson('dirndl_json')
                );
            },
            update: (dt, input) => {
                this.intro.update(dt, input);
                if (this.intro.isFinished) {
                    this.stateMachine.transitionTo(STATES.START_SCREEN);
                }
            },
            render: () => this.intro.render()
        });

        this.stateMachine.registerState(STATES.START_SCREEN, {
            onEnter: () => this.playTitleMusic(),
            update: (dt, input) => {
                this.startScreenTimer += dt;
                const trigger = input.isJustPressed('START') ||
                    (input.isMobileMode() && (input.isJustPressed('BUTTON_A') || input.isJustPressed('BUTTON_B')));
                if (trigger) {
                    this.synth.playConfirmSFX();
                    this.stateMachine.transitionTo(STATES.LOBBY);
                }
            },
            render: () => this.renderStartScreen()
        });

        // STATES.LOBBY ersetzen:
        this.stateMachine.registerState(STATES.LOBBY, {
            onEnter: () => {
                this.musicPlayer.stop(); // silent until a sponsor is picked
                this.lobby.enter();
            },
            update: (dt, input) => {
                this.lobby.update(dt, input);
                if (this.lobby.isReadyToStart) {
                    this.startTournament();
                } else if (this.lobby.wantsTitle) {
                    this.stateMachine.transitionTo(STATES.START_SCREEN);
                }
            },
            render: () => this.lobby.render()
        });

this.stateMachine.registerState(STATES.PLAYING, {
            onEnter: () => {
                this.chugSiphon.init(this.tournament.players, this.tournament.index);
            },
            update: (dt, input) => {
                this.chugSiphon.update(dt, input);
                if (this.chugSiphon.isFinished()) {
                    const result = this.chugSiphon.getLastResult();
                    if (result && this.tournament.activePlayer) {
                        this.tournament.recordRun(result);
                        this.scoringScreen.show(result, this.tournament.isLastPlayer);
                        this.stateMachine.transitionTo(STATES.JUDGES_SCORING);
                    }
                }
            },
            render: () => this.chugSiphon.render(this.renderer.ctx)
        });

        this.stateMachine.registerState(STATES.JUDGES_SCORING, {
            update: (dt, input) => {
                this.scoringScreen.update(dt, input);
                if (this.scoringScreen.isFinished()) {
                    this.tournament.confirmScore(
                        this.scoringScreen.getFinalScore(),
                        this.scoringScreen.getJudgeBreakdown()
                    );
                    this.showNextTurn();
                }
            },
            render: () => this.scoringScreen.render()
        });

        this.stateMachine.registerState(STATES.SUMMARY, {
            onEnter: () => {
                this.summaryTimer = 0;
                this.summaryLockTimer = 0.8; // a double tap must not skip the table
            },
            update: (dt, input) => {
                this.summaryTimer += dt;
                if (this.summaryLockTimer > 0) this.summaryLockTimer = Math.max(0, this.summaryLockTimer - dt);
                if (this.summaryLockTimer <= 0) {
                    if (input.isJustPressed('BUTTON_A')) {
                        this.synth.playSelectSFX();
                        this.confirmRematch();
                    } else if (input.isJustPressed('BUTTON_B')) {
                        this.synth.playSelectSFX();
                        this.stateMachine.transitionTo(STATES.LOBBY);
                    } else if (input.isJustPressed('START')) {
                        this.synth.playConfirmSFX();
                        this.stateMachine.transitionTo(STATES.PODIUM);
                    }
                }
            },
            render: () => this.renderEventStandings()
        });

        this.stateMachine.registerState(STATES.PODIUM, {
            onEnter: () => this.podium.start(this.tournament.results, this.tournament.players),
            update: (dt, input) => {
                this.podium.update(dt, input);
                if (this.podium.exitAction === 'REMATCH') {
                    this.podium.exitAction = null;
                    this.confirmRematch();
                } else if (this.podium.exitAction === 'LOBBY') {
                    this.stateMachine.transitionTo(STATES.LOBBY);
                }
            },
            render: () => this.podium.render()
        });

        // Assets & System Ready! Activate Press Start Prompt on BOOT Screen
        this.isLoaded = true;
    }

    async loadSponsorsData() {
        try {
            const res = await fetch('./data/sponsors.json');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const data = await res.json();
            this.sponsors = data.sponsors || [];

            // Preload full 4-channel looping anthems (falls back gracefully to inline chiptune_anthem)
            await Promise.all(
                this.sponsors.map(async (sponsor) => {
                    if (!sponsor.anthem_file) return;
                    try {
                        const aRes = await fetch(sponsor.anthem_file);
                        if (!aRes.ok) throw new Error(`HTTP ${aRes.status}`);
                        const anthemData = await aRes.json();
                        sponsor.anthemData = anthemData;
                        this.musicPlayer.registerTrack(sponsor.id, anthemData);
                        console.log(`Loaded Anthem: ${sponsor.id} (${anthemData.title})`);
                    } catch (err) {
                        console.warn(`Could not load anthem for ${sponsor.id}:`, err);
                    }
                })
            );
        } catch (err) {
            console.error("Error loading sponsors.json", err);
        }
    }

    initMuteControl() {
        const updateLabel = () => {
            if (!this.btnMute) return;
            const muted = this.synth.getMuted();
            this.btnMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
            this.btnMute.classList.toggle('is-muted', muted);
        };

        if (this.btnMute) {
            this.btnMute.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.synth.resume();
                this.synth.toggleMute();
                updateLabel();
            });
        }

        // Keyboard shortcut 'M' (ignored while typing a player name in Lobby!)
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyM' && !this.input.textEntryMode && e.target?.tagName !== 'INPUT') {
                this.synth.resume();
                this.synth.toggleMute();
                updateLabel();
            }
        });

        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyJ' && this.stateMachine.currentState === STATES.START_SCREEN) {
                e.preventDefault();
                this.synth.resume();
                this.synth.playConfirmSFX();
                this.stateMachine.transitionTo(STATES.JUKEBOX);
            }
        });

        updateLabel();
    }

    titleTrack() {
        return this.musicAssets.bierzelt_polka || this.musicAssets.intro_theme;
    }

    /** The polka carries on from the intro; coming back from a menu starts it again. */
    playTitleMusic() {
        const track = this.titleTrack();
        if (!track) return;
        if (this.musicPlayer.isPlaying && this.musicPlayer.currentTrackId === track.id) return;
        this.musicPlayer.playTrack(track, 0.0, { loop: true });
    }

    async loadMusicAssets() {
        const tracks = {
            intro_theme: './data/music/intro_theme.json',
            bierzelt_polka: './data/music/bierzelt_polka.json'
        };

        await Promise.all(
            Object.entries(tracks).map(async ([key, url]) => {
                try {
                    const res = await fetch(url);
                    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
                    this.musicAssets[key] = await res.json();
                    console.log(`Loaded Music Asset: ${key}`);
                } catch (err) {
                    console.warn(`Could not load ${url}`, err);
                }
            })
        );
    }

    update(dt) {
        this.input.update();
        if (this.menu.isOpen) {
            this.menu.update(dt, this.input);
        } else if (this.input.isJustPressed('PAUSE') && this.canPause()) {
            this.openPauseMenu();
        } else if (this.resumeTimer > 0) {
            this.resumeTimer = Math.max(0, this.resumeTimer - dt);
        } else {
            this.stateMachine.update(dt, this.input);
        }
        this.updateMobileControls();
        this.updatePauseButton();
    }

    render() {
        this.stateMachine.render();
        if (this.resumeTimer > 0) this.renderResumeCountdown();
        this.menu.render();
        this.renderer.present();
    }

    // --- Pause, skip, abort, rematch ---
    initPauseControls() {
        this.btnPause?.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.synth.resume();
            this.input.pulse('pause');
        });

        // Phone locked or app switched: nobody should lose a turn to a notification,
        // and the title polka should not keep playing from a pocket.
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.pauseIfRunning();
            if (this.stateMachine.currentState !== STATES.START_SCREEN) return;
            if (document.hidden) this.musicPlayer.stop();
            else this.playTitleMusic();
        });

        // "Please rotate" covers the screen in portrait, so pause underneath it.
        const portraitPhone = window.matchMedia('(orientation: portrait) and (max-width: 520px) and (pointer: coarse)');
        portraitPhone.addEventListener?.('change', (e) => {
            if (e.matches && !document.body.classList.contains('rotate-dismissed')) this.pauseIfRunning();
        });
        document.getElementById('btn-rotate-skip')?.addEventListener('click', () => {
            this.synth.resume();
            document.body.classList.add('rotate-dismissed');
        });
    }

    canPause() {
        const s = this.stateMachine.currentState;
        return s === STATES.PLAYING || s === STATES.JUDGES_SCORING;
    }

    pauseIfRunning() {
        if (this.canPause() && !this.menu.isOpen) this.openPauseMenu();
    }

    updatePauseButton() {
        if (!this.btnPause) return;
        const hidden = !this.canPause() || this.menu.isOpen;
        if (this.btnPause.hidden !== hidden) this.btnPause.hidden = hidden;
    }

    openPauseMenu() {
        const inRun = this.stateMachine.currentState === STATES.PLAYING;
        const name = this.tournament.activePlayer?.name ?? '';
        this.resumeTimer = 0;
        this.chugSiphon.shakeTimer = 0;
        this.menu.open({
            title: 'PAUSED',
            note: inRun ? `${name}'S TURN` : 'THE JUDGES ARE WAITING',
            options: [
                { label: 'RESUME', run: () => this.resume() },
                // A finished run already counts; only an unfinished one can be skipped
                ...(inRun && this.chugSiphon.phase !== 'FINISHED'
                    ? [{ label: 'SKIP PLAYER', run: () => this.confirmSkip() }] : []),
                { label: 'ABORT EVENT', run: () => this.confirmAbort() }
            ],
            onCancel: () => this.resume()
        });
    }

    resume() {
        // Mid-run the player needs a moment to get the thumbs back into place.
        const midRun = this.stateMachine.currentState === STATES.PLAYING && this.chugSiphon.phase === 'PLAYING';
        this.resumeTimer = midRun ? 1.5 : 0;
    }

    confirmSkip() {
        const back = () => this.openPauseMenu();
        this.menu.open({
            title: 'SKIP PLAYER?',
            note: `${this.tournament.activePlayer?.name ?? ''} GETS NO SCORE THIS ROUND`,
            options: [
                { label: 'CANCEL', run: back },
                {
                    label: 'SKIP',
                    run: () => {
                        this.tournament.skipPlayer();
                        this.showNextTurn();
                    }
                }
            ],
            onCancel: back
        });
    }

    confirmAbort() {
        const back = () => this.openPauseMenu();
        this.menu.open({
            title: 'ABORT EVENT?',
            note: 'SCORES ARE DROPPED, BACK TO THE LOBBY',
            options: [
                { label: 'CANCEL', run: back },
                {
                    label: 'ABORT',
                    run: () => {
                        this.tournament.abortEvent();
                        this.stateMachine.transitionTo(STATES.LOBBY);
                    }
                }
            ],
            onCancel: back
        });
    }

    confirmRematch() {
        this.menu.open({
            title: 'REMATCH?',
            note: 'THIS RESULT TABLE WILL BE CLEARED',
            options: [
                { label: 'CANCEL', run: () => {} },
                { label: 'REMATCH', run: () => this.startEvent() }
            ]
        });
    }

    handleSummaryTap(vx, vy) {
        if (this.summaryLockTimer > 0) return true;
        const hit = hitFooterButton(SUMMARY_BUTTONS, vx, vy);
        if (hit === 'rematch') {
            this.synth.playSelectSFX();
            this.confirmRematch();
        } else if (hit === 'lobby') {
            this.synth.playSelectSFX();
            this.stateMachine.transitionTo(STATES.LOBBY);
        }
        // anywhere else (incl. the ceremony button): falls through as START = continue
        return hit === 'rematch' || hit === 'lobby';
    }

    handlePodiumTap(vx, vy) {
        if (this.podium.actionLock > 0) return true;
        if (hitFooterButton(PODIUM_BUTTONS, vx, vy) !== 'rematch') return false;
        this.synth.playSelectSFX();
        this.confirmRematch();
        return true;
    }

    renderResumeCountdown() {
        const ctx = this.renderer.ctx;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(100, 66, 120, 48);
        ctx.strokeStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
        ctx.strokeRect(100, 66, 120, 48);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('GET READY...', 160, 80);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
        ctx.font = 'bold 22px monospace';
        ctx.fillText(String(Math.ceil(this.resumeTimer / 0.5)), 160, 106);
        ctx.restore();
    }

renderStartScreen() {
        const ctx = this.renderer.ctx;
        const t = this.startScreenTimer;

        this.renderer.clear('#000000');

        // 1. Parallax Atari ST pixel starfield
        this.stars.forEach(s => {
            const sx = Math.floor((s.x + t * s.speed) % 320);
            ctx.fillStyle = this.renderer.atari9BitToRgb(s.bright);
            ctx.fillRect(sx, s.y, s.speed > 14 ? 2 : 1, 1);
        });

        // 2. Stepped 9-bit horizontal copperbars
        this.renderer.updateAndRenderCopperbars();

        // 3. Top header bar
        this.renderer.renderStatusHeader('DRINKING GAMES 1988', 'ATARI ST ED.');

        // 4. Giant centered metallic bitmap logo (stays razor-sharp over copperbars!)
        const goldRamp = [
            [7, 7, 5], [7, 6, 1], [7, 7, 7], [7, 6, 1],
            [7, 4, 0], [6, 3, 0], [4, 2, 0]
        ];
        const blueRamp = [
            [7, 7, 7], [4, 6, 7], [7, 7, 7], [3, 6, 7],
            [1, 4, 7], [0, 3, 6], [0, 2, 4]
        ];
        this.drawBitmapTitle(ctx, 'DRINKING', 38, 4, goldRamp, t, 0);
        this.drawBitmapTitle(ctx, 'GAMES', 74, 4, blueRamp, t, 1.4);

        // 5. Flanking cheering pixel beer mugs beside "GAMES"
        const mugBob = Math.round(Math.sin(t * 3.8) * 2);
        this.drawTitleMug(ctx, 64, 78 + mugBob, false);
        this.drawTitleMug(ctx, 238, 78 - mugBob, true);

        // 6. Centered subtitle badge (high contrast against copperbars)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
        ctx.fillRect(58, 112, 204, 15);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
        ctx.fillText('ATARI ST PARTY TOURNAMENT', 160, 122);
        ctx.restore();

        // 7. Bavarian blue-white diamond divider
        for (let i = 0; i < 11; i++) {
            const dx = 110 + i * 10;
            ctx.fillStyle = i % 2 === 0
                ? this.renderer.atari9BitToRgb([1, 4, 7])
                : '#FFFFFF';
            ctx.fillRect(dx, 133, 4, 2);
            ctx.fillRect(dx + 1, 132, 2, 4);
        }

        // 8. Blinking centered START button box
        ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.fillRect(48, 143, 224, 18);
        ctx.strokeStyle = Math.floor(t * 3) % 2 === 0
            ? this.renderer.atari9BitToRgb([0, 7, 2])
            : this.renderer.atari9BitToRgb([7, 6, 1]);
        ctx.strokeRect(48, 143, 224, 18);

        if (Math.floor(t * 3) % 2 === 0) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.font = 'bold 8px monospace';
            ctx.fillStyle = '#00FF00';
            ctx.fillText(
                this.input.isMobileMode()
                    ? 'TAP SCREEN / START TO REGISTER'
                    : 'PRESS SPACE / START TO REGISTER',
                160,
                155
            );
            ctx.restore();
        }

        // Compact clickable [ JUKEBOX ] pill (press J or tap/click directly!)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.fillRect(114, 165, 92, 12);
        ctx.strokeStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
        ctx.strokeRect(114, 165, 92, 12);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 6px monospace';
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
        ctx.fillText(
            this.input.isMobileMode() ? 'JUKEBOX / SFX' : 'JUKEBOX [J]',
            160,
            173
        );
        ctx.restore();

        // 9. Bottom demoscene scroller bar
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 180, 320, 20);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
        ctx.fillRect(0, 179, 320, 1);

        ctx.save();
        ctx.beginPath();
        ctx.rect(6, 181, 308, 18);
        ctx.clip();
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 7, 7]);
        const scrollW = this.scrollerText.length * 4.8;
        const scrollX = 320 - Math.floor((t * 44) % (scrollW + 320));
        ctx.fillText(this.scrollerText, scrollX, 193);
        ctx.restore();
    }

    drawBitmapTitle(ctx, text, baseY, scale, colorRamp, time, phaseOffset) {
        const pitch = 6 * scale; // 5px glyph + 1px gap
        const totalW = text.length * pitch - scale;
        const startX = Math.floor((320 - totalW) / 2);

        for (let i = 0; i < text.length; i++) {
            const glyph = TITLE_FONT_5X7[text[i]];
            if (!glyph) continue;

            const waveY = Math.round(Math.sin(time * 2.8 + i * 0.45 + phaseOffset) * 1.5);
            const gx = startX + i * pitch;
            const gy = baseY + waveY;

            // Pass 1: thick solid black outline + drop shadow so copperbars never wash out text
            ctx.fillStyle = '#000000';
            for (let r = 0; r < 7; r++) {
                for (let c = 0; c < 5; c++) {
                    if (glyph[r][c] !== '1') continue;
                    const px = gx + c * scale;
                    const py = gy + r * scale;
                    ctx.fillRect(px - 1, py - 1, scale + 2, scale + 2);
                    ctx.fillRect(px + 2, py + 2, scale, scale);
                }
            }

            // Pass 2: crisp metallic horizontal raster fill
            for (let r = 0; r < 7; r++) {
                ctx.fillStyle = this.renderer.atari9BitToRgb(colorRamp[r]);
                for (let c = 0; c < 5; c++) {
                    if (glyph[r][c] !== '1') continue;
                    ctx.fillRect(gx + c * scale, gy + r * scale, scale, scale);
                }
            }
        }
    }

    drawTitleMug(ctx, x, y, mirrorHandle) {
        // Dark outline
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - 1, y - 3, 18, 22);
        // Handle (left or right side)
        const hx = mirrorHandle ? x + 16 : x - 5;
        ctx.fillStyle = '#000000';
        ctx.fillRect(hx, y + 3, 5, 11);
        ctx.fillStyle = this.renderer.atari9BitToRgb([5, 5, 5]);
        ctx.fillRect(mirrorHandle ? hx : hx + 1, y + 4, 3, 2);
        ctx.fillRect(mirrorHandle ? hx + 2 : hx + 1, y + 4, 2, 9);
        ctx.fillRect(mirrorHandle ? hx : hx + 1, y + 11, 3, 2);

        // Beer body + amber shade + glass glint
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 1]);
        ctx.fillRect(x, y + 2, 16, 14);
        ctx.fillStyle = this.renderer.atari9BitToRgb([6, 4, 0]);
        ctx.fillRect(x + 12, y + 2, 4, 14);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 7, 5]);
        ctx.fillRect(x + 2, y + 4, 2, 10);
        // Bottom rim
        ctx.fillStyle = this.renderer.atari9BitToRgb([5, 5, 5]);
        ctx.fillRect(x, y + 16, 16, 2);
        // Overhanging foam crown
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x - 2, y - 2, 20, 5);
        ctx.fillRect(x + 2, y - 4, 5, 2);
        ctx.fillRect(x + 10, y - 4, 4, 2);
        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 6, 4]);
        ctx.fillRect(x, y + 2, 16, 1);
    }

    renderEventStandings() {
        const ctx = this.renderer.ctx;
        const t = this.summaryTimer || 0;
        const results = this.tournament.results;
        const count = results.length;
        const gold = this.renderer.atari9BitToRgb([7, 6, 1]);
        const amber = this.renderer.atari9BitToRgb([7, 4, 0]);
        const silver = this.renderer.atari9BitToRgb([6, 6, 6]);
        const bronze = this.renderer.atari9BitToRgb([6, 3, 1]);

        this.renderer.clear('#05050A');
        this.renderer.updateAndRenderCopperbars();

        // Subtle falling celebratory confetti behind scoreboard
        const confColors = [gold, '#FFFFFF', this.renderer.atari9BitToRgb([2, 5, 7])];
        for (let i = 0; i < 18; i++) {
            const cx = Math.floor((i * 23 + Math.sin(t * 2 + i) * 6 + 320) % 320);
            const cy = Math.floor((i * 19 + t * (16 + (i % 3) * 8)) % 176) + 22;
            ctx.fillStyle = confColors[i % confColors.length];
            ctx.fillRect(cx, cy, 2, 2);
        }

        // Top Med-Res header (singular / plural safe!)
        this.renderer.renderStatusHeader(
            'CHUG SIPHON RESULTS',
            `${count} ${count === 1 ? 'PLAYER' : 'PLAYERS'}`
        );

        // Festive Bavarian blue-white mini pennants across top
        for (let x = 0; x < 320; x += 16) {
            ctx.fillStyle = (x / 16) % 2 === 0
                ? this.renderer.atari9BitToRgb([1, 4, 7])
                : '#FFFFFF';
            ctx.fillRect(x, 24, 16, 2);
            ctx.fillRect(x + 3, 26, 10, 2);
            ctx.fillRect(x + 6, 28, 4, 2);
        }

        // Framed scoreboard bezel with brass corner rivets
        ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.fillRect(8, 33, 304, 141);
        ctx.strokeStyle = gold;
        ctx.strokeRect(8, 33, 304, 141);
        ctx.strokeStyle = amber;
        ctx.strokeRect(10, 35, 300, 137);
        // Brass corner rivets
        ctx.fillStyle = gold;
        ctx.fillRect(11, 36, 2, 2);
        ctx.fillRect(307, 36, 2, 2);
        ctx.fillRect(11, 169, 2, 2);
        ctx.fillRect(307, 169, 2, 2);

        // Single source of truth for column alignment!
        const col = {
            rk: 23,
            flag: 38,
            name: 53,
            timeRight: 180,
            scoreRight: 226,
            bacRight: 266,
            errRight: 298
        };

        // Table header bar
        ctx.fillStyle = this.renderer.atari9BitToRgb([1, 1, 3]);
        ctx.fillRect(12, 37, 296, 13);
        ctx.fillStyle = gold;
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('RK', col.rk, 46);
        ctx.textAlign = 'left';
        ctx.fillText('PLAYER', col.flag, 46);
        ctx.textAlign = 'right';
        ctx.fillText('TIME', col.timeRight, 46);
        ctx.fillText('SCORE', col.scoreRight, 46);
        ctx.fillText('BAC', col.bacRight, 46);
        ctx.fillText('ERR', col.errRight, 46);
        ctx.textAlign = 'left';

        ctx.fillStyle = amber;
        ctx.fillRect(12, 50, 296, 1);

        // Up to 8 result rows (zebra-striped + highlighted champion row!)
        results.forEach((r, idx) => {
            const ry = 53 + idx * 12;
            const player = this.tournament.players.find(p => p.id === r.player_id);
            const bac = (player?.promille ?? 0).toFixed(2);
            const chokes = r.chokes ?? 0;

            if (idx === 0) {
                ctx.fillStyle = this.renderer.atari9BitToRgb([3, 2, 0]);
                ctx.fillRect(12, ry, 296, 11);
            } else if (idx % 2 === 1) {
                ctx.fillStyle = '#0E0E1A';
                ctx.fillRect(12, ry, 296, 11);
            }

            // Crisp pixel medal coin for top 3, numeral otherwise
            if (idx < 3) {
                const medalCol = idx === 0 ? gold : (idx === 1 ? silver : bronze);
                ctx.fillStyle = '#000000';
                ctx.fillRect(col.rk - 4, ry + 1, 8, 8);
                ctx.fillStyle = medalCol;
                ctx.fillRect(col.rk - 3, ry + 2, 6, 6);
                ctx.fillStyle = '#000000';
                ctx.font = 'bold 6px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(String(idx + 1), col.rk, ry + 7);
            } else {
                ctx.fillStyle = '#AAAAAA';
                ctx.font = 'bold 7px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(`${idx + 1}.`, col.rk, ry + 8);
            }

            ctx.textAlign = 'left';
            if (r.sponsor) this.lobby.renderMiniFlag(ctx, r.sponsor, col.flag, ry + 2);

            ctx.font = 'bold 7px monospace';
            ctx.fillStyle = idx === 0 ? gold : (r.sponsor?.ui_accent || '#FFFFFF');
            ctx.fillText(r.player_name.slice(0, 10), col.name, ry + 8);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(`${r.raw_value.toFixed(2)}s`, col.timeRight, ry + 8);

            ctx.fillStyle = r.calculated_score >= 8.0 ? '#00FF00' : (r.calculated_score >= 5.0 ? gold : this.renderer.atari9BitToRgb([7, 2, 2]));
            ctx.fillText(r.calculated_score.toFixed(1), col.scoreRight, ry + 8);

            ctx.fillStyle = amber;
            ctx.fillText(bac, col.bacRight, ry + 8);

            ctx.fillStyle = chokes > 0 ? this.renderer.atari9BitToRgb([7, 2, 2]) : '#888888';
            ctx.fillText(String(chokes), col.errRight, ry + 8);
            ctx.textAlign = 'left';
        });

        // Festive Leader Spotlight Strip inside lower part of board (fills empty space!)
        const leader = results[0];
        if (leader) {
            ctx.fillStyle = this.renderer.atari9BitToRgb([1, 1, 2]);
            ctx.fillRect(14, 150, 292, 18);
            ctx.strokeStyle = amber;
            ctx.strokeRect(14, 150, 292, 18);

            // Tiny pixel gold trophy cup
            const tx = 20;
            const ty = 154;
            ctx.fillStyle = gold;
            ctx.fillRect(tx, ty, 6, 4);
            ctx.fillRect(tx + 1, ty + 4, 4, 2);
            ctx.fillRect(tx + 2, ty + 6, 2, 2);
            ctx.fillRect(tx + 1, ty + 8, 4, 1);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(tx + 1, ty + 1, 1, 2);

            ctx.fillStyle = gold;
            ctx.font = 'bold 7px monospace';
            ctx.fillText(`LEADER: ${leader.player_name}`, 32, 158);

            if (Array.isArray(leader.judges) && leader.judges.length === 3) {
                ctx.fillStyle = '#CCCCCC';
                ctx.font = '6px monospace';
                const jLine = leader.judges.map(j => `${j.name[0]}:${j.score.toFixed(1)}`).join('  ');
                ctx.fillText(`JUDGES ${jLine}`, 32, 165);
            }

            ctx.fillStyle = '#AAAAAA';
            ctx.font = '6px monospace';
            ctx.textAlign = 'right';
            ctx.fillText('BAC IN PERMILLE', 300, 165);
            ctx.fillStyle = '#00FF00';
            ctx.font = 'bold 7px monospace';
            ctx.fillText(`${leader.calculated_score.toFixed(1)} PTS`, 300, 158);
            ctx.textAlign = 'left';
        }

        // Solid bottom footer bar
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 178, 320, 22);
        ctx.fillStyle = amber;
        ctx.fillRect(0, 178, 320, 1);
        drawFooterButtons(ctx, SUMMARY_BUTTONS, {
            mobile: this.input.isMobileMode(),
            blink: Math.floor(t * 3) % 2 === 0
        });
    }

    /** START! in the lobby: a new tournament, everybody sober again. */
    startTournament() {
        this.tournament.begin(this.lobby.players);
        this.stateMachine.transitionTo(STATES.PLAYING);
    }

    /** Rematch: another event of the same tournament. */
    startEvent() {
        this.tournament.startEvent();
        this.stateMachine.transitionTo(STATES.PLAYING);
    }

    showNextTurn() {
        if (!this.tournament.isEventOver) {
            this.stateMachine.transitionTo(STATES.PLAYING);
        } else if (this.tournament.results.length > 0) {
            this.stateMachine.transitionTo(STATES.SUMMARY);
        } else {
            this.stateMachine.transitionTo(STATES.LOBBY); // everybody was skipped
        }
    }

    updateMobileControls() {
        const s = this.stateMachine.currentState;
        const set = (mode, labels) => {
            this.input.setCanvasMode(mode);
            this.input.setTouchLabels(labels);
        };

        if (this.menu.isOpen) {
            set('start', { a: '<', start: 'OK', b: '>' });
        } else if (this.resumeTimer > 0) {
            set('split', { a: 'WAIT', start: '—', b: 'WAIT', aDim: true, startDim: true, bDim: true });
        } else if (s === STATES.BOOT) {
            if (!this.isLoaded) {
                set('start', { a: '...', start: 'LOADING', b: '...', aDim: true, startDim: true, bDim: true });
            } else {
                set('start', { a: '—', start: 'START', b: '—', aDim: true, startDim: false, bDim: true });
            }
        } else if (s === STATES.INTRO) {
            const sub = this.intro?.subState;
            if (sub === 'TAP_CHALLENGE') {
                set('split', { a: 'SWING', start: 'HIT!', b: 'SWING' });
            } else if (sub === 'FOUNTAIN' || sub === 'FINALE' || sub === 'TRANSITION') {
                set('start', { a: '—', start: 'ENTER', b: '—', aDim: true, bDim: true });
            } else {
                set('split', { a: 'SKIP', start: 'TAP KEG', b: 'SKIP' });
            }
        } else if (s === STATES.START_SCREEN) {
            set('start', { a: 'PLAY', start: 'START', b: 'PLAY' });
        } else if (s === STATES.LOBBY) {
            const mode = this.lobby?.mode;
            if (mode === 'SPONSOR') {
                set('split', { a: '◀', start: 'PICK', b: '▶' });
            } else {
                set('split', { a: '◀', start: 'OK', b: '▶' });
            }
        } else if (s === STATES.PLAYING) {
            const phase = this.chugSiphon?.phase;
            if (phase === 'INTRO') {
                set('start', { a: '—', start: 'START', b: '—', aDim: true, bDim: true });
            } else if (phase === 'COUNTDOWN') {
                set('split', { a: 'WAIT', start: '—', b: 'WAIT', aDim: true, startDim: true, bDim: true });
            } else if (phase === 'FINISHED') {
                set('start', { a: '—', start: 'NEXT', b: '—', aDim: true, bDim: true });
            } else if (this.chugSiphon?.isSwallowLocked?.()) {
                set('split', { a: 'HOLD', start: '—', b: 'HOLD', aDim: true, startDim: true, bDim: true });
            } else {
                set('split', { a: 'A', start: '—', b: 'B', startDim: true });
            }
        } else if (s === STATES.JUDGES_SCORING) {
            const label = this.scoringScreen?.finalRevealed ? 'NEXT' : 'REVEAL';
            set('start', { a: '—', start: label, b: '—', aDim: true, bDim: true });
        } else if (s === STATES.SUMMARY) {
            set('start', { a: 'REMATCH', start: 'PODIUM', b: 'LOBBY' }); // canvas tap = continue
        } else if (s === STATES.PODIUM) {
            set('start', { a: 'REMATCH', start: 'LOBBY', b: '—', bDim: true });
        } else if (s === STATES.JUKEBOX) {
            set('split', { a: 'PREV', start: '+0.8 BAC', b: 'NEXT' }); 
        }   
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

