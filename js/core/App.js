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

/**
 * Main Application Controller
 */
class App {
    constructor() {
        this.version = "v1.0.0";
        this.renderer = new AtariRenderer('atari-canvas');
        this.input = new UnifiedInput();
        this.synth = new ChiptuneSynth();
        this.musicPlayer = new MusicPlayer(this.synth);
        this.assetLoader = new AssetLoader();

        this.sponsors = [];
        this.musicAssets = {};
        this.stateMachine = new StateMachine();

        // Boot & Loading State Variables
        this.isLoaded = false;
        this.blinkTimer = 0;

        // Register BOOT State (Shows System Info, Revision Number, Progress & Keypress Prompt)
        this.stateMachine.registerState(STATES.BOOT, {
            update: (dt, input) => {
                this.blinkTimer += dt;

                // Wait for explicit user input once loading hits 100%
                if (this.isLoaded) {
                    if (input.isJustPressed('START') || input.isJustPressed('BUTTON_A')) {
                        this.synth.resume();
                        this.synth.playConfirmSFX();
                        this.stateMachine.transitionTo(STATES.INTRO);
                    }
                }
            },
            render: () => {
                this.renderer.clear('#000000');
                const ctx = this.renderer.ctx;

                // Header Title & Version Number
                ctx.fillStyle = '#ffffff';
                ctx.font = "bold 10px monospace";
                ctx.fillText("ATARI ST DRINKING GAMES", 80, 48);

                ctx.fillStyle = this.renderer.atari9BitToRgb([7, 5, 0]); // Amber Gold
                ctx.font = "8px monospace";
                ctx.fillText(`SYSTEM REVISION ${this.version}`, 92, 65);

                // Progress Bar Frame
                ctx.strokeStyle = '#ffffff';
                ctx.strokeRect(40, 95, 240, 16);

                const progress = this.assetLoader.getProgress();
                ctx.fillStyle = this.renderer.atari9BitToRgb([0, 7, 0]); // Emerald Green
                ctx.fillRect(42, 97, Math.floor(236 * progress), 12);

                if (!this.isLoaded) {
                    ctx.fillStyle = '#888888';
                    ctx.font = "8px monospace";
                    ctx.fillText(`LOADING ASSETS: ${Math.floor(progress * 100)}%`, 105, 128);
                } else {
                    // Blinking "PRESS START" Prompt once loaded
                    if (Math.floor(this.blinkTimer * 3) % 2 === 0) {
                        ctx.fillStyle = '#00ff00';
                        ctx.font = "bold 9px monospace";
                        ctx.fillText("PRESS SPACE / START TO BEGIN", 70, 138);
                    }
                    ctx.fillStyle = '#666666';
                    ctx.font = "8px monospace";
                    ctx.fillText("(C) 1988 GEMINI SOFT - ATARI ST", 75, 180);
                }
            }
        });

        // Start Game Loop IMMEDIATELY in BOOT state
        this.loop = new GameLoop(
            (dt) => this.update(dt),
            () => this.render()
        );
        this.loop.start();

        this.init();
    }

    async init() {
        // 1. Load Graphic & Sprite Metadata Assets in parallel
        await Promise.all([
            this.assetLoader.loadManifest({
                'stadium_bg': 'assets/gfx/background/stadium_intro.png',
                'podium_bg': 'assets/gfx/background/podium_scene.png',
                'judges_sheet': 'assets/gfx/judges/judges_sheet.png',
                'bavarian_athlete': 'assets/gfx/sprites/bavarian_athlete_spritesheet.png',
                'dirndl_sheet': 'assets/gfx/sprites/dirndl_cheerleader.png'
            }),
            this.assetLoader.loadJsonManifest({
                'bavarian_athlete_json': 'assets/gfx/sprites/bavarian_athlete_spritesheet.json',
                'dirndl_json': 'assets/gfx/sprites/dirndl_cheerleader.json'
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
        this.eventPlayerIndex = 0;
        this.eventResults = [];
        this.playingPhase = 'EVENT'; // 'EVENT' | 'SUMMARY'
        this.summaryLockTimer = 0;

        // Register States
        this.stateMachine.registerState(STATES.INTRO, {
            onEnter: () => {
                this.intro.reset(
                    this.musicAssets['bierzelt_polka'] || this.musicAssets['intro_theme'],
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
            update: (dt, input) => {
                if (input.isJustPressed('START')) {
                    this.synth.playConfirmSFX();
                    this.stateMachine.transitionTo(STATES.LOBBY);
                }
            },
            render: () => this.renderStartScreen()
        });

        // STATES.LOBBY ersetzen:
        this.stateMachine.registerState(STATES.LOBBY, {
            onEnter: () => this.lobby.enter(),
            update: (dt, input) => {
                this.lobby.update(dt, input);
                if (this.lobby.isReadyToStart) {
                    this.stateMachine.transitionTo(STATES.PLAYING);
                }
            },
            render: () => this.lobby.render()
        });

        this.stateMachine.registerState(STATES.PLAYING, {
            onEnter: () => {
                this.eventPlayerIndex = 0;
                this.eventResults = [];
                this.playingPhase = 'EVENT';
                this.summaryLockTimer = 0;
                this.chugSiphon.init(this.lobby.players, 0);
            },
            update: (dt, input) => {
                if (this.playingPhase === 'EVENT') {
                    this.chugSiphon.update(dt, input);
                    if (this.chugSiphon.isFinished()) {
                        const result = this.chugSiphon.getLastResult();
                        if (result) {
                            const p = this.lobby.players[this.eventPlayerIndex];
                            if (p) {
                                p.promille = Math.round((p.promille + result.promille_added) * 100) / 100;
                            }
                            this.eventResults.push(result);
                        }

                        this.eventPlayerIndex++;
                        if (this.eventPlayerIndex < this.lobby.players.length) {
                            this.chugSiphon.init(this.lobby.players, this.eventPlayerIndex);
                        } else {
                            this.eventResults.sort((a, b) =>
                                b.calculated_score - a.calculated_score || a.raw_value - b.raw_value
                            );
                            this.playingPhase = 'SUMMARY';
                            this.summaryLockTimer = 0.4;
                            this.synth.playConfirmSFX();
                        }
                    }
                } else {
                    if (this.summaryLockTimer > 0) this.summaryLockTimer = Math.max(0, this.summaryLockTimer - dt);
                    if (this.summaryLockTimer <= 0) {
                        if (input.isJustPressed('BUTTON_A')) {
                            this.synth.playSelectSFX();
                            this.stateMachine.transitionTo(STATES.PLAYING);
                        } else if (input.isJustPressed('START')) {
                            this.synth.playConfirmSFX();
                            this.stateMachine.transitionTo(STATES.LOBBY);
                        }
                    }
                }
            },
            render: () => {
                if (this.playingPhase === 'EVENT') {
                    this.chugSiphon.render(this.renderer.ctx);
                } else {
                    this.renderEventStandings();
                }
            }
        });

        // Assets & System Ready! Activate Press Start Prompt on BOOT Screen
        this.isLoaded = true;
    }

    async loadSponsorsData() {
        try {
            const res = await fetch('./data/sponsors.json');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const data = await res.json();
            this.sponsors = data.sponsors;
        } catch (err) {
            console.error("Error loading sponsors.json", err);
        }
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
        this.stateMachine.update(dt, this.input);
    }

    render() {
        this.stateMachine.render();
        this.renderer.present();
    }

    renderStartScreen() {
        this.renderer.clear('#050508');
        this.renderer.updateAndRenderCopperbars();
        this.renderer.renderStatusHeader("DRINKING GAMES 1988", "PRESS START");

        const ctx = this.renderer.ctx;
        ctx.fillStyle = '#ffffff';
        ctx.font = "bold 12px monospace";
        ctx.fillText("DRINKING GAMES", 90, 85);

        ctx.fillStyle = this.renderer.atari9BitToRgb([7, 5, 0]);
        ctx.font = "8px monospace";
        ctx.fillText("ATARI ST PARTY TOURNAMENT", 85, 105);

        ctx.fillStyle = '#00ff00';
        ctx.fillText("PRESS SPACE / START TO REGISTER PLAYERS", 35, 150);
    }

    renderEventStandings() {
        this.renderer.clear('#050508');
        this.renderer.updateAndRenderCopperbars();
        this.renderer.renderStatusHeader('CHUG SIPHON RESULTS', `${this.eventResults.length} PLAYERS`);

        const ctx = this.renderer.ctx;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
        ctx.fillRect(10, 30, 300, 142);
        ctx.strokeStyle = '#FFDB00';
        ctx.strokeRect(10, 30, 300, 142);

        ctx.fillStyle = '#FFDB00';
        ctx.font = 'bold 7px monospace';
        ctx.fillText('RK  PLAYER          TIME    SCORE   BAC', 18, 44);
        ctx.fillStyle = '#555555';
        ctx.fillRect(16, 48, 288, 1);

        this.eventResults.forEach((r, idx) => {
            const y = 61 + idx * 14;
            const player = this.lobby.players.find(p => p.id === r.player_id);
            const bac = (player?.promille ?? 0).toFixed(1);

            ctx.fillStyle = idx === 0 ? '#FFDB00' : (r.sponsor?.ui_accent || '#FFFFFF');
            ctx.font = 'bold 7px monospace';
            if (r.sponsor) this.lobby.renderMiniFlag(ctx, r.sponsor, 28, y - 6);

            const name = r.player_name.padEnd(10, ' ').slice(0, 10);
            ctx.fillText(`${idx + 1}.`, 16, y);
            ctx.fillText(name, 42, y);
            ctx.fillText(`${r.raw_value.toFixed(2)}s`, 122, y);
            ctx.fillText(`${r.calculated_score.toFixed(1)}`, 188, y);
            ctx.fillText(`${bac}‰`, 250, y);
        });

        ctx.fillStyle = '#00FF00';
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('A: REMATCH  |  SPACE: BACK TO LOBBY', 160, 186);
        ctx.textAlign = 'left';
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

