import { HOUSE_RULES, drawRulesCard, drawCountdown, drawResultCard, drawTwoWarmUps, drawWarmUpPlate } from '../shared/Overlays.js';
import { STAMPS_AT, drawRecordPlate, drawRecordTag, drawRecordCard } from '../shared/RecordViews.js';
import { WRITTEN, playSlate } from '../shared/inn/slate.js';
import { playStamp } from '../shared/inn/sounds.js';
import Particles from '../shared/Particles.js';
import WarmUp from '../shared/WarmUp.js';
import { drawDuelCard, drawDuelResult } from '../shared/DuelViews.js';
import { drawTableCard, drawTableResult } from '../shared/TableViews.js';
import PracticeCard from '../shared/training/PracticeCard.js';
import { drawToast, drawNamePlate } from '../shared/Hud.js';
import { playCountIn, setAudience } from '../shared/tent/tentSounds.js';
import { compareRaw, formatValue } from '../shared/metrics.js';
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
const PRACTICE = { skips: 1.2, lock: 0.7 }; // training: s after which a tap ends the finale, and that the card then holds
const RECORD_BPM = 132;      // of the toast, if the track is missing

/**
 * Runs one turn of any discipline: rules card, warm-up, countdown, play, result card. A turn that
 * beats the world record gets a toast before the result card. The warm-up belongs to the figure
 * (shared/athlete/rituals/) and is left out where the event has nothing to take hold of, or on a tap.
 * The disciplines themselves are listed in registry.js.
 *
 * A turn of an event with `duel: true` belongs to two players, A on the left and B on the right.
 * Both have to say that they are ready, and do what they always have to do first, side by side; after
 * that the run is on its own, start signal included, because a duel may have several of them.
 *
 * An event with a `table` seats up to so many players at once. They take turns inside the run, which says
 * in `headline` whose turn it is and lets everybody do their ritual when they first step up; any of
 * them can open and close the cards.
 *
 * In training (`practice`) it is the same event in the empty tent of the morning. No record is broken, the
 * result goes to the slate of core/Training.js, and at the end `choice` says whether they go on; the next
 * go starts without cards and rituals.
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
        this.players = [];
        this.results = [];
        this.done = false;
    }

    /** The player of the turn, in a duel the one on the left; and what the turn brought. */
    get player() { return this.players[0]; }
    get result() { return this.results[0] ?? null; }
    get duel() { return Boolean(this.discipline.duel) && this.players.length > 1; }
    /** A whole table that takes turns; somebody who plays alone there is an ordinary player. */
    get group() { return Boolean(this.discipline.table); }

    /**
     * @param {object} discipline an entry of the registry
     * @param {object|object[]} players whose turn it is: one, or the two of a duel
     * @param {number} eventNumber position of the event in the tournament, from 1
     * @param {{value: number, name: string}|null} best the best result of this event so far
     * @param {object|null} practice core/Training.js if this is only training
     * @param {object} evening how many take part in the tournament (`field`), and how many `events` it has
     */
    start(discipline, players, eventNumber = 1, best = null, practice = null, { field = 1, events = 1 } = {}) {
        this.leave();
        this.musicPlayer?.stop();
        this.discipline = discipline;
        this.players = [players].flat();
        this.ready = this.players.map((player) => Boolean(player.house)); // the house always is
        this.eventNumber = eventNumber;
        this.events = events;

        // what everybody of this turn has done in it so far, or null if somebody is new to it
        const seen = this.players.map(({ house, knows }) => (house ? null : knows?.[discipline.id]));
        this.bests = practice || seen.includes(undefined) ? null : seen.map((value) => (value === null ? null : formatValue(discipline.metric, value, { gap: true })));

        this.enter(PHASE.INTRO);
        this.totalTimer = 0;
        this.actionLock = INTRO_LOCK;
        this.houseRule = Math.floor(Math.random() * HOUSE_RULES.length);
        this.message = '';
        this.messageTimer = 0;
        this.results = [];
        this.outcomes = [];
        this.done = false;
        this.card = null;        // open after the run: 'record', then 'result'
        this.cardTimer = 0;
        this.target = this.records?.get(discipline) ?? null; // the record to beat
        this.newRecord = null;   // { record, previous } once this turn has beaten it
        this.champion = 0;       // and which of the players that was
        this.confetti = new Particles();
        this.practice = practice;
        this.practiceCard = null;
        this.choice = null;      // after a go in training: 'again' or 'enough'
        setAudience(Boolean(practice));

        const { player } = this;
        this.run = discipline.createRun({
            player,
            players: this.players,
            synth: this.synth,
            renderer: this.renderer,
            say: (text, seconds) => this.say(text, seconds),
            isMobile: this.isMobile,
            musicPlayer: this.musicPlayer,
            best,
            record: this.target?.value ?? null,
            early: Boolean(practice),
            again: Boolean(practice?.again),
            field
        });
        if (this.run.official === false) this.target = null; // not what the record was set on
        this.active = true;
        this.warmUp = player.look && discipline.grip ? new WarmUp({
            look: player.look, short: Boolean(player.introduced), synth: this.synth, ...discipline.grip
        }) : null;
        this.holding = false;
        if (!practice?.again) return;
        if (this.duel || this.group) this.beginPlay();
        else this.startCountdown();
    }

    /** The turn is over, played to the end or not: the run stops whatever it still has going. */
    leave() {
        if (!this.active) return;
        this.active = false;
        setAudience(false);
        this.practiceCard?.close();
        this.run.destroy();
        const party = this.partySong();
        if (party && this.musicPlayer?.currentTrackId === party.id) this.musicPlayer.stop();
    }

    /** What the band plays to a good turn: the event's own song, or the one for all of them. */
    partySong() {
        return this.musicPlayer?.getTrack?.(this.discipline.party) ?? this.partyTrack;
    }

    /** What the card before a turn calls it: `EVENT 2/3`, and the last one the finale if it counts more. */
    get heading() {
        if (this.practice) return 'TRAINING';
        const { discipline: { counts = 1 }, eventNumber, events } = this;
        const finale = counts > 1 && events > 1 && eventNumber === events;
        return `${finale ? 'FINALE' : `EVENT ${eventNumber}${events > 1 ? `/${events}` : ''}`}${counts > 1 ? ` (x${counts})` : ''}`;
    }

    /** What the card says: all of it, or only what matters, if everybody of this turn has played it before. */
    get rules() {
        const { rules, brief } = this.discipline;
        return this.bests && brief ? { rules: brief, bests: this.bests } : { rules };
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

        if (this.phase === PHASE.INTRO && this.duel) {
            this.waitForBoth(input);
        } else if (this.phase === PHASE.INTRO) {
            if (this.confirmed(input)) {
                this.synth.playSelectSFX();
                if (this.warmUp) this.startWarmUp();
                else if (this.group) this.beginPlay();
                else this.startCountdown();
            }
        } else if (this.phase === PHASE.WARMUP && this.duel) {
            this.keepBothWarm(dt, input);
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

    /** Against the house: there is only one of them at the phone. */
    get againstHouse() { return this.players.some(({ house }) => house); }

    /** Each of the two says so with their own button; START speaks for both, and whoever is alone may press anything. */
    waitForBoth(input) {
        if (this.actionLock > 0) return;
        ['BUTTON_A', 'BUTTON_B'].forEach((button, side) => {
            const mine = this.againstHouse ? ['BUTTON_A', 'BUTTON_B', 'START'] : [button, 'START'];
            if (this.ready[side] || !mine.some((one) => input.isJustPressed(one))) return;
            this.ready[side] = true;
            this.synth.playSelectSFX();
        });
        if (!this.ready.every(Boolean)) return;
        if (!this.players.every(({ look }) => look)) return this.beginPlay(); // nobody to be seen doing it
        this.run.rituals = this.players.map(({ look }) => new WarmUp({ look, kind: null, short: true, synth: this.synth }));
        this.enter(PHASE.WARMUP);
        this.actionLock = WARMUP_LOCK;
    }

    /** Both rituals at once: the best two seconds of each. Whoever is done sits down and waits. */
    keepBothWarm(dt, input) {
        const { rituals } = this.run;
        rituals.forEach((ritual) => ritual.update(dt));
        if (this.confirmed(input)) this.synth.playSelectSFX();
        else if (rituals.some(({ over }) => !over)) return;
        this.run.rituals = null;
        this.beginPlay();
    }

    /** Without a countdown: from here on the run knows best. */
    beginPlay() {
        this.enter(PHASE.PLAYING);
        this.run.begin();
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
        if (this.card) this.runCard(dt);
        else if (this.phaseTimer >= (this.run.finale ?? CARD_AFTER)) {
            if (this.newRecord) this.openRecordCard();
            else this.openResultCard();
        }
        if (this.card === 'record') this.rainConfetti(dt);
        if (this.practice) {
            this.practiceCard.update(dt);
            if (!this.card && this.phaseTimer >= PRACTICE.skips && ['START', 'BUTTON_A', 'BUTTON_B'].some((button) => input.isJustPressed(button))) this.openResultCard();
            else if (this.card && this.actionLock <= 0 && input.isJustPressed('BUTTON_B')) this.choose('enough');
            else if (this.card && this.confirmed(input)) this.choose('again');
            return;
        }

        if (!this.confirmed(input)) return;
        if (this.card === 'result' && this.cardTimer < WRITTEN) { // somebody cannot wait: the numbers first, and then on
            this.cardTimer = WRITTEN;
            return;
        }
        this.synth.playConfirmSFX();
        if (this.card === 'record') {
            this.openResultCard();
            this.actionLock = AFTER_RECORD;
        } else {
            this.done = true;
        }
    }

    /** After a go in training. */
    choose(choice) {
        if (this.actionLock > 0 || !this.card) return;
        this.synth.playConfirmSFX();
        this.choice = choice;
        this.done = true;
    }

    openRecordCard() {
        this.card = 'record';
        this.cardTimer = 0;
        this.actionLock = RECORD_LOCK;
        this.nextBurst = 3; // beats: confetti on "Ein", then every other bar
        playStamp(this.synth, STAMPS_AT + 0.12);
        if (this.recordTrack) this.musicPlayer?.playTrack(this.recordTrack, 0, { loop: false });
    }

    openResultCard() {
        this.card = 'result';
        this.cardTimer = 0;
        const party = this.partySong();
        if (party && !this.newRecord && Math.max(...this.results.map((result) => result.calculated_score)) >= PARTY_FROM) {
            this.musicPlayer?.playTrack({ ...party, gain: (party.gain ?? 1) * 0.7 }, 0);
        }
        if (this.practice) {
            this.run.coached();
            this.actionLock = PRACTICE.lock;
            this.practiceCard.open();
            return;
        }
        playSlate(this.synth);
    }

    runCard(dt) {
        const before = this.cardTimer;
        this.cardTimer += dt;
        const lands = WRITTEN + 0.2; // the iron liver on the slate
        if (this.card === 'result' && !this.practice && this.players.length === 1 && before < lands && this.cardTimer >= lands && this.halved()) playClang(this.synth);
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
        return this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A') || ((this.duel || this.group) && input.isJustPressed('BUTTON_B')));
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
    trick(player = this.player) {
        const id = perkIdOf(player);
        const perk = PERKS[id];
        if (!perk) return null;
        const everywhere = !perk.onPlay && (perk.judges || (perk.promille && this.discipline.promille > 0));
        if (!everywhere && !this.discipline.tricks?.[id]) return null;
        return { ...perk, ...this.discipline.trickTexts?.[id] };
    }

    /** True if the player's liver takes less than the event pours in. */
    halved(player = this.player) {
        return this.discipline.promille > 0 && (PERKS[perkIdOf(player)]?.promille ?? 1) < 1;
    }

    finish() {
        const { discipline } = this;
        this.outcomes = [this.run.outcome()].flat();
        this.enter(PHASE.FINISHED);
        this.actionLock = this.run.finale ? this.run.finale + NEXT_LOCK - CARD_AFTER : NEXT_LOCK;
        this.say('', 0);
        this.results = this.players.map((player, i) => this.resultOf(player, this.outcomes[i]));
        if (this.practice) {
            this.practiceCard = new PracticeCard({
                discipline, players: this.players, results: this.results, outcomes: this.outcomes,
                note: this.practice.note(this.results), record: this.target?.value ?? null, synth: this.synth
            });
            return;
        }
        this.players.filter(({ house }) => !house).forEach((player, i) => { // from now on the short card will do
            const known = player.knows?.[discipline.id];
            const { value } = this.outcomes[i];
            player.knows = { ...player.knows, [discipline.id]: known !== undefined && compareRaw(discipline.metric, known, value) < 0 ? known : value };
        });
        // Saved the moment it happens: whatever becomes of the tournament, the run was made. Of two
        // only the better one can have set a record, and the house does not take part in that
        const book = this.players.map((player, i) => ({ player, i, value: this.outcomes[i].value }))
            .filter(({ player }) => !player.house)
            .sort((x, y) => compareRaw(discipline.metric, x.value, y.value));
        this.champion = book[0]?.i ?? 0;
        this.newRecord = book.length && this.run.official !== false ? this.records?.submit(discipline, {
            value: book[0].value,
            player_name: book[0].player.name,
            look: book[0].player.look ?? null
        }) ?? null : null;
    }

    resultOf(player, outcome) {
        const { discipline } = this;
        const perk = perkIdOf(player);
        const before = player.promille || 0;
        const change = discipline.promille * (this.halved(player) ? PERKS[perk].promille : 1); // sweat does not ask the liver
        return {
            discipline_id: discipline.id,
            player_id: player.id,
            player_name: player.name,
            sponsor: player.sponsor,
            look: player.look,
            raw_value: outcome.value,
            calculated_score: outcome.score,
            mistakes: outcome.mistakes,
            perk: this.trick(player) ? perk : null, // the judges have only heard of what it does here
            tricks: outcome.tricks ?? {},
            promille_added: Math.round((afterwards(before, change) - before) * 100) / 100 // below 0: sweated out
        };
    }

    /** What the touch buttons should offer. */
    controls() {
        if (this.phase === PHASE.INTRO && this.duel && !this.againstHouse) {
            const [a, b] = this.ready.map((ready) => (ready ? 'READY!' : 'READY?'));
            return { mode: 'two', labels: { a, start: '—', b, aDim: this.ready[0], bDim: this.ready[1] } };
        }
        if (this.phase === PHASE.INTRO) {
            return { mode: 'start', labels: { a: '—', start: 'START', b: '—', aDim: true, bDim: true } };
        }
        if (this.phase === PHASE.WARMUP) {
            return { mode: 'start', labels: { a: '—', start: 'SKIP', b: '—', aDim: true, bDim: true } };
        }
        if (this.phase === PHASE.COUNTDOWN) {
            return { mode: 'split', labels: { a: 'WAIT', start: '—', b: 'WAIT', aDim: true, startDim: true, bDim: true } };
        }
        if (this.phase === PHASE.FINISHED && this.practice) {
            return { mode: 'start', labels: { a: 'AGAIN', start: 'AGAIN', b: 'ENOUGH' } };
        }
        if (this.phase === PHASE.FINISHED) {
            return { mode: 'start', labels: { a: '—', start: 'NEXT', b: '—', aDim: true, bDim: true } };
        }
        return this.run.controls();
    }

    render(ctx) {
        const { discipline, player, players } = this;
        const blink = Math.floor(this.totalTimer * 3) % 2 === 0;

        this.run.render(ctx);
        const names = players.map(({ name }) => name.slice(0, 10));
        const whose = this.phase === PHASE.PLAYING && this.run.headline;
        this.renderer.renderStatusHeader(discipline.name, whose || (names.length > 2 ? `${names.length} AT THE TABLE` : names.join(names.join('').length > 16 ? '-' : ' - ')));
        // While playing, the bottom strip belongs to the event's own controls
        if (this.phase === PHASE.PLAYING) {
            if (this.target) drawRecordTag(ctx, this.target, discipline.metric);
        } else if (this.phase === PHASE.WARMUP && this.duel) {
            drawTwoWarmUps(ctx, this.run.rituals.map((ritual, i) => (ritual.acting ? { line: ritual.line, accent: players[i].sponsor?.ui_accent || '#FFDB00' } : null)), this.isMobile());
        } else if (this.phase === PHASE.WARMUP) {
            drawWarmUpPlate(ctx, { name: player.name, line: this.warmUp.line, mobile: this.isMobile(), accent: player.sponsor?.ui_accent });
            this.warmUp.drawCloseUp(ctx, this.run.hold);
        } else if (this.target && this.phase !== PHASE.FINISHED) {
            drawRecordPlate(ctx, this.target, discipline.metric);
        } else if (!this.duel && !this.group) {
            drawNamePlate(ctx, player);
        }
        if (this.message && this.phase !== PHASE.FINISHED) drawToast(ctx, this.message, this.run.alarmed);

        if (this.phase === PHASE.INTRO && this.duel) {
            drawDuelCard(ctx, {
                players,
                ready: this.ready,
                heading: this.heading,
                title: discipline.title,
                ...this.rules,
                perks: players.map((each) => this.trick(each)),
                mobile: this.isMobile(),
                blink,
                time: this.totalTimer
            });
        } else if (this.phase === PHASE.INTRO && players.length > 1) {
            drawTableCard(ctx, {
                players,
                perks: players.map((each) => this.trick(each)),
                heading: this.heading,
                title: discipline.title,
                ...this.rules,
                mobile: this.isMobile(),
                blink,
                time: this.totalTimer
            });
        } else if (this.phase === PHASE.INTRO) {
            drawRulesCard(ctx, {
                player,
                heading: this.heading,
                title: discipline.title,
                ...this.rules,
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
                player: players[this.champion],
                beat: this.recordBeat(),
                age: this.cardTimer,
                mobile: this.isMobile(),
                blink: blink && this.actionLock <= 0
            });
            this.confetti.draw(ctx);
        } else if (this.card === 'result' && this.practice) {
            this.practiceCard.draw(ctx, { mobile: this.isMobile(), blink });
        } else if (this.card === 'result' && this.duel) {
            drawDuelResult(ctx, {
                results: this.results,
                outcomes: this.outcomes,
                metric: discipline.metric,
                loses: discipline.loses,
                record: this.newRecord ? this.champion : null,
                age: this.cardTimer,
                notice: this.houseRule,
                mobile: this.isMobile(),
                blink
            });
        } else if (this.card === 'result' && players.length > 1) {
            drawTableResult(ctx, {
                results: this.results,
                outcomes: this.outcomes,
                metric: discipline.metric,
                record: this.newRecord ? this.champion : null,
                age: this.cardTimer,
                notice: this.houseRule,
                mobile: this.isMobile(),
                blink
            });
        } else if (this.card === 'result') {
            drawResultCard(ctx, {
                name: player.name,
                value: formatValue(discipline.metric, this.result.raw_value, { gap: true }),
                score: this.result.calculated_score,
                detail: `${this.outcomes[0].rating}  |  ${this.outcomes[0].details}`,
                promille: this.result.promille_added,
                record: Boolean(this.newRecord),
                halved: this.halved(),
                age: this.cardTimer,
                notice: this.houseRule,
                mobile: this.isMobile(),
                blink
            });
        }
    }
}
