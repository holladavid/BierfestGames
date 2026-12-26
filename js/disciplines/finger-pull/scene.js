import { getLook } from '../../shared/athlete/looks.js';
import { drawFireman, drawHost, drawPretzelAndDog, drawStand } from './crew.js';
import { aloneAt, drawBehind, drawBetween, drawInFront, mugsAreGone, sagOf } from './effects.js';
import { drawLoser, drawMugs, drawStars, drawWinner } from './finale.js';
import { drawLoose, drawSeated, drawStrap, drawWhip, seated } from './pullers.js';
import { SEATS, FLOOR, STRAP, drawStool, drawTable } from './stage.js';

/**
 * Everything on the stage from back to front. `run` is a FingerPullRun; what somebody does is worked
 * out from its state in pullers.js, crew.js and finale.js. Returns whether Waldi is there.
 */
export function drawScene(ctx, run) {
    const { players, phase, last, rituals } = run;
    const looks = players.map(({ look }) => getLook(look));
    const won = phase === 'WON';
    const over = won && last.why === 'edge';
    const winner = won ? last.winner : null;

    [0, 1].forEach((side) => {
        const catches = over && side === winner && run.age > 0.25 && run.age < 1.75 ? Math.min(1, (run.age - 0.25) / 0.25) : 0;
        drawFireman(ctx, run, side, { catching: catches, behind: Boolean(rituals) });
    });
    drawBehind(ctx, run);
    drawHost(ctx, run);
    drawBetween(ctx, run);

    if (rituals) { // before they sit down, each of them has something to do
        SEATS.forEach((x, i) => drawStool(ctx, x, i));
        drawTable(ctx);
        drawMugs(ctx, null, 0);
        drawStand(ctx);
        drawPretzelAndDog(ctx, null, 0);
        drawLoose(ctx, 136);
        rituals.forEach((ritual, i) => {
            if (ritual.acting) ritual.drawFigure(ctx, SEATS[i] + (i ? 8 : -8), FLOOR);
            else drawSeated(ctx, looks[i], seated(run, i));
        });
        return false;
    }

    // the pretzel hangs behind everybody until it falls; then it, and whoever comes for it, are in front
    const since = run.pretzel === null ? null : run.time - run.pretzel.at;
    const hangs = since === null || since < 0;
    const stands = () => { // it is put up again for the next round, but nobody is given two pretzels
        drawStand(ctx, over && run.age > 0.17 ? Math.min(1, (run.age - 0.17) * 5) : 0);
        if (hangs) drawPretzelAndDog(ctx, null, 0);
    };

    if (won) {
        const loser = 1 - winner;
        const across = loser ? -1 : 1;
        SEATS.forEach((x, i) => drawStool(ctx, x - Math.round(run.bout.pull * 8), i, over && run.age < 0.5 ? 3 : 0));
        drawWinner(ctx, run, looks[winner], winner);
        const head = drawLoser(ctx, run, looks[loser], loser);
        drawTable(ctx);
        stands();
        drawMugs(ctx, over ? run.age : null, across);
        if (head) drawStars(ctx, head, run.time);
    } else {
        const seats = players.map((_, i) => seated(run, i));
        seats.forEach(({ x, tipped }, i) => drawStool(ctx, x, 1 - i, tipped));
        drawTable(ctx);
        stands();
        if (!mugsAreGone(run)) drawMugs(ctx, null, 0, run.shakeTimer > 0 ? run.time : 0);
        const at = seats.map((seat, i) => drawSeated(ctx, looks[i], seat));
        const alone = aloneAt(run);
        if (alone !== null) drawWhip(ctx, looks, at[alone].fist, alone, run.time);
        else if (run.hooked) drawStrap(ctx, looks, at[0].fist.x, at[1].fist.x, STRAP, seats.map(({ pose }) => pose.red ?? 0), sagOf(run));
        else drawLoose(ctx, 136);
        drawInFront(ctx, run, at);
    }
    return hangs ? false : drawPretzelAndDog(ctx, since, run.pretzel.dir);
}
