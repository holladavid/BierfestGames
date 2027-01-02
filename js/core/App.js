import AtariRenderer from '../render/AtariRenderer.js';
import GameLoop from './GameLoop.js';
import UnifiedInput from '../input/UnifiedInput.js';
import ChiptuneSynth from '../audio/ChiptuneSynth.js';
import MusicPlayer from '../audio/MusicPlayer.js';
import AssetLoader from './AssetLoader.js';
import { fetchJson } from './fetchJson.js';
import StateMachine, { STATES } from './StateMachine.js';
import IntroAnimation from '../ui/IntroAnimation.js';
import LobbyManager from '../ui/LobbyManager.js';
import DisciplineRunner from '../disciplines/DisciplineRunner.js';
import { ALL_EVENTS, DISCIPLINES, eventsFor } from '../disciplines/registry.js';
import { KIDS_EVENTS } from '../disciplines/kids.js';
import { setKidsDay } from '../shared/kids/day.js';
import { drawGetReady } from '../shared/Overlays.js';
import { hitPractice } from '../shared/training/PracticeCard.js';
import { drawEventTable, drawOverallTable, writingTime } from '../ui/Standings.js';
import { CAT, drawCoveredTable } from '../ui/coveredSlate.js';
import { playCloths } from '../ui/prizegiving/sounds.js';
import { ANNOUNCEMENTS, playAnnouncement } from '../shared/inn/announcements.js';
import { playChalk, playDeal, playMeow } from '../shared/inn/sounds.js';
import ScoringScreen from '../ui/ScoringScreen.js';
import PrizeGiving from '../ui/PrizeGiving.js';
import BreakScreen from '../ui/BreakScreen.js';
import JukeboxScreen from '../ui/JukeboxScreen.js';
import TitleScreen from '../ui/TitleScreen.js';
import BookletReader from '../ui/BookletReader.js';
import { drawCompany, drawSquirrel } from '../ui/company.js';
import CheckScreen from '../ui/CheckScreen.js';
import ProgrammeScreen from '../ui/ProgrammeScreen.js';
import TrainingScreen from '../ui/TrainingScreen.js';
import OverlayMenu from '../ui/OverlayMenu.js';
import { summaryButtons, hitFooterButton } from '../shared/FooterButtons.js';
import Tournament from './Tournament.js';
import Programme from './Programme.js';
import Training from './Training.js';
import Records from './Records.js';
import Keepsake from './Keepsake.js';
import Cellar from './Cellar.js';
import SavedGame from './SavedGame.js';
import { reportError } from './ErrorBanner.js';
import { drawText } from '../render/PixelFont.js';
import Transition from '../render/Transition.js';
import { view } from '../render/view.js';
import FullScreen, { isInstalled } from './FullScreen.js';
import FullScreenButton from '../ui/FullScreenButton.js';
import { drawFullScreenTip, homeScreenCard } from '../ui/fullScreenHelp.js';

/** On the start screen, at the lower right: the way to the man from the testing office. */
const OFFICE = { x: 234, y: 178, w: 78, h: 14 };

/** In sessionStorage: this window has been opened again for a new edition. */
const TAPPED = 'bierfest-games.tapped';

/** What is to be heard from the little house while the game is paused. */
const FROM_THE_HOUSE = ['OCCUPIED!', 'NO PAPER!!', 'WHO TOOK THE LIGHT?', 'IS IT MY TURN?', 'THERE IS A GOOSE IN HERE!'];

/** For whoever only has to catch a bus. */
const GO_ON_LATER = 'THIS WIPES THE TAB. TO GO ON LATER, JUST CLOSE THE GAME.';

/** Where the tab is written, and what is on it then: the place at which they carry on (SavedGame.js). */
const RESUMED_AT = {
    [STATES.PLAYING]: 'turn', [STATES.BREAK]: 'turn', [STATES.JUDGES_SCORING]: 'judges', [STATES.SUMMARY]: 'standings', [STATES.PODIUM]: 'ceremony'
};

/** A letter on its own: with Ctrl or Cmd it belongs to the browser. */
const isPlain = (e) => !e.ctrlKey && !e.metaKey && !e.altKey;

/** localStorage, or null where the browser refuses it (private mode, blocked site data). */
function browserStorage() {
    try {
        return window.localStorage;
    } catch (_) {
        return null;
    }
}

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
        this.summaryTimer = 0;
        this.sponsors = [];
        this.musicAssets = {};
        this.stateMachine = new StateMachine();
        this.transition = new Transition(this.renderer);
        this.stateMachine.onChange = (next, previous) => {
            if (previous === STATES.PLAYING) this.runner.leave();
            if (previous === STATES.BREAK) this.musicPlayer.stop();
            if (previous === STATES.TRAINING) this.trainingScreen.leave();
            if (previous === STATES.PROGRAMME) this.programmeScreen.leave();
            if (previous === STATES.CHECK) this.checkScreen.leave();
            if (previous === STATES.JUDGES_SCORING) this.scoringScreen.leave();
            if (next !== STATES.INTRO) this.transition.start(); // the intro has blinds of its own
            this.keepTheDay(next);
            if (RESUMED_AT[next] && !this.training.active) this.savedGame.save(this.tournament, RESUMED_AT[next]);
        };
        this.tournament = new Tournament();
        this.records = new Records(browserStorage());
        this.training = new Training(DISCIPLINES, browserStorage());
        this.programme = new Programme(DISCIPLINES, browserStorage(), Math.random, KIDS_EVENTS);
        this.keepsake = new Keepsake(browserStorage());
        this.savedGame = new SavedGame({ storage: browserStorage(), disciplines: ALL_EVENTS, sponsors: () => this.sponsors });
        this.tab = null;         // what the title screen says of it: SavedGame.peek()
        this.cellar = new Cellar({ onFresh: () => this.tapFresh() }); // so that nobody needs a network
        this.menu = new OverlayMenu(this.renderer, this.synth, this.input);
        this.resumeTimer = 0; // short "get ready" after closing the pause menu

        // Boot & Loading State Variables
        this.isLoaded = false;
        this.sendAgain = null;   // while nobody is there who pays for it: the way to try once more
        this.blinkTimer = 0;

        this.title = new TitleScreen({
            renderer: this.renderer, musicPlayer: this.musicPlayer, isMobile: () => this.input.isMobileMode()
        });

        this.booklet = new BookletReader(this.synth); // lies on top of the title screen, and what is below waits

        // Direct WebAudio unlock inside real touch/pointer/key gesture (iOS Safari / Android Chrome!)
        this.input.onUserGesture = () => this.synth.resume();

        this.btnMute = document.getElementById('btn-mute');
        this.initMuteControl();
        this.initTitleShortcuts();
        this.btnPause = document.getElementById('btn-pause');
        this.initPauseControls();
        this.fullScreen = new FullScreen();
        this.fullScreenButton = new FullScreenButton(this.fullScreen, {
            isTyping: () => this.input.lettersTaken,
            explain: () => { if (!this.menu.isOpen) this.menu.open(homeScreenCard(navigator.language)); },
            onChange: () => this.pauseIfDrinking() // the picture has just changed its size
        });

        this.input.onCanvasTap = (vx, vy) => {
            if (this.menu.isOpen) return this.menu.handleCanvasTap(vx, vy);
            if (this.stateMachine.currentState === STATES.SUMMARY) return this.handleSummaryTap(vx, vy);
            if (this.stateMachine.currentState === STATES.PODIUM) return this.prizeGiving.handleCanvasTap(vx, vy);
            if (this.stateMachine.currentState === STATES.BREAK) return this.resumeTimer > 0 || this.breakScreen.handleCanvasTap(vx, vy);
            if (this.stateMachine.currentState === STATES.LOBBY && this.lobby) {
                return this.lobby.handleCanvasTap(vx, vy);
            }
            if (this.stateMachine.currentState === STATES.JUKEBOX && this.jukebox) {
                return this.jukebox.handleCanvasTap(vx, vy);
            }
            if (this.stateMachine.currentState === STATES.TRAINING) return this.trainingScreen.handleCanvasTap(vx, vy);
            if (this.stateMachine.currentState === STATES.PROGRAMME) return this.programmeScreen.handleCanvasTap(vx, vy);
            if (this.stateMachine.currentState === STATES.CHECK) return this.checkScreen.handleCanvasTap(vx, vy);
            if (this.stateMachine.currentState === STATES.BOOT) return this.callOffice(vx, vy);
            if (this.stateMachine.currentState === STATES.PLAYING && this.runner.practiceCard?.opened && hitPractice(vx, vy) === 'enough') {
                this.runner.choose('enough');
                return true;
            }
            if (this.stateMachine.currentState !== STATES.START_SCREEN) return false;
            // one of the other signs, or anywhere else: the big one, whatever the arrow keys have chosen
            this.openFromTitle(this.title.signAt(vx, vy) ?? this.title.main);
            return true;
        };

        // Register BOOT State (Shows System Info, Revision Number, Progress & Keypress Prompt)
        this.stateMachine.registerState(STATES.BOOT, {
            update: (dt, input) => {
                this.blinkTimer += dt;
                if (!['START', 'BUTTON_A', 'BUTTON_B'].some((button) => input.isJustPressed(button))) return;
                if (this.sendAgain) {
                    this.synth.playSelectSFX();
                    this.sendAgain();
                } else if (this.isLoaded) { // wait for explicit user input once loading hits 100%
                    this.synth.resume();
                    this.synth.playConfirmSFX();
                    if (new URLSearchParams(window.location.search).has('check')) this.stateMachine.transitionTo(STATES.CHECK);
                    // nobody who wants to go on with it has to see the show again
                    else this.stateMachine.transitionTo(this.tab?.fresh ? STATES.START_SCREEN : STATES.INTRO);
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
                const red = this.renderer.atari9BitToRgb([7, 2, 1]);

                // Subtle top & bottom Atari ST bezel rules
                ctx.fillStyle = amber;
                ctx.fillRect(view.left + 20, 18, view.width - 40, 1);
                ctx.fillRect(view.left + 20, 168, view.width - 40, 1);

                // Centered title & revision
                ctx.save();
                ctx.textAlign = 'center';

                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 10px monospace';
                drawText(ctx, 'BIERFEST GAMES', 160, 40);

                ctx.fillStyle = amber;
                ctx.font = 'bold 8px monospace';
                drawText(ctx, `SYSTEM REVISION ${this.version}`, 160, 54);

                // A system check, as every computer of 1988 did one. This one runs a village fair.
                ctx.font = '7px monospace';
                ctx.textAlign = 'left';
                const checks = [
                    { label: 'TENT POLES', state: 'STANDING', done: true },
                    { label: 'BEER', state: 'COLD', done: progress >= 0.5 && !this.sendAgain, not: 'STILL IN TOWN' },
                    { label: 'BRASS BAND', state: 'NEARLY IN TUNE', done: progress >= 1 },
                    { label: '3 JUDGES', state: 'BRIBED', done: this.sponsors.length > 0, not: 'NOBODY PAYS THEM' },
                    ...(this.tab ? [{ label: 'YOUR TAB', state: 'STILL OPEN', done: true }] : []),
                    ...(this.cellar.says ? [{ label: 'THE CELLAR', state: this.cellar.says, done: this.cellar.state === 'full', so: this.cellar.says }] : [])
                ];
                checks.forEach((chk, i) => {
                    const y = 66 + i * 8;
                    ctx.fillStyle = '#AAAAAA';
                    drawText(ctx, chk.label, 52, y);
                    const missing = !chk.done && this.sendAgain;
                    ctx.fillStyle = chk.done ? green : missing && chk.not ? red : amber;
                    ctx.textAlign = 'right';
                    drawText(ctx, chk.done ? chk.state : missing && chk.not ? chk.not : chk.so ?? '...', 268, y);
                    ctx.textAlign = 'left';
                });

                // Progress bar in 20 blocks: a mug that fills up, foam last
                const bx = 38;
                const by = 112;
                const bw = 244;
                const bh = 16;
                ctx.strokeStyle = '#FFFFFF';
                ctx.strokeRect(bx, by, bw, bh);

                const totalBlocks = 20;
                const filledBlocks = this.sendAgain ? 0 : Math.floor(progress * totalBlocks);
                for (let i = 0; i < filledBlocks; i++) {
                    ctx.fillStyle = i >= 17 ? '#FFFFFF' : gold;
                    ctx.fillRect(bx + 3 + i * 12, by + 3, 10, bh - 6);
                }

                // Centered status / always-readable prompt
                ctx.textAlign = 'center';
                if (this.sendAgain) {
                    ctx.font = 'bold 8px monospace';
                    ctx.fillStyle = red;
                    drawText(ctx, 'THE BREWERY CART HAS NOT COME.', 160, 143);
                    ctx.fillStyle = Math.floor(this.blinkTimer * 3) % 2 ? gold : '#FFFFFF';
                    drawText(ctx, this.input.isMobileMode() ? 'TAP TO SEND FOR IT AGAIN' : 'PRESS SPACE TO SEND FOR IT AGAIN', 160, 156);
                } else if (!this.isLoaded) {
                    ctx.fillStyle = '#CCCCCC';
                    ctx.font = 'bold 8px monospace';
                    drawText(ctx, `LOADING... ${Math.floor(progress * 100)}%`, 160, 146);
                } else {
                    const pulse = Math.floor(this.blinkTimer * 3) % 2 === 0;
                    ctx.fillStyle = pulse ? '#00FF00' : dimGreen;
                    ctx.font = 'bold 8px monospace';
                    drawText(ctx,
                        this.input.isMobileMode()
                            ? 'TAP THE SCREEN TO BEGIN'
                            : 'PRESS SPACE / START TO BEGIN',
                        160,
                        146
                    );
                    drawFullScreenTip(ctx, this.fullScreen, this.input.isMobileMode(), 161);
                }

                // Who has made it, with an acorn to pass the time
                drawSquirrel(ctx, 104, 173, { large: true, time: this.blinkTimer });
                drawCompany(ctx, 139, 185, gold);
                ctx.textAlign = 'left';
                ctx.fillStyle = '#777777';
                ctx.font = '7px monospace';
                drawText(ctx, '(C) 1988', 139, 195);
                if (this.isLoaded) this.drawOffice(ctx);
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
            this.assetLoader.loadManifest({ 'stadium_bg': 'assets/gfx/background/stadium_intro.png' })
        ]);

        // 2. Load Data & Music
        await Promise.all([
            this.loadSponsorsData(),
            this.loadMusicAssets()
        ]);
        while (!this.sponsors.length) { // no beer, no feast: nobody could choose who pays
            await new Promise((again) => { this.sendAgain = again; });
            this.sendAgain = null;
            await this.loadSponsorsData();
        }

        // Instantiate Components
        this.intro = new IntroAnimation(this.renderer, this.synth, this.musicPlayer, this.assetLoader);
        this.lobby = new LobbyManager(this.renderer, this.synth, this.musicPlayer, this.sponsors, this.input, this.musicAssets.funiculi);
        this.lobby.lastFeast = () => this.keepsake.looks;
        this.runner = new DisciplineRunner({
            renderer: this.renderer,
            synth: this.synth,
            musicPlayer: this.musicPlayer,
            records: this.records,
            recordTrack: this.musicAssets.ein_prosit,
            partyTrack: this.musicAssets.title_waltz,
            isMobile: () => this.input.isMobileMode()
        });
        this.scoringScreen = new ScoringScreen(this.renderer, this.synth, this.input);
        this.breakScreen = new BreakScreen(this.renderer, this.synth, this.musicPlayer);
        this.prizeGiving = new PrizeGiving({
            renderer: this.renderer, synth: this.synth, musicPlayer: this.musicPlayer, input: this.input,
            tracks: () => this.musicAssets, cut: () => this.transition.start(), table: (time) => this.renderFinalTable(time),
            keep: (looks) => this.keepsake.keep(looks)
        });
        this.podium = this.prizeGiving.podium;
        this.jukebox = new JukeboxScreen(
            this.renderer,
            this.synth,
            this.musicPlayer,
            this.sponsors,
            this.musicAssets,
            this.input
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

        this.trainingScreen = new TrainingScreen({
            renderer: this.renderer, synth: this.synth, musicPlayer: this.musicPlayer, training: this.training, records: this.records,
            isMobile: () => this.input.isMobileMode(), titleTrack: () => this.titleTrack()
        });
        this.stateMachine.registerState(STATES.TRAINING, {
            onEnter: () => {
                this.training.leave();
                this.trainingScreen.enter();
            },
            update: (dt, input) => {
                this.trainingScreen.update(dt, input);
                if (this.trainingScreen.choice === 'go') {
                    this.training.start(this.sponsors);
                    this.stateMachine.transitionTo(STATES.PLAYING);
                } else if (this.trainingScreen.choice === 'title') {
                    this.stateMachine.transitionTo(STATES.START_SCREEN);
                }
            },
            render: () => this.trainingScreen.render()
        });

        this.summaryLockTimer = 0;

        // Register States
        this.stateMachine.registerState(STATES.INTRO, {
            onEnter: () => {
                this.intro.reset(
                    this.titleTrack(),
                    this.musicAssets.einzug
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
            onEnter: () => {
                this.tab = this.savedGame.peek();
                this.title.enter(this.tab);
                if (this.tab) playDeal(this.synth, 1);
                this.playTitleMusic();
            },
            update: (dt, input) => {
                this.title.update(dt);
                const [left, right] = ['BUTTON_A', 'BUTTON_B'].map((button) => input.isJustPressed(button));
                if (input.isJustPressed('START') || (input.isMobileMode() && (left || right))) this.openFromTitle(this.title.choice);
                else if (left !== right) { // a keyboard or a gamepad
                    this.title.choose(right ? 1 : -1);
                    this.synth.playSelectSFX();
                }
            },
            render: () => this.title.render()
        });

        // STATES.LOBBY ersetzen:
        this.stateMachine.registerState(STATES.LOBBY, {
            onEnter: () => {
                this.training.leave();
                this.musicPlayer.stop();
                this.lobby.enter();
            },
            update: (dt, input) => {
                this.lobby.update(dt, input);
                if (this.lobby.isReadyToStart) {
                    const asked = eventsFor(window.location.search);
                    if (asked) this.startTournament(asked);
                    else this.stateMachine.transitionTo(STATES.PROGRAMME);
                } else if (this.lobby.wantsTitle) {
                    this.stateMachine.transitionTo(STATES.START_SCREEN);
                }
            },
            render: () => this.lobby.render()
        });

        this.programmeScreen = new ProgrammeScreen({
            renderer: this.renderer, synth: this.synth, musicPlayer: this.musicPlayer, programme: this.programme,
            isMobile: () => this.input.isMobileMode(), tune: () => ({ track: this.lobby.tune, beat: this.lobby.tuneBeat })
        });
        this.stateMachine.registerState(STATES.PROGRAMME, {
            onEnter: () => this.programmeScreen.enter(this.lobby.players),
            update: (dt, input) => {
                this.programmeScreen.update(dt, input);
                if (this.programmeScreen.choice === 'go') this.startTournament(this.programmeScreen.events);
                else if (this.programmeScreen.choice === 'back') this.stateMachine.transitionTo(STATES.LOBBY);
            },
            render: () => this.programmeScreen.render()
        });

        this.stateMachine.registerState(STATES.BREAK, {
            onEnter: () => this.breakScreen.start({
                player: this.tournament.drinker,
                next: this.tournament.event,
                drink: (player) => this.tournament.drink(player),
                track: this.titleTrack()
            }),
            update: (dt, input) => {
                this.breakScreen.update(dt, input);
                if (!this.breakScreen.done) return;
                this.tournament.leaveBreak(this.breakScreen.player);
                this.startTurn(); // in a duel the other one may be thirsty, too
            },
            render: () => this.breakScreen.render(this.input.isMobileMode())
        });

        this.stateMachine.registerState(STATES.PLAYING, {
            onEnter: () => {
                if (this.training.active) {
                    this.runner.start(this.training.discipline, this.training.activePlayers, 0, null, this.training);
                    return;
                }
                const { event, activePlayers, eventNumber, leader, players, events } = this.tournament;
                this.runner.start(event, activePlayers, eventNumber, leader, null, { field: players.length, events: events.length });
            },
            update: (dt, input) => {
                this.runner.update(dt, input);
                if (this.training.active) {
                    if (this.runner.done) this.trainOn(this.runner.choice === 'again');
                } else if (this.runner.done && this.tournament.activePlayer) {
                    this.tournament.recordRun(this.runner.results);
                    this.stateMachine.transitionTo(STATES.JUDGES_SCORING);
                }
            },
            render: () => this.runner.render(this.renderer.ctx)
        });

        this.stateMachine.registerState(STATES.JUDGES_SCORING, {
            onEnter: () => {
                const { jury, isLastJury, event } = this.tournament;
                this.scoringScreen.show(jury, isLastJury, event, this.tournament.juryMode());
            },
            update: (dt, input) => {
                this.scoringScreen.update(dt, input);
                if (this.scoringScreen.isFinished()) {
                    this.tournament.confirmScores(this.scoringScreen.getScores());
                    if (this.tournament.jury.length) this.stateMachine.transitionTo(STATES.JUDGES_SCORING); // the next two of the table
                    else this.showNextTurn();
                }
            },
            render: () => this.scoringScreen.render()
        });

        this.stateMachine.registerState(STATES.SUMMARY, {
            onEnter: () => {
                // Everybody skipped the event just played: only the overall table has something to show
                this.showStandings(this.tournament.results.length > 0 ? 'event' : 'overall');
            },
            update: (dt, input) => {
                this.summaryTimer += dt;
                if (this.summaryTimer >= this.newsAt) {
                    this.newsAt = Infinity;
                    (this.isSlateCovered ? playMeow : playAnnouncement)(this.synth);
                }
                if (this.summaryLockTimer > 0) this.summaryLockTimer = Math.max(0, this.summaryLockTimer - dt);
                if (this.summaryLockTimer <= 0) {
                    if (input.isJustPressed('BUTTON_A')) {
                        this.synth.playSelectSFX();
                        this.confirmRematch();
                    } else if (input.isJustPressed('BUTTON_B')) {
                        this.synth.playSelectSFX();
                        this.leaveStandings();
                    } else if (input.isJustPressed('START')) {
                        this.synth.playConfirmSFX();
                        this.continueFromStandings();
                    }
                }
            },
            render: () => this.renderStandings()
        });

        this.stateMachine.registerState(STATES.PODIUM, {
            onEnter: () => this.prizeGiving.start(this.ceremonyResults(), this.tournament.players, { short: this.tournament.encore, book: this.tournament }),
            update: (dt, input) => {
                const { prizeGiving } = this;
                prizeGiving.update(dt, input);
                if (prizeGiving.exitAction === 'REMATCH') {
                    prizeGiving.exitAction = null;
                    this.confirmRematch();
                } else if (prizeGiving.exitAction === 'LOBBY') {
                    this.endTournament();
                }
                if (prizeGiving.isOver && this.savedGame.isOpen) this.savedGame.clear(); // everybody has seen it
            },
            render: () => this.prizeGiving.render()
        });

        this.checkScreen = new CheckScreen(this, { storage: browserStorage() });
        this.stateMachine.registerState(STATES.CHECK, {
            onEnter: () => this.checkScreen.enter(),
            update: (dt, input) => {
                this.checkScreen.update(dt, input);
                if (this.checkScreen.wantsExit) this.stateMachine.transitionTo(STATES.START_SCREEN);
            },
            render: () => this.checkScreen.render()
        });

        // Assets & System Ready! Activate Press Start Prompt on BOOT Screen
        this.tab = this.savedGame.peek();
        this.isLoaded = true;
        this.loadedAt = performance.now();
        this.cellar.open();
        if (isInstalled(window)) navigator.storage?.persist?.().catch(() => {}); // on the home screen: please do not tidy up
    }

    /** It is the children's day as long as their contest lasts, and then until somebody wants something else of the innkeeper (ui/ProgrammeScreen.js). */
    keepTheDay(next) {
        const kids = RESUMED_AT[next] ? !this.training.active && this.tournament.kids : [STATES.LOBBY, STATES.PROGRAMME].includes(next) && this.programme.forKids;
        setKidsDay(kids);
        if (this.runner) this.runner.recordTrack = (kids && this.musicAssets.hoch) || this.musicAssets.ein_prosit;
    }

    /** A new edition is in the cellar. Whoever has not begun yet gets it at once, everybody else at the next start. */
    tapFresh() {
        this.title.announce('A FRESH BARREL HAS COME IN. IT WILL BE TAPPED THE NEXT TIME THE GAME STARTS.');
        if (this.stateMachine.currentState !== STATES.BOOT) return;
        try {
            if (window.sessionStorage.getItem(TAPPED)) return; // once is enough, even if the server cannot make up its mind
            window.sessionStorage.setItem(TAPPED, '1');
        } catch (_) {
            return;
        }
        window.location.reload();
    }

    /** A tap on the small print of the start screen. False for everywhere else: that means START. */
    callOffice(vx, vy) {
        const { x, y, w, h } = OFFICE;
        if (!this.isLoaded || vx < x - 2 || vx > x + w + 6 || vy < y - 3 || vy > y + h + 8) return false;
        this.synth.resume();
        this.synth.playConfirmSFX();
        this.stateMachine.transitionTo(STATES.CHECK);
        return true;
    }

    drawOffice(ctx) {
        const { x, y, w, h } = OFFICE;
        ctx.strokeStyle = this.renderer.atari9BitToRgb([3, 3, 3]);
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        ctx.fillStyle = '#AAAAAA';
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, this.input.isMobileMode() ? 'TEST THE DEVICE' : 'T: TEST DEVICE', x + w / 2, y + 10, w - 4);
        ctx.textAlign = 'left';
    }

    async loadSponsorsData() {
        try {
            const { sponsors = [] } = await fetchJson('./data/sponsors.json');

            // Preload the full looping anthems (falls back gracefully to inline chiptune_anthem)
            await Promise.all(
                sponsors.map(async (sponsor) => {
                    if (!sponsor.anthem_file) return;
                    try {
                        sponsor.anthemData = await fetchJson(sponsor.anthem_file);
                        this.musicPlayer.registerTrack(sponsor.id, sponsor.anthemData);
                    } catch (err) {
                        console.warn(`Could not load anthem for ${sponsor.id}:`, err);
                    }
                })
            );
            this.sponsors = sponsors;
        } catch (err) {
            console.warn('Could not load the sponsors:', err);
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
            if (e.code === 'KeyM' && isPlain(e) && !this.input.lettersTaken && e.target?.tagName !== 'INPUT') {
                this.synth.resume();
                this.synth.toggleMute();
                updateLabel();
            }
        });

        updateLabel();
    }

    /** The letters on the small signs of the title screen. */
    initTitleShortcuts() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyT' && isPlain(e) && this.isLoaded && this.stateMachine.currentState === STATES.BOOT) {
                this.callOffice(OFFICE.x, OFFICE.y);
                return;
            }
            const sign = { KeyG: 'guide', KeyI: 'intro', KeyJ: 'jukebox', KeyT: 'training', ...(this.title.tab && { KeyN: 'signup', KeyC: 'carry' }) }[e.code];
            if (!sign || !isPlain(e) || this.menu.isOpen || this.booklet.isOpen || this.stateMachine.currentState !== STATES.START_SCREEN) return;
            e.preventDefault();
            this.synth.resume();
            this.openFromTitle(sign);
        });
    }

    /** SIGN UP, or one of the small signs below it. */
    openFromTitle(sign) {
        if (sign === 'guide') return this.booklet.open();
        this.synth.playConfirmSFX();
        if (sign === 'carry' && this.carryOn()) return;
        this.stateMachine.transitionTo({ signup: STATES.LOBBY, training: STATES.TRAINING, jukebox: STATES.JUKEBOX, intro: STATES.INTRO }[sign] ?? STATES.LOBBY);
    }

    /** The tab is still open: the tournament goes on where it was. False if there is nothing to go on with. */
    carryOn() {
        const game = this.savedGame.load();
        if (!game) return false;
        const { stage, state, memory } = game;
        this.training.leave();
        this.musicPlayer.stop();
        this.tournament.resume(state);
        this.tournament.event.memory?.give(memory);
        this.lobby.players = state.players; // and they are in the sign-up book again
        if (stage === 'turn') this.startTurn();
        else this.stateMachine.transitionTo(Object.keys(RESUMED_AT).find((name) => RESUMED_AT[name] === stage));
        return true;
    }

    /** It is over, or has been called off: the tab is torn up, and it is back to the book. */
    endTournament() {
        this.savedGame.clear();
        this.stateMachine.transitionTo(STATES.LOBBY);
    }

    /** Training: another go at once, or back to the slate. */
    trainOn(again) {
        if (again) this.training.repeat();
        this.stateMachine.transitionTo(again ? STATES.PLAYING : STATES.TRAINING);
    }

    titleTrack() {
        return this.musicAssets.title_waltz || this.musicAssets.intro_theme;
    }

    /** The waltz carries on from the intro; coming back from a menu starts it again. */
    playTitleMusic() {
        const track = this.titleTrack();
        if (!track) return;
        if (this.musicPlayer.isPlaying && this.musicPlayer.currentTrackId === track.id) return;
        this.musicPlayer.playTrack(track, 0.0, { loop: true });
    }

    async loadMusicAssets() {
        const tracks = {
            intro_theme: './data/music/intro_theme.json',
            einzug: './data/music/einzug.json',
            title_waltz: './data/music/title_waltz.json',
            funiculi: './data/music/funiculi.json',
            bossa_noagerl: './data/music/bossa_noagerl.json',
            ein_prosit: './data/music/ein_prosit.json',
            bier_her: './data/music/bier_her.json',
            mass_lift: './data/music/mass_lift.json',
            holzhackerbuam: './data/music/holzhackerbuam.json',
            augustin: './data/music/augustin.json',
            landmann: './data/music/landmann.json',
            cancan: './data/music/cancan.json',
            wellen: './data/music/wellen.json',
            wellen_retour: './data/music/wellen_retour.json',
            morgenstimmung: './data/music/morgenstimmung.json',
            radetzky: './data/music/radetzky.json',
            hoch: './data/music/hoch.json',
            gute_nacht: './data/music/gute_nacht.json'
        };

        await Promise.all(
            Object.entries(tracks).map(async ([key, url]) => {
                try {
                    this.musicAssets[key] = await fetchJson(url);
                    this.musicPlayer.registerTrack(key, this.musicAssets[key]);
                } catch (err) {
                    console.warn(`Could not load ${url}`, err);
                }
            })
        );
    }

    update(dt) {
        this.input.update();
        this.transition.update(dt);
        if (this.booklet.isOpen) return this.booklet.update(this.input);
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
        const state = this.stateMachine.currentState;
        this.fullScreenButton.update(state === STATES.BOOT || state === STATES.START_SCREEN);
    }

    render() {
        if (this.booklet.isOpen) return; // nobody sees it, and the battery is glad
        this.stateMachine.render();
        this.transition.render();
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
        // and the title waltz should not keep playing from a pocket.
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.pauseIfRunning();
            const cardMusic = [STATES.PLAYING, STATES.BREAK].includes(this.stateMachine.currentState) || ['ein_prosit', 'hoch'].includes(this.musicPlayer.currentTrackId);
            if (document.hidden && cardMusic) this.musicPlayer.stop();
            if (this.stateMachine.currentState === STATES.LOBBY) this.lobby.setHidden(document.hidden);
            if (this.stateMachine.currentState === STATES.TRAINING) this.trainingScreen.setHidden(document.hidden);
            if (this.stateMachine.currentState === STATES.PROGRAMME) this.programmeScreen.setHidden(document.hidden);
            if (this.stateMachine.currentState === STATES.CHECK) this.checkScreen.setHidden(document.hidden);
            if (this.stateMachine.currentState === STATES.PODIUM) this.prizeGiving.setHidden(document.hidden);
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
        return s === STATES.PLAYING || s === STATES.JUDGES_SCORING || s === STATES.BREAK;
    }

    pauseIfRunning() {
        if (this.canPause() && !this.menu.isOpen) this.openPauseMenu();
    }

    /** Only while the clock runs or is about to: on a rules card a change of the picture disturbs nobody. */
    pauseIfDrinking() {
        const running = this.stateMachine.currentState === STATES.PLAYING && ['WARMUP', 'COUNTDOWN', 'PLAYING'].includes(this.runner.phase);
        if (running) this.pauseIfRunning();
    }

    updatePauseButton() {
        if (!this.btnPause) return;
        const hidden = !this.canPause() || this.menu.isOpen;
        if (this.btnPause.hidden !== hidden) this.btnPause.hidden = hidden;
        this.renderer.setPausable(this.canPause());
    }

    openPauseMenu() {
        const inRun = this.stateMachine.currentState === STATES.PLAYING;
        if (inRun && this.training.active) return this.openTrainingMenu();
        const inBreak = this.stateMachine.currentState === STATES.BREAK;
        const name = inBreak ? this.breakScreen.player.name : this.tournament.turnName;
        this.resumeTimer = 0;
        if (inRun) this.runner.run.onPause();
        else if (!inBreak) this.scoringScreen.onPause();
        const note = inRun ? `THE CLOCK WAITS FOR ${name}` : inBreak ? `THE BOTTLE WAITS FOR ${name}` : 'THE JUDGES WOULD LIKE TO GO, TOO';
        this.menu.open({
            title: 'PEE BREAK',
            note,
            caller: { who: 'house', says: FROM_THE_HOUSE[Math.floor(Math.random() * FROM_THE_HOUSE.length)] },
            options: [
                { label: 'RESUME', run: () => this.resume() },
                // A finished run already counts; only an unfinished one can be skipped
                ...(inBreak || (inRun && this.runner.phase !== 'FINISHED')
                    ? [{ label: this.tournament.activePlayers.length < 2 ? 'SKIP PLAYER' : this.tournament.event.duel ? 'SKIP DUEL' : 'SKIP TABLE', run: () => this.confirmSkip() }] : []),
                { label: this.tournament.events.length > 1 ? 'END GAME' : 'ABORT EVENT', run: () => this.confirmAbort(), bad: true }
            ],
            onCancel: () => this.resume()
        });
    }

    /** Nothing gets lost here, so nothing has to be confirmed. */
    openTrainingMenu() {
        this.resumeTimer = 0;
        this.runner.run.onPause();
        this.menu.open({
            title: 'PEE BREAK',
            note: `NOBODY WAITS FOR ${this.training.turnName}`,
            caller: { who: 'house', says: 'WE OPEN AT TEN!' },
            options: [
                { label: 'RESUME', run: () => this.resume() },
                { label: 'START OVER', run: () => this.trainOn(true) },
                { label: 'ENOUGH', run: () => this.trainOn(false), bad: true }
            ],
            onCancel: () => this.resume()
        });
    }

    resume() {
        // Mid-run the player needs a moment to get the thumbs back into place.
        const midRun = this.stateMachine.currentState === STATES.PLAYING && this.runner.phase === 'PLAYING';
        this.resumeTimer = midRun ? 1.5 : 0;
    }

    confirmSkip() {
        const back = () => this.openPauseMenu();
        this.menu.open({
            title: `SKIP ${this.tournament.turnName || 'PLAYER'}?`,
            note: 'NO SCORE FOR THIS TURN. THE BAND DRINKS THE BEER.',
            caller: { who: 'host', says: 'LEGS GONE ALREADY?' },
            options: [
                { label: 'NO, STAY', run: back },
                {
                    label: 'SKIP',
                    bad: true,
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
        const several = this.tournament.events.length > 1;
        this.menu.open({
            title: 'CLOSING TIME?',
            note: this.savedGame.isOpen ? GO_ON_LATER : several ? 'ALL SCORES ARE WIPED, BACK TO THE SIGN-UP BOOK' : 'THE SCORES ARE WIPED, BACK TO THE SIGN-UP BOOK',
            caller: { who: 'host', says: 'AND WHO PAYS FOR ALL THIS?' },
            options: [
                { label: 'ONE MORE ROUND', run: back },
                {
                    label: 'END IT',
                    bad: true,
                    run: () => {
                        this.tournament.abortEvent();
                        this.endTournament();
                    }
                }
            ],
            onCancel: back
        });
    }

    /**
     * After the ceremony a rematch plays the whole tournament again,
     * from the standings only the event just finished.
     */
    confirmRematch() {
        const several = this.tournament.events.length > 1;
        const whole = several && this.stateMachine.currentState === STATES.PODIUM;
        let note = 'THE SLATE IS WIPED CLEAN';
        if (several) note = whole ? 'ALL EVENTS START OVER' : `${this.tournament.event.name} IS PLAYED AGAIN`;
        this.menu.open({
            title: 'ANOTHER ROUND?',
            note,
            caller: { who: 'host', says: 'I HAVE JUST TAPPED A NEW ONE!' },
            options: [
                { label: 'NO, THANKS', run: () => {} },
                { label: 'REMATCH', run: () => this.rematch(whole), bad: true }
            ]
        });
    }

    /** START on the tables leads to: the overall table, the next event or the ceremony. */
    get afterStandings() {
        if (this.standingsPage === 'event' && this.tournament.finishedEvents > 1) return 'TOTALS';
        return this.tournament.hasNextEvent ? 'NEXT EVENT' : 'PRIZE-GIVING';
    }

    /** Everything has been played: who has won is said on the podium (ui/coveredSlate.js). */
    get isSlateCovered() { return this.standingsPage === 'overall' && !this.tournament.hasNextEvent; }

    showStandings(page) {
        this.standingsPage = page;
        this.summaryTimer = 0;
        this.summaryLockTimer = 0.8; // a double tap must not skip the table
        this.news = Math.floor(Math.random() * ANNOUNCEMENTS.length);
        if (this.isSlateCovered) {
            playCloths(this.synth);
            this.newsAt = CAT.out;
            return;
        }
        const rows = page === 'event' ? this.tournament.results.length : this.tournament.standings().length;
        playChalk(this.synth, 0.25, rows * 0.16);
        this.newsAt = rows < 7 ? writingTime(rows) + 0.4 : Infinity; // with more names there is no room for it
    }

    continueFromStandings() {
        const next = this.afterStandings;
        if (next === 'TOTALS') {
            this.transition.start();
            this.showStandings('overall');
        } else if (next === 'NEXT EVENT') {
            this.tournament.nextEvent();
            this.startTurn();
        } else {
            this.stateMachine.transitionTo(STATES.PODIUM);
        }
    }

    /** B on the tables. With events still to come this ends the tournament, so ask. */
    leaveStandings() {
        if (!this.tournament.hasNextEvent) {
            this.endTournament();
            return;
        }
        const left = this.tournament.events.length - this.tournament.eventNumber;
        this.menu.open({
            title: 'CLOSING TIME?',
            note: `${left} ${left === 1 ? 'EVENT' : 'EVENTS'} STILL TO PLAY.${this.savedGame.isOpen ? ' TO DO SO LATER, JUST CLOSE THE GAME.' : ''}`,
            caller: { who: 'host', says: 'BUT THE ROAST IS NOT EVEN OUT YET!' },
            options: [
                { label: 'NO, STAY', run: () => {} },
                { label: 'END IT', run: () => this.endTournament(), bad: true }
            ]
        });
    }

    /** One event ranks by its own table, several by the added-up scores. */
    ceremonyResults() {
        const { tournament } = this;
        if (tournament.finishedEvents <= 1) {
            return tournament.history.find((results) => results.length > 0) ?? [];
        }
        return tournament.standings().map(({ player, total }) => ({
            player_id: player.id,
            player_name: player.name,
            sponsor: player.sponsor,
            look: player.look,
            calculated_score: total
        }));
    }

    handleSummaryTap(vx, vy) {
        if (this.summaryLockTimer > 0) return true;
        const hit = hitFooterButton(summaryButtons(''), vx, vy);
        if (hit === 'rematch') {
            this.synth.playSelectSFX();
            this.confirmRematch();
        } else if (hit === 'lobby') {
            this.synth.playSelectSFX();
            this.leaveStandings();
        }
        // anywhere else (incl. the middle button): falls through as START = continue
        return hit === 'rematch' || hit === 'lobby';
    }

    renderResumeCountdown() {
        drawGetReady(this.renderer.ctx, Math.ceil(this.resumeTimer / 0.5));
    }

    renderStandings() {
        const page = {
            time: this.summaryTimer || 0,
            mobile: this.input.isMobileMode(),
            next: this.afterStandings,
            news: this.news
        };
        const { tournament } = this;
        if (this.isSlateCovered) drawCoveredTable(this.renderer, page);
        else if (this.standingsPage === 'event') {
            drawEventTable(this.renderer, {
                ...page,
                discipline: tournament.event,
                results: tournament.results,
                players: tournament.players
            });
        } else {
            drawOverallTable(this.renderer, {
                ...page,
                events: tournament.events,
                rows: tournament.standings(),
                played: tournament.finishedEvents
            });
        }
    }

    /** What was below the cloth, once everybody has been honoured. */
    renderFinalTable(time) {
        const { tournament: { events, history, players, finishedEvents: played }, renderer } = this;
        const page = { time, mobile: this.input.isMobileMode(), next: 'BACK', news: this.news ?? 0 };
        const only = history.findIndex((results) => results.length > 0); // one event ranks by its own table
        if (played > 1) drawOverallTable(renderer, { ...page, events, rows: this.tournament.standings(), played });
        else drawEventTable(renderer, { ...page, discipline: events[only], results: history[only], players });
    }

    /** What the slate says is what is played: a new tournament, everybody sober again. */
    startTournament(events = DISCIPLINES) {
        this.tournament.begin(this.lobby.players, events);
        this.startTurn();
    }

    /** From the second event on there is time to go behind the tent first. */
    startTurn() {
        this.stateMachine.transitionTo(this.tournament.hasBreak ? STATES.BREAK : STATES.PLAYING);
    }

    /** Another go for the same players, promille and all. */
    rematch(whole = false) {
        if (this.stateMachine.currentState === STATES.PODIUM) this.tournament.encore = true; // the next prize-giving is a short one
        if (whole) this.tournament.restart();
        else this.tournament.startEvent();
        this.startTurn();
    }

    showNextTurn() {
        if (!this.tournament.isEventOver) {
            this.startTurn();
        } else if (this.tournament.finishedEvents > 0) {
            this.stateMachine.transitionTo(STATES.SUMMARY);
        } else if (this.tournament.hasNextEvent) { // nobody wanted this one, and nobody has a score yet: there are others
            this.tournament.nextEvent();
            this.startTurn();
        } else {
            this.endTournament(); // everybody was skipped
        }
    }

    updateMobileControls() {
        const s = this.stateMachine.currentState;
        const set = (mode, labels) => {
            this.input.setCanvasMode(mode);
            this.input.setTouchLabels(labels);
        };

        if (this.menu.isOpen) {
            const choice = this.menu.menu.options.length > 1;
            set('start', { a: choice ? '<' : '—', start: 'OK', b: choice ? '>' : '—' });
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
        } else if (s === STATES.TRAINING) {
            const { mode, labels } = this.trainingScreen.controls();
            set(mode, labels);
        } else if (s === STATES.LOBBY) {
            const mode = this.lobby?.mode;
            if (mode === 'FIGURE' || mode === 'SPONSOR') {
                set('split', { a: '◀', start: 'PICK', b: '▶' });
            } else {
                set('split', { a: '◀', start: 'OK', b: '▶' });
            }
        } else if (s === STATES.PROGRAMME) {
            const { mode, labels } = this.programmeScreen.controls();
            set(mode, labels);
        } else if (s === STATES.CHECK) {
            const { mode, labels } = this.checkScreen.controls();
            set(mode, labels);
        } else if (s === STATES.BREAK) {
            set('start', this.breakScreen.controls());
        } else if (s === STATES.PLAYING) {
            const { mode, labels } = this.runner.controls();
            set(mode, labels);
        } else if (s === STATES.JUDGES_SCORING) {
            set(...this.scoringScreen.controls());
        } else if (s === STATES.SUMMARY) {
            const next = this.afterStandings === 'NEXT EVENT' ? 'NEXT' : this.afterStandings;
            set('start', { a: 'REMATCH', start: next, b: 'SIGN-UP' }); // canvas tap = continue
        } else if (s === STATES.PODIUM) {
            const { mode, labels } = this.prizeGiving.controls();
            set(mode, labels);
        } else if (s === STATES.JUKEBOX) {
            set('split', { a: 'PREV', start: '+0.8 BAC', b: 'NEXT' }); 
        }   
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
