/**
 * The smallest complete discipline: as many taps on A as you can in three seconds.
 * Only the tests play it, and doc/ADDING_A_DISCIPLINE.md points here.
 */
import DisciplineRun from '../../js/disciplines/DisciplineRun.js';
import { drawText } from '../../js/render/PixelFont.js';
import { board } from '../../js/shared/Hud.js';
import { drawFrontFigure } from '../../js/shared/athlete/front.js';
import { getLook } from '../../js/shared/athlete/looks.js';
import Festzelt from '../../js/shared/tent/Festzelt.js';

const DURATION = 3;

class TapSprintRun extends DisciplineRun {
    constructor(context) {
        super(context);
        this.left = DURATION;
        this.taps = 0;
        this.time = 0;
        this.tent = new Festzelt({ player: this.player });
        this.tent.hum.start(this.synth);
    }

    animate(dt) {
        super.animate(dt);
        this.time += dt;
        this.tent.update(dt, { heat: this.taps / 12 });
    }

    begin() {
        this.say('TAP A!', 1);
    }

    play(dt, input) {
        if (input.isJustPressed('BUTTON_A')) {
            this.taps++;
            this.tent.pulse();
        }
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
        this.tent.drawBack(ctx);
        drawFrontFigure(ctx, getLook(this.player.look), 160, 172, { time: this.time, bob: this.taps % 2 });
        this.tent.drawFront(ctx);
        board(ctx, 118, 180, 84, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, `${this.taps} TAPS  ${this.left.toFixed(1)}s`, 160, 190);
        ctx.textAlign = 'left';
    }

    onPause() {
        super.onPause();
        this.tent.hum.setHeat(0);
    }

    destroy() {
        this.tent.hum.stop();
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
    judgeLines: { dieter: { wild: ['FLINKE FINGER!'] } },
    promille: 0.2,
    needs: ['technique'],
    createRun: (context) => new TapSprintRun(context)
};
