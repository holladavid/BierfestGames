import { getLook } from '../shared/athlete/looks.js';
import { riseOf, shouldersUp } from '../shared/athlete/builds.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { drawAura } from '../shared/athlete/quirks.js';
import { drawWavingFlag } from '../shared/Flags.js';
import { drawMug } from '../shared/Mug.js';
import BrassBand from '../shared/tent/BrassBand.js';
import { pretzel } from '../shared/tent/hangings.js';
import { PODIUM_BUTTONS, drawFooterButtons, hitFooterButton } from '../shared/FooterButtons.js';
import GoldenBeer from './GoldenBeer.js';
import { AWARD_AT, FALL, drawMedal, medalHeight } from './medals.js';
import {
    BAND, MAST, SPOTS, drawBandstand, drawBoards, drawFairground, drawMast, drawPodium, drawTable
} from './ceremonyStage.js';
import { drawVillage } from './prizegiving/villagers.js';
import { rgb } from '../render/palette.js';
import { painted } from '../render/painted.js';
import { drawText } from '../render/PixelFont.js';
import { view } from '../render/view.js';

// Fewer than three players: nobody shall say that a place on this podium was left empty
const STAND_INS = [null, { name: 'FULL MASS' }, { name: 'A PRETZEL' }];
const prize = painted(37, 31, (ctx) => ctx.drawImage(pretzel()(), 0, 0));
const HEART = { x: 5, y: 3 }; // the winner's hand during the anthem, from the middle of the shoulders
const FLAG = { from: 96, to: 31 }; // where it starts behind the band, and where it ends
const NAMED = 2.4;                 // s that the loudspeaker needs for the winner, before it has something to say about the anthem
const SILENT = { claps: () => false, together: () => false };

/**
 * The medal ceremony on the fairground, in the spirit of the great winter and summer games: the
 * three best in full size, medals from bronze to gold, the winner's flag going up while the band
 * plays the anthem, the slower and the more slurred the more the winner has had. It is the last picture of the
 * prize-giving (PrizeGiving.js), and only when the flag is up can anybody leave.
 */
export default class VictoryPodium {
    /** `applause` and `hats`: what the first row makes of it (prizegiving/). */
    constructor(renderer, synth, musicPlayer, input = null, { applause = SILENT, hats = null } = {}) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.input = input;
        this.applause = applause;
        this.hats = hats;
        this.beer = new GoldenBeer();
        this.band = new BrassBand(Math.random, BAND);

        this.standings = [];
        this.players = [];
        this.topThree = [];
        this.winner = null;
        this.winnerBac = 0.0;

        this.phase = 'OPENING'; // 'OPENING' | 'HOIST' | 'CELEBRATE'
        this.timer = 0;
        this.phaseTimer = 0;
        this.hoistProgress = 0; // 0..1
        this.anthemStarted = false;
        this.exitAction = null; // null | 'LOBBY' | 'REMATCH'
        this.actionLock = 0;

        this.awarded = 0; // medals handed over so far
        this.particles = [];
        this.fireworkTimer = 0;
        this.flash = null; // camera flash in the crowd
        this.nextFlashIn = 0.5;
    }

    start(eventResults = [], players = []) {
        this.musicPlayer?.stop();
        this.standings = Array.isArray(eventResults) ? eventResults : [];
        this.players = Array.isArray(players) ? players : [];

        // Enrich top 3 with current player promille
        this.topThree = this.standings.slice(0, 3).map(entry => {
            const p = this.players.find(pl => pl.id === entry.player_id);
            return {
                ...entry,
                promille: p ? p.promille : (entry.promille_added || 0)
            };
        });

        this.winner = this.topThree[0] || null;
        this.winnerBac = this.winner ? this.winner.promille : 0.0;

        this.phase = 'OPENING';
        this.timer = 0;
        this.phaseTimer = 0;
        this.hoistProgress = 0;
        this.awarded = 0;
        this.anthemStarted = false;
        this.exitAction = null;
        this.actionLock = 0;
        this.particles = [];
        this.fireworkTimer = 0;
        this.flash = null;
        this.nextFlashIn = 0.5;
        this.band.reset();

        this.playOpeningDrumroll();
        this.synth?.playCrowdCheerSFX?.(1.3);
    }

    playOpeningDrumroll() {
        this.band.roll();
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        for (let i = 0; i < 8; i++) {
            this.synth.playDrum(260, now + i * 0.11, 0.05, 0.10, null, 'snare');
        }
        this.synth.playDrum(110, now + 0.92, 0.16, 0.24, null, 'kick');
    }

    /** Verse and chorus, over and over for as long as the three stand there. */
    playExtendedAnthem(sponsor, bac) {
        if (!sponsor || !this.musicPlayer) return;
        this.musicPlayer.playSponsorAnthem(sponsor, bac, {
            loop: true,
            startAtChorus: false
        });
    }

    update(dt, input) {
        this.timer += dt;
        this.phaseTimer += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);

        this.awardMedals();

        // Phase flow: OPENING -> HOIST -> CELEBRATE
        if (this.phase === 'OPENING' && this.phaseTimer >= 1.15) {
            this.phase = 'HOIST';
            this.phaseTimer = 0;
            this.startAnthem();
        } else if (this.phase === 'HOIST') {
            // Drunken tempo slows hoist down slightly too!
            const drunkFactor = Math.min(this.winnerBac / 3.0, 1.0);
            const hoistDuration = 4.6 + drunkFactor * 2.2;
            this.hoistProgress = Math.min(1, this.phaseTimer / hoistDuration);

            if (this.hoistProgress >= 1) {
                this.celebrate();
            }
        } else if (this.phase === 'CELEBRATE') {
            this.fireworkTimer += dt;
            const interval = this.musicPlayer?.isChorus?.() ? 0.65 : 1.15;
            if (this.fireworkTimer >= interval) {
                this.fireworkTimer = 0;
                const left = view.left + 36;
                this.spawnFirework(left + Math.random() * (view.width - 72), 34 + Math.random() * 40);
            }
        }

        this.band.update(dt, { notes: this.musicPlayer?.getNotes?.() ?? null, beat: this.musicPlayer?.isPlaying ? this.pulse() : null });

        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt;
        });
        this.particles = this.particles.filter(p => p.life > 0 && p.y < 180);

        this.updateCameraFlashes(dt);

        // User controls, once everybody has been honoured
        if (this.phase === 'CELEBRATE' && this.actionLock <= 0) {
            if (input.isJustPressed('BUTTON_A')) {
                this.synth.playSelectSFX();
                this.exitAction = 'REMATCH'; // App asks first, so the music keeps playing
            } else if (input.isJustPressed('START')) this.leave();
        }
    }

    leave() {
        this.musicPlayer?.stop();
        this.synth.playConfirmSFX();
        this.exitAction = 'LOBBY';
    }

    /** The flag is up. From now on there are signs, but whoever is still clapping shall not press one by accident. */
    celebrate() {
        this.phase = 'CELEBRATE';
        this.phaseTimer = 0;
        this.actionLock = 1;
        this.spawnFirework(80, 56);
        this.spawnFirework(196, 48);
    }

    /** SHORTER, PLEASE: all medals are where they belong, and the flag as well. */
    hurry() {
        if (this.phase === 'CELEBRATE') return;
        this.timer = Math.max(this.timer, 1.15 + AWARD_AT[0] + FALL + 0.4);
        this.awarded = 3;
        this.hoistProgress = 1;
        this.startAnthem();
        this.celebrate();
    }

    /** The phone has been in a pocket: the band begins again. */
    resume() {
        if (this.anthemStarted) this.playExtendedAnthem(this.winner?.sponsor, this.winnerBac);
    }

    startAnthem() {
        if (this.anthemStarted || !this.winner?.sponsor) return;
        this.anthemStarted = true;
        this.playExtendedAnthem(this.winner.sponsor, this.winnerBac);
    }

    /** One of the two signs, and nothing else. */
    handleCanvasTap(vx, vy) {
        if (this.actionLock > 0) return true;
        const hit = hitFooterButton(PODIUM_BUTTONS, vx, vy);
        if (hit === 'rematch') {
            this.synth.playSelectSFX();
            this.exitAction = 'REMATCH';
        } else if (hit === 'lobby') this.leave();
        return hit !== null;
    }

    /** Seconds since the anthem began; negative before. */
    sinceAnthem() {
        return this.anthemStarted || this.phase !== 'OPENING' ? this.timer - 1.15 : -1;
    }

    /** Bronze, silver, gold: a bell, a hop of joy, and for the winner a cheer. */
    awardMedals() {
        const rank = 2 - this.awarded;
        if (rank < 0 || this.sinceAnthem() < AWARD_AT[rank] + FALL) return;
        this.awarded++;
        if (!this.topThree[rank] && !STAND_INS[rank]) return;
        const spot = SPOTS[rank];
        const colours = [['#FFDB00', '#FFFFFF'], ['#FFFFFF', '#B6DBFF'], ['#FF9224', '#FFDB6D']][rank];
        for (let i = 0; i < 10; i++) {
            const angle = (i / 10) * Math.PI * 2;
            this.particles.push({
                x: spot.x, y: spot.y - 37, vx: Math.cos(angle) * 34, vy: Math.sin(angle) * 34 - 8,
                gravity: 40, size: 2, life: 0.5, css: colours[i % 2]
            });
        }
        if (!this.synth?.ctx) return;
        const now = this.synth.ctx.currentTime;
        const bells = [[1046.5, 1318.5, 1568], [880, 1108.7], [698.5, 880]][rank];
        bells.forEach((pitch, i) => this.synth.playTone(pitch, now + i * 0.07, 0.4, 0.16, 0, 'marimba'));
        if (rank === 0) this.synth.playCrowdCheerSFX?.(1.0);
    }

    /** The pulse of the anthem, or a steady one while it is silent. */
    pulse() {
        if (!this.musicPlayer?.isPlaying) return this.timer * 2;
        const jig = this.winner?.sponsor?.anthemData?.meter === '6/8';
        return this.musicPlayer.getCurrentBeat() / (jig ? 1.5 : 1);
    }

    /** How far an athlete is off the ground: for joy at the medal, then with the beat. */
    hop(rank) {
        const joy = (this.sinceAnthem() - AWARD_AT[rank] - FALL) / 0.35;
        if (joy > 0 && joy < 1) return Math.round(Math.sin(joy * Math.PI) * 4);
        if (this.phase !== 'CELEBRATE') return 0;
        const beat = this.pulse();
        const up = Math.sin(Math.min(1, (beat % 1) * 2) * Math.PI);
        if (rank === 0) return Math.round(up * 2);
        return Math.floor(beat) % 2 === rank - 1 ? Math.round(up) : 0; // second and third in turn
    }

    updateCameraFlashes(dt) {
        if (this.flash) {
            this.flash.life -= dt;
            if (this.flash.life <= 0) this.flash = null;
        }
        this.nextFlashIn -= dt;
        if (this.nextFlashIn > 0) return;

        this.nextFlashIn = 0.5 + Math.random() * 1.1;
        this.flash = {
            x: view.left + 20 + Math.floor(Math.random() * (view.width - 40)),
            y: 169 + Math.floor(Math.random() * 7),
            life: 0.08
        };
        this.synth?.playCameraFlashSFX?.(); // one click per flash
    }

    spawnFirework(cx, cy) {
        const accent = this.winner?.sponsor?.ui_accent || '#FFDB00';
        const palette = [accent, '#FFFFFF', '#FFDB00', '#6DB6FF'];
        const count = 18;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
            const speed = 26 + Math.random() * 28;
            this.particles.push({
                x: cx,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                gravity: 42,
                size: i % 3 === 0 ? 2 : 1,
                life: 0.75 + Math.random() * 0.35,
                css: palette[i % palette.length]
            });
        }
        this.synth?.playFireworkSFX?.();
    }

    /** What the loudspeaker on the beam has to say: whose turn it is, from bronze to gold. */
    announcement() {
        const rank = AWARD_AT.findIndex((when) => this.sinceAnthem() >= when); // the last one that has been handed over
        const name = rank < 0 ? '' : this.placeOf(rank).name;
        if (rank === 0 && this.winner?.sponsor && this.sinceAnthem() > AWARD_AT[0] + NAMED) return this.getBacLabel(this.winnerBac);
        return name ? `${['FIRST', 'SECOND', 'THIRD'][rank]}: ${name}` : 'HUSH NOW!';
    }

    getBacLabel(bac) {
        if (bac >= 2.0) return 'WASTED LALL-MODE!';
        if (bac >= 1.2) return 'SLURRED ANTHEM!';
        if (bac >= 0.4) return 'TIPSY ANTHEM';
        return 'SOBER CHAMPION';
    }

    render() {
        const ctx = this.renderer.ctx;
        const beat = this.pulse();
        const party = this.phase === 'CELEBRATE';

        drawFairground(ctx, this.timer);
        this.particles.forEach(p => {
            ctx.fillStyle = p.css;
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });

        drawMast(ctx);
        this.drawFlag(ctx);
        drawBoards(ctx);
        drawBandstand(ctx, () => this.band.draw(ctx, {
            beat: this.musicPlayer?.isPlaying ? beat : null, meter: this.winner?.sponsor?.anthemData?.meter, swaying: party
        }));
        this.beer.drawGlow(ctx, Math.max(0, 1 - (beat % 1) * 2));
        drawTable(ctx, this.timer);
        this.beer.draw(ctx, this.timer);

        drawPodium(ctx, SPOTS.map((_, rank) => this.placeOf(rank)));
        [2, 1, 0].forEach((rank) => (this.topThree[rank] ? this.drawAthlete(ctx, rank, beat) : this.drawStandIn(ctx, rank)));

        this.drawVillage(ctx, beat, party);
        if (this.flash) {
            const { x, y } = this.flash;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x - 1, y, 5, 1);
            ctx.fillRect(x + 1, y - 2, 1, 5);
        }

        this.renderer.renderStatusHeader('THE PRIZE-GIVING', this.announcement());
        if (party) this.renderFooter(ctx);

        // Opening horizontal scanline wipe
        if (this.phase === 'OPENING' && this.phaseTimer < 0.65) {
            const ratio = Math.max(0, 1 - this.phaseTimer / 0.65);
            const cover = Math.ceil(10 * ratio);
            ctx.fillStyle = '#000000';
            for (let y = 0; y < 200; y += 10) ctx.fillRect(view.left, y, view.width, cover);
        }
    }

    /** They clap for everybody; once the flag is up they have a mug to raise as well. */
    drawVillage(ctx, beat, party) {
        const { applause } = this;
        const cheers = this.awarded > 0 && this.sinceAnthem() - AWARD_AT[3 - this.awarded] - FALL < 1.1;
        drawVillage(ctx, {
            time: this.timer, y: 185 - (party ? Math.min(8, Math.floor(this.phaseTimer * 24)) : 0), // they get up, or the shelf would hide them
            claps: (n) => applause.claps(n, cheers ? 0.7 : 0), together: applause.together(beat),
            raises: (n, x) => party && n & 1 && (x < 6 || x > 200), // not in front of a name
            hops: (n) => (party ? (Math.floor(beat) + n) & 1 : 0)
        });
        this.hats?.draw(ctx);
    }

    /** Up from behind the band, twice as large as elsewhere; somebody who has had a few pulls in jerks. */
    drawFlag(ctx) {
        if (!this.winner?.sponsor) return;
        const hiccup = this.phase === 'HOIST' && this.winnerBac >= 1.0 ? Math.round(Math.sin(this.timer * 14) * 2) : 0;
        const y = Math.round(FLAG.from + (FLAG.to - FLAG.from) * this.hoistProgress) + hiccup;
        drawWavingFlag(ctx, this.winner.sponsor, MAST.x + 3, y, this.timer, 2);
    }

    /** What is written on a block. */
    placeOf(rank) {
        const entry = this.topThree[rank];
        if (entry) return { name: entry.player_name, note: `${entry.calculated_score.toFixed(1)} PTS`, title: rank === 0 ? 'CHAMPION' : '' };
        return { name: STAND_INS[rank]?.name ?? '', note: '' };
    }

    drawStandIn(ctx, rank) {
        const { x, y } = SPOTS[rank];
        const hop = this.hop(rank);
        if (rank === 1) drawMug(ctx, x - 7, y - 18 - hop, false);
        if (rank === 2) ctx.drawImage(prize(), x - 18, y - 29 - hop);
        const height = medalHeight(rank, this.sinceAnthem()); // fair is fair
        if (height !== null) drawMedal(ctx, x, y - (rank === 1 ? 7 : 11) - hop - height, rank, this.timer);
    }

    /** One of the three in full size, as in the lobby. The medal goes wherever the chest goes. */
    drawAthlete(ctx, rank, beat) {
        const entry = this.topThree[rank];
        const look = getLook(entry.look);
        const { x, y } = SPOTS[rank];
        const party = this.phase === 'CELEBRATE';
        const air = this.hop(rank);
        const bob = party && beat % 1 >= 0.5 ? 1 : 0;
        const tipsy = entry.promille >= 1 ? (entry.promille >= 2 ? 4 : 2) : 0;
        const sway = tipsy ? Math.round(Math.sin(Math.floor(this.timer * 8) * 0.24 + rank * 2) * tipsy) : 0;
        const moved = !party && this.sinceAnthem() > AWARD_AT[rank] + FALL + 0.5; // all eyes on the flag
        const cheers = rank === 0 ? party : party && Math.floor(beat / 4) % 2 === rank - 1; // the others in turn

        const body = drawFrontFigure(ctx, look, x, y, {
            time: this.timer, air, bob, sway,
            mood: cheers && rank === 0 ? 'done' : 'normal',
            arms: cheers && rank > 0 ? 'hold' : 'rest',
            eyes: moved && !look.glasses ? 'mug' : null,
            free: moved && rank === 0 && look.id !== 'vroni' ? HEART : null // Vroni has her hands full
        });
        const height = medalHeight(rank, this.sinceAnthem());
        if (height !== null) drawMedal(ctx, body.belt.x, body.belt.y - 6 + bob - height, rank, this.timer);

        const lift = beat % 1 < 0.5 ? 2 : 0;
        if (cheers && rank === 0) { // a full Mass in each hand
            const [out, high] = [look.build.shoulders, y - 76 - shouldersUp(look) - air - lift];
            drawMug(ctx, x + sway + 18 + out, high, false);
            drawMug(ctx, x + sway - 34 - out, high, true);
        } else if (cheers) {
            drawMug(ctx, x + sway + 20, y - 70 - riseOf(look) - air - lift, false);
        }
        if (party) drawAura(ctx, look, x + 6, y, this.timer);
        if (rank === 0 && entry.promille >= 1.2 && Math.floor(this.timer * 1.4) % 3 === 0) this.drawHiccup(ctx, x + 42, y - 84 - Math.min(0, riseOf(look)));
    }

    drawHiccup(ctx, x, y) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, y, 23, 11);
        ctx.fillRect(x - 2, y + 9, 5, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 1, y + 1, 21, 9);
        ctx.fillRect(x - 1, y + 9, 3, 2);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'left';
        drawText(ctx, 'HIC!', x + 4, y + 8);
    }

    renderFooter(ctx) {
        drawFooterButtons(ctx, PODIUM_BUTTONS, {
            mobile: Boolean(this.input?.isMobileMode()),
            blink: Math.floor(this.timer * 3) % 2 === 0
        });
        if (!this.winner) return;

        // how well the anthem goes tonight
        ctx.save();
        ctx.textAlign = 'right';
        ctx.font = '7px monospace';
        ctx.fillStyle = this.winnerBac >= 1.2 ? rgb([7, 4, 0]) : rgb([0, 7, 2]);
        const edge = view.right - 8 - view.edge;
        drawText(ctx, this.getBacLabel(this.winnerBac), edge, 188);
        const section = this.musicPlayer?.getCurrentSection?.();
        ctx.fillStyle = section === 'CHORUS' ? '#FFDB24' : '#AAAAAA';
        drawText(ctx, `${section ? `${section}  ` : ''}BAC ${this.winnerBac.toFixed(1)}‰`, edge, 196);
        ctx.restore();
    }
}
