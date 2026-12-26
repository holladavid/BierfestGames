import { HOUSE_RULES, drawRulesCard, drawCountdown, drawResultCard, drawWarmUpPlate } from '../shared/Overlays.js';
import { drawRecordPlate, drawRecordTag, drawRecordCard } from '../shared/RecordViews.js';
import Particles from '../shared/Particles.js';
import WarmUp from '../shared/WarmUp.js';
import { drawToast, drawNamePlate } from '../shared/Hud.js';
import { playCountIn } from '../shared/tent/tentSounds.js';
import { formatValue } from '../shared/metrics.js';
import { PERKS, perkIdOf } from '../shared/athlete/perks.js';
import { afterwards } from '../shared/promille.js';
import { playClang } from '../shared/trickSounds.js';

export const PHASE = {
    INTRO: 'INTRO',
    WARMUP: 'WARMUP',
    COUNTDOWN: 'COUNTDOWN',
    PLAYING: 'PLAYING',
    FINISHED: 'FINISHED'
};

const INTRO_LOCK = 0.3;      // the press that started the turn must not skip the rules
const WARMUP_LOCK = 0.4;     // nor may a double tap skip what comes after them
const COUNTDOWN_TIME = 2.4;
const COUNT_FROM = 0.3;      // the tent counts in: "Oans, zwoa, drei", and off we go
const COUNT_STEP = 0.7;
const CARD_AFTER = 2.55;     // the finish has the stage to itself first, or for as long as run.finale says
const NEXT_LOCK = 2.65;
const RECORD_LOCK = 1.5;     // the toast for a world record must not be tapped away
const AFTER_RECORD = 0.4;    // nor the result card by the same double tap
const PARTY_FROM = 6;        // the score from which the band has something to celebrate
const RECORD_BPM = 132;      // of the toast, if the track is missing

/**
 * Runs one turn of any discipline: rules card, warm-up, countdown, play, result card. A turn that
 * beats the world record gets a toast before the result card. The warm-up belongs to the figure
 * (shared/athlete/rituals/) and is left out where the event has nothing to take hold of, or on a tap.
 * The disciplines themselves are listed in registry.js.
 */
export default class DisciplineRunner {
    /**
     * @param {object} [options.records] core/Records.js; without it there are no world records
     * @param {object} [options.recordTrack] the song for a new record
     * @param {object} [options.partyTrack] the song for a good turn, while its card is open
     */
    constructor({ renderer, synth, musicPlayer = null, records = null, recordTrack = null, partyTrack = null, isMobile = () => false }) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
        this.records = records;
        this.recordTrack = recordTrack;
        this.partyTrack = partyTrack;
        this.isMobile = isMobile;
        this.discipline = null;
        this.run = null;
        this.active = false;
        this.result = null;
        this.done = false;
    }

    /**
     * @param {object} discipline an entry of the registry
     * @param {object} player whose turn it is
     * @param {number} eventNumber position of the event in the tournament, from 1
     * @param {{value: number, name: string}|null} best the best result of this event so far
     */
    start(discipline, player, eventNumber = 1, best = null) {
        this.leave();
        this.musicPlayer?.stop();
        this.discipline = discipline;
        this.player = player;
        this.eventNumber = eventNumber;

        this.enter(PHASE.INTRO);
        this.totalTimer = 0;
        this.actionLock = INTRO_LOCK;
        this.houseRule = Math.floor(Math.random() * HOUSE_RULES.length);
        this.message = '';
        this.messageTimer = 0;
        this.result = null;
        this.rating = '';
        this.details = '';
        this.done = false;
        this.card = null;        // open after the run: 'record', then 'result'
        this.cardTimer = 0;
        this.target = this.records?.get(discipline) ?? null; // the record to beat
        this.newRecord = null;   // { record, previous } once this turn has beaten it
        this.confetti = new Particles();

        this.run = discipline.createRun({
            player,
            synth: this.synth,
            renderer: this.renderer,
            say: (text, seconds) => this.say(text, seconds),
            isMobile: this.isMobile,
            musicPlayer: this.musicPlayer,
            best,
            record: this.target?.value ?? null
        });
        this.active = true;
        this.warmUp = player.look && discipline.grip ? new WarmUp({
            look: player.look, short: Boolean(player.introduced), synth: this.synth, ...discipline.grip
        }) : null;
        this.holding = false;
    }

    /** The turn is over, played to the end or not: the run stops whatever it still has going. */
    leave() {
        if (!this.active) return;
        this.active = false;
        this.run.destroy();
        const party = this.partySong();
        if (party && this.musicPlayer?.currentTrackId === party.id) this.musicPlayer.stop();
    }

    /** What the band plays to a good turn: the event's own song, or the one for all of them. */
    partySong() {
        return this.musicPlayer?.getTrack?.(this.discipline.party) ?? this.partyTrack;
    }

    enter(phase) {
        this.phase = phase;
        this.phaseTimer = 0;
    }

    say(text, seconds) {
        this.message = text;
        this.messageTimer = seconds;
    }

    update(dt, input) {
        this.phaseTimer += dt;
        this.totalTimer += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);
        if (this.messageTimer > 0) {
            this.messageTimer = Math.max(0, this.messageTimer - dt);
            if (this.messageTimer <= 0) this.message = '';
        }
        this.run.animate(dt);

        if (this.phase === PHASE.INTRO) {
            if (this.confirmed(input)) {
                this.synth.playSelectSFX();
                if (this.warmUp) this.startWarmUp();
                else this.startCountdown();
            }
        } else if (this.phase === PHASE.WARMUP) {
            this.keepWarm(dt, input);
        } else if (this.phase === PHASE.COUNTDOWN) {
            this.countDown();
        } else if (this.phase === PHASE.PLAYING) {
            if (this.run.play(dt, input)) this.finish();
        } else {
            this.afterRun(dt, input);
        }
    }

    startWarmUp() {
        this.enter(PHASE.WARMUP);
        this.player.introduced = true; // from now on the short version will do
        this.actionLock = WARMUP_LOCK;
        this.run.warmUp = this.warmUp;
    }

    /** The figure's own ritual, then the hands take hold. A tap goes straight to the countdown. */
    keepWarm(dt, input) {
        this.warmUp.update(dt);
        const skipped = this.confirmed(input);
        if (skipped) this.synth.playSelectSFX();
        if (!this.holding && (skipped || !this.warmUp.acting)) {
            this.holding = true;
            this.run.takeHold();
        }
        if (skipped || this.warmUp.over) this.startCountdown();
    }

    startCountdown() {
        this.run.warmUp = null;
        this.enter(PHASE.COUNTDOWN);
        this.counted = -1;
    }

    /** The finish plays out, then the cards: the toast for a record first. */
    afterRun(dt, input) {
        this.run.celebrate(dt, this.phaseTimer);
        if (this.card) this.cardTimer += dt;
        else if (this.phaseTimer >= (this.run.finale ?? CARD_AFTER)) {
            if (this.newRecord) this.openRecordCard();
            else this.openResultCard();
        }
        if (this.card === 'record') this.rainConfetti(dt);

        if (!this.confirmed(input)) return;
        this.synth.playConfirmSFX();
        if (this.card === 'record') {
            this.openResultCard();
            this.actionLock = AFTER_RECORD;
        } else {
            this.done = true;
        }
    }

    openRecordCard() {
        this.card = 'record';
        this.cardTimer = 0;
        this.actionLock = RECORD_LOCK;
        this.nextBurst = 3; // beats: confetti on "Ein", then every other bar
        if (this.recordTrack) this.musicPlayer?.playTrack(this.recordTrack, 0, { loop: false });
    }

    openResultCard() {
        this.card = 'result';
        this.cardTimer = 0;
        const party = this.partySong();
        if (party && !this.newRecord && this.result.calculated_score >= PARTY_FROM) {
            this.musicPlayer?.playTrack({ ...party, gain: (party.gain ?? 1) * 0.7 }, 0);
        }
        if (this.halved()) playClang(this.synth, 0.2); // the iron liver lands on it
    }

    /** Beats of the record song since its card opened. */
    recordBeat() {
        return (this.cardTimer * (this.recordTrack?.tempo_bpm ?? RECORD_BPM)) / 60;
    }

    rainConfetti(dt) {
        if (this.recordBeat() >= this.nextBurst && this.nextBurst < 48) {
            this.nextBurst += 8;
            this.confetti.confetti(28);
        }
        this.confetti.update(dt);
    }

    confirmed(input) {
        return this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'));
    }

    /** 0, 1, 2 for "Oans, zwoa, drei"; -1 before that. */
    countStep() {
        return Math.min(2, Math.floor((this.phaseTimer - COUNT_FROM) / COUNT_STEP));
    }

    countDown() {
        if (this.phaseTimer >= COUNTDOWN_TIME) {
            playCountIn(this.synth, 3);
            this.enter(PHASE.PLAYING);
            this.run.begin();
            return;
        }
        const step = this.countStep();
        if (step <= this.counted) return;
        this.counted = step;
        playCountIn(this.synth, step);
        this.run.countIn(step);
    }

    /** The player's trick, if it does anything here: the card must not promise more. */
    trick() {
        const id = perkIdOf(this.player);
        const perk = PERKS[id];
        if (!perk) return null;
        const everywhere = !perk.onPlay && (perk.judges || (perk.promille && this.discipline.promille > 0));
        if (!everywhere && !this.discipline.tricks?.[id]) return null;
        return { ...perk, ...this.discipline.trickTexts?.[id] };
    }

    /** True if the player's liver takes less than the event pours in. */
    halved() {
        return this.discipline.promille > 0 && (PERKS[perkIdOf(this.player)]?.promille ?? 1) < 1;
    }

    finish() {
        const { discipline, player } = this;
        const outcome = this.run.outcome();
        const perk = perkIdOf(player);
        const before = player.promille || 0;
        const change = discipline.promille * (this.halved() ? PERKS[perk].promille : 1); // sweat does not ask the liver
        this.enter(PHASE.FINISHED);
        this.actionLock = this.run.finale ? this.run.finale + NEXT_LOCK - CARD_AFTER : NEXT_LOCK;
        this.say('', 0);
        this.rating = outcome.rating;
        this.details = outcome.details;
        // Saved the moment it happens: whatever becomes of the tournament, the run was made
        this.newRecord = this.records?.submit(discipline, {
            value: outcome.value,
            player_name: player.name,
            look: player.look ?? null
        }) ?? null;
        this.result = {
            discipline_id: discipline.id,
            player_id: player.id,
            player_name: player.name,
            sponsor: player.sponsor,
            look: player.look,
            raw_value: outcome.value,
            calculated_score: outcome.score,
            mistakes: outcome.mistakes,
            perk,
            tricks: outcome.tricks ?? {},
            promille_added: Math.round((afterwards(before, change) - before) * 100) / 100 // below 0: sweated out
        };
    }

    /** What the touch buttons should offer. */
    controls() {
        if (this.phase === PHASE.INTRO) {
            return { mode: 'start', labels: { a: '—', start: 'START', b: '—', aDim: true, bDim: true } };
        }
        if (this.phase === PHASE.WARMUP) {
            return { mode: 'start', labels: { a: '—', start: 'SKIP', b: '—', aDim: true, bDim: true } };
        }
        if (this.phase === PHASE.COUNTDOWN) {
            return { mode: 'split', labels: { a: 'WAIT', start: '—', b: 'WAIT', aDim: true, startDim: true, bDim: true } };
        }
        if (this.phase === PHASE.FINISHED) {
            return { mode: 'start', labels: { a: '—', start: 'NEXT', b: '—', aDim: true, bDim: true } };
        }
        return this.run.controls();
    }

    render(ctx) {
        const { discipline, player } = this;
        const blink = Math.floor(this.totalTimer * 3) % 2 === 0;

        this.run.render(ctx);
        this.renderer.renderStatusHeader(discipline.name, `${player.name.slice(0, 10)}`);
        // While playing, the bottom strip belongs to the event's own controls
        if (this.phase === PHASE.PLAYING) {
            if (this.target) drawRecordTag(ctx, this.target, discipline.metric);
        } else if (this.phase === PHASE.WARMUP) {
            drawWarmUpPlate(ctx, { name: player.name, line: this.warmUp.line, mobile: this.isMobile(), accent: player.sponsor?.ui_accent });
            this.warmUp.drawCloseUp(ctx, this.run.hold);
        } else if (this.target && this.phase !== PHASE.FINISHED) {
            drawRecordPlate(ctx, this.target, discipline.metric);
        } else {
            drawNamePlate(ctx, player);
        }
        if (this.message && this.phase !== PHASE.FINISHED) drawToast(ctx, this.message, this.run.alarmed);

        if (this.phase === PHASE.INTRO) {
            drawRulesCard(ctx, {
                player,
                eventNumber: this.eventNumber,
                title: discipline.title,
                rules: discipline.rules,
                perk: this.trick(),
                mobile: this.isMobile(),
                blink,
                time: this.totalTimer,
                houseRule: this.houseRule
            });
        } else if (this.phase === PHASE.COUNTDOWN) {
            if (this.countStep() >= 0) drawCountdown(ctx, this.countStep(), this.run.signY);
        } else if (this.card === 'record') {
            drawRecordCard(ctx, {
                ...this.newRecord,
                metric: discipline.metric,
                event: discipline.name,
                player,
                beat: this.recordBeat(),
                mobile: this.isMobile(),
                blink: blink && this.actionLock <= 0
            });
            this.confetti.draw(ctx);
        } else if (this.card === 'result') {
            drawResultCard(ctx, {
                name: player.name,
                value: formatValue(discipline.metric, this.result.raw_value, { gap: true }),
                score: this.result.calculated_score,
                detail: `${this.rating}  |  ${this.details}`,
                promille: this.result.promille_added,
                record: Boolean(this.newRecord),
                halved: this.halved(),
                age: this.cardTimer,
                mobile: this.isMobile(),
                blink
            });
        }
    }
}
