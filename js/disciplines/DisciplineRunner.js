import { drawRulesCard, drawCountdown, drawResultCard } from '../shared/Overlays.js';
import { drawToast, drawNamePlate } from '../shared/Hud.js';
import { playCountdownBeep } from '../shared/sounds.js';
import { formatValue } from '../shared/metrics.js';
import { PERKS, perkIdOf } from '../shared/athlete/perks.js';
import { playClang } from '../shared/trickSounds.js';

export const PHASE = {
    INTRO: 'INTRO',
    COUNTDOWN: 'COUNTDOWN',
    PLAYING: 'PLAYING',
    FINISHED: 'FINISHED'
};

const INTRO_LOCK = 0.3;      // the press that started the turn must not skip the rules
const COUNTDOWN_TIME = 2.4;
const CARD_AFTER = 2.55;     // the finish has the stage to itself first
const NEXT_LOCK = 2.65;

/**
 * Runs one turn of any discipline: rules card, countdown, play, result card.
 * The disciplines themselves are listed in registry.js.
 */
export default class DisciplineRunner {
    constructor({ renderer, synth, musicPlayer = null, isMobile = () => false }) {
        this.renderer = renderer;
        this.synth = synth;
        this.musicPlayer = musicPlayer;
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
     */
    start(discipline, player, eventNumber = 1) {
        this.leave();
        this.musicPlayer?.stop();
        this.discipline = discipline;
        this.player = player;
        this.eventNumber = eventNumber;

        this.enter(PHASE.INTRO);
        this.totalTimer = 0;
        this.actionLock = INTRO_LOCK;
        this.message = '';
        this.messageTimer = 0;
        this.result = null;
        this.rating = '';
        this.details = '';
        this.done = false;
        this.cardOpen = false;

        this.run = discipline.createRun({
            player,
            synth: this.synth,
            renderer: this.renderer,
            say: (text, seconds) => this.say(text, seconds),
            isMobile: this.isMobile
        });
        this.active = true;
    }

    /** The turn is over, played to the end or not: the run stops whatever it still has going. */
    leave() {
        if (!this.active) return;
        this.active = false;
        this.run.destroy();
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
                this.enter(PHASE.COUNTDOWN);
                this.lastBeep = 4;
            }
        } else if (this.phase === PHASE.COUNTDOWN) {
            this.countDown();
        } else if (this.phase === PHASE.PLAYING) {
            if (this.run.play(dt, input)) this.finish();
        } else {
            this.run.celebrate(dt, this.phaseTimer);
            if (!this.cardOpen && this.phaseTimer >= CARD_AFTER) {
                this.cardOpen = true;
                if (this.halved()) playClang(this.synth, 0.2); // the iron liver lands on it
            }
            if (this.confirmed(input)) {
                this.synth.playConfirmSFX();
                this.done = true;
            }
        }
    }

    confirmed(input) {
        return this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'));
    }

    countDown() {
        const remaining = Math.ceil(COUNTDOWN_TIME - this.phaseTimer);
        if (remaining < this.lastBeep && remaining >= 1) {
            this.lastBeep = remaining;
            playCountdownBeep(this.synth, false);
        }
        if (this.phaseTimer >= COUNTDOWN_TIME) {
            playCountdownBeep(this.synth, true);
            this.enter(PHASE.PLAYING);
            this.run.begin();
        }
    }

    /** The player's trick, if it does anything here: the card must not promise more. */
    trick() {
        const id = perkIdOf(this.player);
        const perk = PERKS[id];
        if (!perk) return null;
        const everywhere = !perk.onPlay && (perk.judges || perk.promille);
        return everywhere || this.discipline.tricks?.[id] ? perk : null;
    }

    /** True if the player's liver takes less than the event pours in. */
    halved() {
        return (PERKS[perkIdOf(this.player)]?.promille ?? 1) < 1;
    }

    finish() {
        const { discipline, player } = this;
        const outcome = this.run.outcome();
        const perk = perkIdOf(player);
        const promille = discipline.promille * (PERKS[perk]?.promille ?? 1);
        this.enter(PHASE.FINISHED);
        this.actionLock = NEXT_LOCK;
        this.say('', 0);
        this.rating = outcome.rating;
        this.details = outcome.details;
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
            promille_added: Math.round(promille * 100) / 100
        };
    }

    /** What the touch buttons should offer. */
    controls() {
        if (this.phase === PHASE.INTRO) {
            return { mode: 'start', labels: { a: '—', start: 'START', b: '—', aDim: true, bDim: true } };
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
        if (this.phase !== PHASE.PLAYING) drawNamePlate(ctx, player);
        if (this.message && this.phase !== PHASE.FINISHED) drawToast(ctx, this.message, this.run.alarmed);

        if (this.phase === PHASE.INTRO) {
            drawRulesCard(ctx, {
                player,
                eventNumber: this.eventNumber,
                title: discipline.title,
                rules: discipline.rules,
                perk: this.trick(),
                mobile: this.isMobile(),
                blink
            });
        } else if (this.phase === PHASE.COUNTDOWN) {
            drawCountdown(ctx, Math.max(1, Math.ceil(COUNTDOWN_TIME - this.phaseTimer)));
        } else if (this.phase === PHASE.FINISHED && this.phaseTimer >= CARD_AFTER) {
            drawResultCard(ctx, {
                name: player.name,
                value: formatValue(discipline.metric, this.result.raw_value, { gap: true }),
                score: this.result.calculated_score,
                detail: `${this.rating}  |  ${this.details}`,
                promille: this.result.promille_added,
                halved: this.halved(),
                age: this.phaseTimer - CARD_AFTER,
                mobile: this.isMobile(),
                blink
            });
        }
    }
}
