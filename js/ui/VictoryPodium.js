import { getLook } from '../shared/athlete/looks.js';
import { riseOf, shouldersUp } from '../shared/athlete/builds.js';
import { drawFrontFigure } from '../shared/athlete/front.js';
import { drawAura } from '../shared/athlete/quirks.js';
import { drawWavingFlag } from '../shared/Flags.js';
import { drawMug } from '../shared/Mug.js';
import { bubble } from '../shared/tent/pixelMaps.js';
import BrassBand from '../shared/tent/BrassBand.js';
import { pretzel } from '../shared/tent/hangings.js';
import { PODIUM_BUTTONS, drawFooterButtons, hitFooterButton } from '../shared/FooterButtons.js';
import { playHang } from '../shared/inn/sounds.js';
import GoldenBeer from './GoldenBeer.js';
import { drawMedal } from './medals.js';
import {
    BAND, FOOT, MAST, SPOTS, drawBandstand, drawBoards, drawFairground, drawMast, drawPodium, drawTable
} from './ceremonyStage.js';
import { drawCall, drawCheer, drawFact } from './prizegiving/call.js';
import { STAND_INS } from './prizegiving/certificates.js';
import Wish from './prizegiving/Wish.js';
import { CLOTHS, GONE, drawArms, drawCovered, drawFlying, drawHands, drawPole } from './prizegiving/covers.js';
import { FACT, HANDS, cheerAt, cuesOf, handsAt, honoursOf, medalHeight } from './prizegiving/honours.js';
import { playCall, playHats, playHoch, playPat, playRoll, playShush, playTusch, playWhip } from './prizegiving/sounds.js';
import { drawVillage, placeInRow } from './prizegiving/villagers.js';
import { painted } from '../render/painted.js';
import { drawText } from '../render/PixelFont.js';
import { view } from '../render/view.js';

const prize = painted(37, 31, (ctx) => ctx.drawImage(pretzel()(), 0, 0));
/** Fewer than three players: nobody shall say that a place on this podium was left empty. (x, y) is where it stands. */
const STANDING = [null, (ctx, x, y) => drawMug(ctx, x - 7, y - 18, false), (ctx, x, y) => ctx.drawImage(prize(), x - 18, y - 29)];
const HEART = { x: 5, y: 3 }; // the winner's hand during the anthem, from the middle of the shoulders
const FLAG = { from: 96, to: 31 }; // where it starts behind the band, and where it ends
const JOY = 0.35;                  // s in the air because of a medal, or because everybody shouts HOCH
const QUIET = 0.9;                 // s that somebody who claps in the silence is looked at
const SHUSHERS = [[22, 148], [142, 150], [226, 146]]; // where they turn round
const HASTE = 0.35;                // s before the name of the winner at which somebody in a hurry gets on
const SILENT = { claps: () => false, together: () => false };

/**
 * The medal ceremony on the fairground, in the spirit of the great winter and summer games: the three best in full size.
 * They are standing there from the beginning, below tablecloths. From bronze to gold a cloth flies off, the loudspeaker
 * calls the name, and the Maid puts the medal round a neck, from behind; before gold everything stops. Then three cheers,
 * the winner gets what it says in the sign-up book (prizegiving/Wish.js), and the flag goes up while the band plays the anthem, the slower and the more slurred the more the winner has
 * had. It is the last picture of the prize-giving (PrizeGiving.js; when what happens is in prizegiving/honours.js), and
 * only when the flag is up can anybody leave.
 */
export default class VictoryPodium {
    /** `applause` and `hats`: what the first row makes of it (prizegiving/); `song`: () => the track of the three cheers. */
    constructor(renderer, synth, musicPlayer, input = null, { applause = SILENT, hats = null, song = () => null } = {}) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.input = input;
        this.applause = applause;
        this.hats = hats;
        this.song = song;
        this.beer = new GoldenBeer();
        this.band = new BrassBand(Math.random, BAND);

        this.standings = [];
        this.players = [];
        this.topThree = [];
        this.winner = null;
        this.winnerBac = 0.0;

        this.plan = honoursOf();
        this.wish = new Wish();
        this.phase = 'HONOURS'; // 'HONOURS' | 'HOIST' | 'CELEBRATE'
        this.timer = 0;
        this.phaseTimer = 0;
        this.hoistProgress = 0; // 0..1
        this.anthemStarted = false;
        this.exitAction = null; // null | 'LOBBY' | 'REMATCH' | 'SLATE'
        this.actionLock = 0;

        this.awarded = 0; // medals handed over so far
        this.facts = new Map();
        this.bodies = []; // where everybody was in the last picture: the medal goes round a neck
        this.particles = [];
        this.fireworkTimer = 0;
        this.flash = null; // camera flash in the crowd
        this.nextFlashIn = 0.5;
    }

    /** `facts`: prizegiving/certificates.js; `short`: a rematch. */
    start(eventResults = [], players = [], { short = false, facts = new Map() } = {}) {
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

        this.wish = new Wish(this.winner?.look ? getLook(this.winner.look) : null);
        this.plan = honoursOf({ short, wish: this.wish.lasts });
        this.cues = cuesOf(this.plan, this.wish.sounds);
        this.facts = facts;
        this.bodies = [];
        this.phase = 'HONOURS';
        this.timer = 0;
        this.scenery = 0;       // the same, but it stands still when nobody breathes
        this.shushed = -Infinity;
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
        this.synth?.resume?.();
        this.synth?.playCrowdCheerSFX?.(1.3);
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

        this.wish.time = this.timer - this.plan.wish;
        if (!this.hushed) this.scenery += dt * this.wish.rush;
        while (this.cues.length && this.cues[0].at <= this.timer) this.happens(this.cues.shift());
        if (this.isRolling) this.band.roll();

        if (this.phase === 'HOIST') {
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

        if (!this.wantsSilence) this.band.update(dt, { notes: this.musicPlayer?.getNotes?.() ?? null, beat: this.musicPlayer?.isPlaying ? this.pulse() : null });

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
            } else if (input.isJustPressed('BUTTON_B')) {
                this.synth.playSelectSFX();
                this.exitAction = 'SLATE';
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

    /** SHORTER, PLEASE: first to gold, then to the wish, and from there to the flag. Whatever is left out has happened all the same. */
    hurry() {
        if (this.phase === 'CELEBRATE') return;
        const { calls, wish, hoist } = this.plan;
        const gold = calls[0] - HASTE;
        const to = [gold, wish, hoist].find((point) => this.timer < point) ?? hoist;
        this.timer = Math.max(this.timer, to);
        this.cues = this.cues.filter(({ at }) => at > to || (to === wish && at === wish));
        this.awarded = to === gold ? 2 : 3;
        this.musicPlayer?.stop();
        if (to < hoist) return;
        this.hoistProgress = 1;
        this.startAnthem();
        this.celebrate();
    }

    // --- The honours ----------------------------------------------------------------------------------

    /** Nobody breathes, and nothing moves: not the wheel, not the hen, not even what drips from the table. */
    get hushed() {
        const [from, to] = this.plan.hush;
        return this.timer >= from && this.timer < to;
    }
    /** ...or somebody on the podium needs it to be quiet. */
    get wantsSilence() { return this.hushed || this.wish.isQuiet; }
    get isRolling() { return this.plan.rolls.some(([from, to]) => this.timer >= from && this.timer < to); }
    /** Seconds since number `rank` was called, below 0 before. */
    since(rank) { return this.timer - this.plan.calls[rank]; }
    isCovered(rank) { return this.since(rank) < 0; }

    /** Somebody claps in the silence. */
    shush() {
        if (this.timer - this.shushed < QUIET) return;
        this.shushed = this.timer;
        playShush(this.synth);
    }

    happens({ what, rank, i, play }) {
        const { synth, plan } = this;
        if (what === 'roll') playRoll(synth, plan.rolls[rank][1] - plan.rolls[rank][0]);
        else if (what === 'call') {
            playWhip(synth);
            playCall(synth);
        } else if (what === 'echo') playCall(synth, i ? 0.5 : 0.75, i ? -0.7 : 0.3);
        else if (what === 'medal') this.award(rank);
        else if (what === 'sound') play(synth);
        else if (what === 'wish') {
            this.musicPlayer?.stop();
            this.band.tusch(1);
            playTusch(synth, 1);
            playHang(synth, 0.25);
        } else if (what === 'hoch') this.musicPlayer?.playTrack(this.song(), 0, { loop: false });
        else if (what === 'cheer') {
            playHoch(synth);
            if (i < 2) return;
            this.hats?.fly();
            playHats(synth);
        } else if (what === 'hoist') {
            this.phase = 'HOIST';
            this.phaseTimer = 0;
            this.startAnthem();
        }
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
        } else if (hit === 'slate') {
            this.synth.playSelectSFX();
            this.exitAction = 'SLATE';
        } else if (hit === 'lobby') this.leave();
        return hit !== null;
    }

    /** The medal is where it belongs: a bell, a hop of joy, a Tusch, and for the winner a cheer. */
    award(rank) {
        this.awarded = 3 - rank;
        this.band.tusch(rank ? 2 : 5);
        playTusch(this.synth, rank ? 2 : 5, rank === 2 ? 0 : 2);
        playPat(this.synth);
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
        const jig = this.anthemStarted && this.winner?.sponsor?.anthemData?.meter === '6/8';
        return this.musicPlayer.getCurrentBeat() / (jig ? 1.5 : 1);
    }

    /** How far an athlete is off the ground: for joy at the medal, then with the beat. */
    hop(rank) {
        const cheer = cheerAt(this.timer, this.plan);
        const joy = (cheer && cheer.since < JOY ? cheer.since : this.since(rank) - HANDS.down) / JOY;
        if (joy > 0 && joy < 1) return Math.round(Math.sin(joy * Math.PI) * (rank === 0 ? 3 : cheer ? 2 : 4));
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
        if (this.wantsSilence) return;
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

    /** What is written on the beam: whose turn it is, and in between what everybody is asking. */
    announcement() {
        if (this.phase !== 'HONOURS' && this.winner?.sponsor) return `${this.getBacLabel(this.winnerBac)} ${this.winnerBac.toFixed(1)}‰`;
        if (cheerAt(this.timer, this.plan)) return 'HOCH! HOCH! HOCH!';
        if (this.hushed) return 'NOT A SOUND!';
        if (this.wish.isOn) return `${this.winner.player_name}'S WISH`;
        const rank = [0, 1, 2].find((place) => !this.isCovered(place) && (place === 0 || this.timer < this.plan.rolls[place - 1][0]));
        return rank === undefined ? 'WHO IS IT?' : `${['FIRST', 'SECOND', 'THIRD'][rank]}: ${this.placeOf(rank).name}`;
    }

    getBacLabel(bac) {
        if (bac >= 2.0) return 'WASTED ANTHEM!';
        if (bac >= 1.2) return 'SLURRED ANTHEM!';
        if (bac >= 0.4) return 'TIPSY ANTHEM';
        return 'SOBER CHAMPION';
    }

    render() {
        const ctx = this.renderer.ctx;
        const beat = this.pulse();
        const party = this.phase === 'CELEBRATE';

        drawFairground(ctx, this.scenery);
        this.wish.drawFar(ctx);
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
        this.beer.drawGlow(ctx, this.hushed ? 0 : Math.max(0, 1 - (beat % 1) * 2));
        drawTable(ctx, this.scenery);
        this.beer.draw(ctx, this.scenery);

        drawPodium(ctx, SPOTS.map((_, rank) => (this.isCovered(rank) ? null : this.placeOf(rank))));
        [2, 1, 0].forEach((rank) => this.drawPlace(ctx, rank, beat));
        [2, 1, 0].forEach((rank) => { if (this.since(rank) < GONE) drawFlying(ctx, SPOTS[rank].x, SPOTS[rank].y, this.since(rank), rank === 1 ? -1 : 1, CLOTHS[rank]); });
        this.drawWords(ctx);
        this.wish.drawOver(ctx, { bodies: this.bodies, seat: placeInRow('kommandant') });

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
        if (this.timer < 0.65) {
            const ratio = Math.max(0, 1 - this.timer / 0.65);
            const cover = Math.ceil(10 * ratio);
            ctx.fillStyle = '#000000';
            for (let y = 0; y < 200; y += 10) ctx.fillRect(view.left, y, view.width, cover);
        }
    }

    /** They clap for everybody; once the flag is up they have a mug to raise as well. */
    drawVillage(ctx, beat, party) {
        const { applause } = this;
        const medal = this.awarded > 0 ? this.since(3 - this.awarded) - HANDS.down : Infinity;
        const hoch = cheerAt(this.timer, this.plan);
        const up = hoch && hoch.since < JOY;
        const looked = this.timer - this.shushed < QUIET;
        const { row } = this.wish;
        const chews = row.chews ? Math.floor(this.timer * 4) % 2 : 0;
        drawVillage(ctx, {
            time: this.scenery, still: row.still, y: 185 - (party ? Math.min(8, Math.floor(this.phaseTimer * 24)) : 0), // they get up, or the shelf would hide them
            claps: (n) => !this.wantsSilence && !row.still && (up || applause.claps(n, hoch ? 1 : row.claps || (medal > 0 && medal < 1.1) ? 0.7 : 0)), together: !up && applause.together(beat),
            raises: (n, x) => party && n & 1 && (x < 6 || x > 200), // not in front of a name
            hops: (n) => (up ? Math.round(Math.sin((hoch.since / JOY) * Math.PI) * 5) : party ? (Math.floor(beat) + n) & 1 : (row.hops ?? 0) * (n & 1)),
            holds: () => Boolean(row.holds), lower: (who, n) => (row.ducks ?? 0) + (row.who?.[who] ?? 0) + (chews ^ (n & 1) && row.chews ? 1 : 0)
        });
        if (looked) SHUSHERS.forEach(([x, y]) => bubble(ctx, 'PSSST!', x, y, x + 6));
        if (hoch) drawCheer(ctx, hoch);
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

    /** What the slate says about them. */
    factOf(rank) {
        const entry = this.topThree[rank];
        const { name, lines = [] } = entry ? { name: entry.player_name, lines: this.facts.get(entry.player_id)?.lines } : STAND_INS[rank] ?? { name: '' };
        return { name, lines };
    }

    /** Loudspeaker, echo and slate, one place after the other. */
    drawWords(ctx) {
        if (this.phase !== 'HONOURS') return;
        const rank = [0, 1, 2].find((place) => !this.isCovered(place)) ?? 2;
        const since = this.since(rank);
        drawCall(ctx, { name: this.placeOf(rank).name, rank }, since, this.timer); // the horn hangs there all the time
        const next = rank ? this.plan.rolls[rank - 1][0] : this.plan.hoch;
        const fact = this.factOf(rank);
        if (since >= FACT && this.timer < next && fact.lines.length) drawFact(ctx, fact, since - FACT);
    }

    /** Somebody or something on a block: below a cloth, and then with the hands of the Maid behind the shoulders. */
    drawPlace(ctx, rank, beat) {
        const { x, y } = SPOTS[rank];
        const entry = this.topThree[rank];
        const since = this.since(rank);
        if (since < 0) {
            if (!entry && !STANDING[rank]) return;
            const who = entry ? { look: getLook(entry.look) } : { key: STAND_INS[rank].name, draw: (paint) => STANDING[rank](paint, 0, 0) };
            const hic = entry?.promille >= 1 && !this.hushed && (this.timer + rank * 0.7) % 2.1 < 0.12;
            drawCovered(ctx, who, x, y, FOOT - y, CLOTHS[rank], { time: this.scenery, tugged: since > -0.12, hic });
            return;
        }
        const chest = this.bodies[rank] ?? (entry ? { x, y: y - 36 } : { x, y: y - (rank === 1 ? 7 : 11) });
        const height = medalHeight(since);
        const reach = handsAt(since);
        const hold = entry?.look === 'toni' ? 'pole' : 'hands'; // she does not like it when somebody stands behind her
        if (reach !== null && hold === 'hands') drawArms(ctx, chest.x, chest.y, height ?? 34, reach);
        if (entry) this.drawAthlete(ctx, rank, beat);
        else this.drawStandIn(ctx, rank);
        if (reach !== null && hold === 'pole') drawPole(ctx, chest.x, chest.y, height ?? 34, reach, this.timer);
        else if (reach !== null) drawHands(ctx, chest.x, chest.y, height ?? 34, reach, since > HANDS.down && Math.floor((since - HANDS.down) * 8) % 2);
    }

    drawStandIn(ctx, rank) {
        const { x, y } = SPOTS[rank];
        const hop = this.hop(rank);
        STANDING[rank]?.(ctx, x, y - hop);
        this.bodies[rank] = { x, y: y - (rank === 1 ? 7 : 11), mouth: { x, y: y - hop - (rank === 1 ? 6 : 12) } };
        const height = medalHeight(this.since(rank)); // fair is fair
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
        const moved = this.phase === 'HOIST'; // all eyes on the flag
        const full = look.id === 'vroni';     // both hands are
        const cheer = cheerAt(this.timer, this.plan);
        const cheers = rank === 0 ? party : party && Math.floor(beat / 4) % 2 === rank - 1; // the others in turn
        const { wish } = this;
        const hangs = (now) => {
            this.bodies[rank] = { ...now, x: now.belt.x, y: now.belt.y - 6 };
            const height = medalHeight(this.since(rank));
            if (height !== null) drawMedal(ctx, now.belt.x, now.belt.y - 6 - height, rank, this.timer);
        };
        if (rank === 0 && wish.isActing) {
            wish.draw(ctx, { x, y, body: this.bodies[0], chest: hangs });
            return;
        }

        if (rank === 0) wish.drawUnder(ctx, { x, y: y - air });
        const body = drawFrontFigure(ctx, look, x, y, {
            time: this.timer, air, bob, sway,
            mood: rank === 0 && (cheers || (cheer && cheer.since < 0.8 && !full)) ? 'done' : 'normal',
            arms: cheers && rank > 0 ? 'hold' : 'rest',
            eyes: moved && !look.glasses ? 'mug' : null,
            free: moved && rank === 0 && !full ? HEART : null,
            act: rank === 0 ? wish.act : {},
            ...(rank ? wish.others(rank) : {})
        });
        hangs({ ...body, belt: { x: body.belt.x, y: body.belt.y + bob } });
        if (rank === 0) wish.drawRest(ctx, { x, y, air, body, bodies: this.bodies, time: this.timer });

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
    }
}
