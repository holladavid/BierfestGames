/**
 * The smallest complete discipline: as many taps on A as you can in three seconds.
 * Only the tests play it, and doc/ADDING_A_DISCIPLINE.md points here.
 */
import DisciplineRun from '../../js/disciplines/DisciplineRun.js';
import { drawText } from '../../js/render/PixelFont.js';

const DURATION = 3;

class TapSprintRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.left = DURATION;
        this.taps = 0;
    }

    begin() {
        this.say('TAP A!', 1);
    }

    play(dt, input) {
        if (input.isJustPressed('BUTTON_A')) this.taps++;
        this.left = Math.max(0, this.left - dt);
        return this.left <= 0;
    }

    outcome() {
        return {
            value: this.taps,
            score: Math.min(10, Math.max(1, this.taps / 2)),
            mistakes: 0,
            rating: 'FAST FINGERS!',
            details: `TAPS:${this.taps}`
        };
    }

    render(ctx) {
        this.renderer.clear('#000020');
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, `${this.taps} TAPS  ${this.left.toFixed(1)}s`, 160, 100);
        ctx.textAlign = 'left';
    }
}

export default {
    id: 'tap_sprint',
    name: 'TAP SPRINT',
    short: 'TAPS',
    title: 'TAP SPRINT (3 s)',
    rules: [{ text: 'HIT [A] AS OFTEN AS YOU CAN', color: '#CCCCCC' }],
    metric: { label: 'TAPS', unit: '', decimals: 0, better: 'higher' },
    record: 12,
    mistakes: 'FAULTS',
    promille: 0.2,
    createRun: (context) => new TapSprintRun(context)
};
