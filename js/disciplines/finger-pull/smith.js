import { SMITH_LOOK } from '../../shared/athlete/looks.js';

/** Sits down where somebody has nobody to sit down with. It would not be fair otherwise: he takes the little finger. */
export const SMITH = { id: 'house_smith', name: 'THE SMITH', look: SMITH_LOOK.id, sponsor: null, promille: 0, house: true, handicap: 0.9 };

const LAG = 0.5;        // s until he has noticed what the other one does
const AWAKE = 0.5;      // how often he notices at all
const NERVE = 0.45;     // at most so much of his breath is left when he lets go
const PATIENCE = 0.7;   // s with full lungs, and then he simply pulls

/**
 * His head: he waits until the other one breathes and pulls then. But he is slow, his mind is on
 * his forge now and then, and sometimes he pulls until he is blue in the face. `random` for the tests.
 */
export default class SmithsHead {
    constructor(random = Math.random) {
        this.random = random;
        this.nextRound();
    }

    nextRound() {
        this.seen = [{ dt: LAG, pulls: true }]; // he has not heard the call yet
        this.lag = LAG;
        this.awake = null;      // whether he notices that the other one breathes, this time
        this.rested = 0;        // s with full lungs
        this.makeUpHisMind();
    }

    makeUpHisMind() {
        this.nerve = this.random() * NERVE;
        this.patience = 0.3 + this.random() * PATIENCE;
    }

    /** Whether he presses now; `me` and `other` are the two of a Bout. */
    decide(dt, me, other) {
        this.seen.push({ dt, pulls: other.holding });
        this.lag += dt;
        while (this.seen.length > 1 && this.lag - this.seen[0].dt >= LAG) this.lag -= this.seen.shift().dt;
        const { pulls } = this.seen[0]; // as he sees it
        if (pulls) this.awake = null;
        else this.awake ??= this.random() < AWAKE;
        const chance = !pulls && this.awake;
        if (me.holding) {
            this.rested = 0;
            if (me.breath > this.nerve || (chance && me.breath > 0.1)) return true;
            this.makeUpHisMind();
            return false;
        }
        if (me.breath >= 0.97) this.rested += dt;
        return (chance && me.breath > 0.45) || this.rested > this.patience;
    }
}
