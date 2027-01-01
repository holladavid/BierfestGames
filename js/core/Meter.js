/**
 * How well a device keeps up. `add()` hears of every picture: how long after the last one it came, and how long the
 * game worked on it (GameLoop.onFrame). What comes out of it are plain numbers.
 *
 * No DOM access on purpose: tested with `npm test`.
 */
const RATES = [30, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240]; // pictures a second that screens show
const AWAY = 1000;          // ms: whoever is gone for so long has looked at something else

export default class Meter {
    constructor() {
        this.intervals = [];
        this.work = [];
    }

    add(interval, work) {
        if (!(interval > 0) || interval > AWAY) return;
        this.intervals.push(interval);
        this.work.push(work);
    }

    get seconds() { return this.intervals.reduce((sum, ms) => sum + ms, 0) / 1000; }

    /** { frames, fps, beat, work, busiest, longest }: ms, except for the first two; null before the first picture. */
    get result() {
        const { intervals, work } = this;
        if (!intervals.length) return null;
        return {
            frames: intervals.length,
            fps: intervals.length / this.seconds,
            beat: quantile(intervals, 0.5),
            work: quantile(work, 0.5),
            busiest: quantile(work, 0.95),
            longest: Math.max(...intervals),
            intervals
        };
    }
}

export function quantile(values, share) {
    if (!values.length) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];
}

/** Pictures a second that the screen would show: from the scene that ran best. */
export function rateOf(results) {
    const best = 1000 / Math.min(...results.map(({ beat }) => beat));
    return RATES.find((rate) => Math.abs(best - rate) / rate < 0.06) ?? Math.round(best);
}

/** The share of the pictures that came at least one beat of the screen too late. */
export const lateShare = ({ intervals }, rate) => intervals.filter((ms) => ms > 1500 / rate).length / intervals.length;

/** From good to bad. */
export const GRADES = ['smooth', 'fine', 'limps', 'stuck'];

/**
 * What a player notices of it. 60 pictures a second are as good as 120; a phone that saves its battery shows 30 of them, and evenly.
 * @param {object} result of a Meter
 * @param {number} rate of the screen
 */
export function gradeOf(result, rate) {
    const { fps, longest } = result;
    const goal = Math.min(60, rate);
    if (fps < 24) return 'stuck';
    if (fps < goal * 0.75 || longest > 400) return 'limps';
    return fps >= goal * 0.95 && longest <= 120 ? 'smooth' : 'fine';
}

/** Half of the pictures, and yet hardly anything to do: somebody saves the battery, and it is not us. */
export const savesBattery = (results, rate) => rate <= 30 && results.every(({ busiest }) => busiest < 14);
