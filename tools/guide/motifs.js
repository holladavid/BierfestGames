// Everything the booklet shows, and where to stand for it. Each picture is as wide a screen as it says (`wide`, pixels of
// the game), and `shoot(room)` puts everybody in their place and says what is cut out of it:
//
//   crop    [x, y, w, h], the stage begins at 0; a wide screen goes on to the left of that
//   draw    what is drawn instead of the whole screen; for a flip book draw(ctx, i)
//   frames  how many pictures it has, ms: how long each of them stays
//   empty   what nobody has drawn on stays see-through
//
// What begins with readme- is not for the booklet, but for the front page of the repository.

import { KIDS_EVENTS } from '../../js/disciplines/kids.js';
import { DISCIPLINES } from '../../js/disciplines/registry.js';
import { drawScene as drawFair } from '../../js/disciplines/fair-run/scene.js';
import { drawScene as drawTable } from '../../js/disciplines/table-four/scene.js';
import { THINGS } from '../../js/disciplines/bottle-caps/Table.js';
import { drawScene as drawLongTable } from '../../js/disciplines/bottle-caps/scene.js';
import { drawCloseUp } from '../../js/disciplines/finger-pull/hud.js';
import { drawScene as drawStage } from '../../js/disciplines/finger-pull/scene.js';
import { drawScene as drawYardScene } from '../../js/disciplines/can-stab/scene.js';
import BrassBand from '../../js/shared/tent/BrassBand.js';
import { drawFrontFigure } from '../../js/shared/athlete/front.js';
import { LOOKS } from '../../js/shared/athlete/looks.js';
import { drawWavingFlag } from '../../js/shared/Flags.js';
import { drawFlyUpClose } from '../../js/shared/inn/fly.js';
import { drawBehindTheTent } from '../../js/ui/behindTheTent.js';
import { BAND } from '../../js/ui/ceremonyStage.js';
import Actor from '../../js/ui/opening/Actor.js';
import { MAID, MASTER } from '../../js/ui/opening/leads.js';
import { drawBroom, drawDancePicture } from '../../js/ui/prizegiving/dancePicture.js';
import { takePhoto } from '../../js/ui/prizegiving/groupPhoto.js';
import { coupleAt } from '../../js/ui/prizegiving/lastDance.js';

const [PHONE, STAGE, CINEMA] = [432, 320, 540];
const [CHUG, LIFT, TOAST, PULL, CAPS, CANS, RUN] = DISCIPLINES;
const TWELFTH = 1000 / 12;

/** In time and without a cough. */
const drinks = (run) => {
    let ready = 0;
    return () => {
        const green = run.chokeTimer <= 0 && !(run.napTimer > 0) && (run.swallowTimer <= 0 || run.getSwallowProgress() >= run.holdRatio);
        ready = green ? ready + 1 : 0;
        if (ready < 4) return {};
        ready = 0;
        return { [run.expectedButton]: true };
    };
};
const holds = (run) => () => ({ BUTTON_A: run.arm.height + run.arm.speed * 0.15 < 0, BUTTON_B: run.cooldown <= 0 && run.arm.steady && run.elapsed > 3 });

/** Somebody at the fair, or nobody: `x` px from the start, `hour`: 'night' as it comes, or 'dawn' everywhere. */
function fair(room, look = 'girgl') {
    const run = room.play(RUN, [look]);
    Object.assign(run, { field: ['resi', 'xaver'], started: true, message: null });
    run.runner.open = [];
    run.runner.does = 'RUNS';
    run.runner.way.length = 0; // and nothing lies about
    const place = (what, nth = 0) => run.runner.course.props.filter((one) => one.what === what)[nth].x;
    return { run, place, stand: (x, time = 20) => { run.runner.x = x; run.time = time; } };
}

const SMALL = [200, 112];

export const MOTIFS = {
    // --- the front page of the repository ----------------------------------------------------------------------
    'readme-title': { wide: PHONE, shoot: (room) => { room.enter('START_SCREEN'); room.wait(14.2); return { crop: [-44, 0, 408, 200] }; } },
    'readme-chug': { wide: STAGE, shoot: (room) => { const run = room.play(CHUG, ['zenzi']); room.wait(3.1, drinks(run)); return { crop: [60, 40, ...SMALL] }; } },
    'readme-table': { wide: STAGE, shoot: (room) => { room.play(TOAST, ['mitzi', 'sepp']); room.wait(8); return { crop: [100, 32, ...SMALL] }; } },
    'readme-fair': { wide: PHONE, shoot: (room) => {
        const { run, stand, place } = fair(room, 'hias'); run.early = true; stand(place('show') + 60);
        return { crop: [20, 46, ...SMALL], draw: (ctx) => drawFair(ctx, run) };
    } },
    'readme-meadow': { wide: PHONE, shoot: (room) => {
        room.table(['girgl', 'vroni', 'korbi'], [CHUG], { results: true }); room.enter('PODIUM'); room.wait(1.2);
        return { crop: [28, 70, ...SMALL] };
    } },

    // --- the cover ---------------------------------------------------------------------------------------------
    cover: { wide: CINEMA, shoot: () => ({
        crop: [-104, 24, 224, 170], frames: 24, ms: TWELFTH, draw: (ctx, i) => drawBehindTheTent(ctx, { time: 40 + i / 12, beat: 72 + i / 4 })
    }) },

    // --- an evening in six pictures ---------------------------------------------------------------------------------
    'evening-1-office': { wide: STAGE, shoot: (room) => { room.enter('LOBBY'); room.wait(2.4); return { crop: [0, 24, 320, 154] }; } },
    'evening-2-slate': { wide: STAGE, shoot: (room) => {
        room.app.lobby.players = room.people(['sepp', 'resi', 'girgl']);
        room.enter('PROGRAMME'); room.wait(4.5);
        return { crop: [0, 24, 320, 154] };
    } },
    'evening-3-event': { wide: STAGE, shoot: (room) => {
        const run = room.play(LIFT, ['vroni']); room.wait(7, holds(run));
        return { crop: [0, 24, 320, 154] };
    } },
    'evening-4-thirst': { wide: STAGE, shoot: (room) => {
        room.table(['gretl', 'sepp'], [CHUG, LIFT]);
        room.app.breakScreen.start({ player: room.app.tournament.players[0], next: LIFT, drink: () => {}, track: null });
        room.app.stateMachine.currentState = 'BREAK';
        room.app.breakScreen.pour?.();
        for (let i = 0; i < 130; i++) room.app.breakScreen.update(1 / 60, room.input);
        return { crop: [0, 24, 320, 154], draw: () => room.app.breakScreen.render(true) };
    } },
    'evening-5-jury': { wide: STAGE, shoot: (room) => {
        const players = room.table(['zenzi'], [CHUG]);
        const { tournament } = room.app;
        tournament.recordRun([{ player_id: players[0].id, player_name: 'ZENZI', look: 'zenzi', sponsor: players[0].sponsor, raw_value: 8.4, calculated_score: 9.4, promille_added: 0.4, mistakes: 0, tricks: {}, perk: 'charmer', rating: '', details: '' }]);
        room.enter('JUDGES_SCORING'); room.wait(7.4);
        return { crop: [0, 24, 320, 154] };
    } },
    'evening-6-morning': { wide: STAGE, shoot: (room) => {
        room.table(['girgl', 'vroni', 'korbi', 'sepp', 'alois'], [CHUG], { results: true });
        room.enter('PODIUM'); room.app.prizeGiving.show('entrance'); room.wait(8.5);
        return { crop: [0, 24, 320, 154] };
    } },

    // --- how to ------------------------------------------------------------------------------------------------------
    'kids-floss': { wide: STAGE, shoot: (room) => { // at the stall on the children's day, and it is going to be a big one
        const { runner } = room.play(KIDS_EVENTS.at(-1), ['liesl']);
        runner.x = runner.course.queue.at - 30;
        room.until(() => runner.station, { BUTTON_A: true });
        const { rules } = runner.station;
        room.until(() => rules.phase === 'DRUM', (i) => ({ BUTTON_A: i % 2 && rules.guest.does === 'away' && !rules.passing }));
        room.until(() => rules.cloud >= 4 && rules.at > -0.24 && rules.at < 0, (i) => ({ BUTTON_A: i % 2 && rules.now && rules.cloud < 4 }));
        return { crop: [62, 46, 196, 126] };
    } },
    phone: { wide: PHONE, shoot: (room) => {
        const { stand, place } = fair(room, 'resi'); stand(place('table') - 40);
        return { crop: [-56, 0, 432, 200] };
    } },
    'gold-word': { wide: STAGE, shoot: (room) => { room.play(TOAST, ['mitzi', 'sepp']); room.wait(8); return { crop: [133, 34, 144, 80] }; } },
    'gold-barrel': { wide: STAGE, shoot: (room) => {
        const run = room.play(CANS, ['resi', 'girgl']);
        room.until(() => run.round.drinkers[0].golden, (i) => ({ BUTTON_A: i % 240 < 232 }));
        return { crop: [0, 96, 144, 80] };
    } },

    // --- who is who ----------------------------------------------------------------------------------------------------
    ...Object.fromEntries(LOOKS.map((look) => [`who-${look.id}`, { wide: STAGE, shoot: () => ({
        crop: [124, 60, 72, 62], empty: true, draw: (ctx) => { // all of them eye to eye, as on a photograph for a passport
            const { head } = drawFrontFigure(ctx, look, 160, 150, { time: 0.4, shadow: false });
            ctx.clearRect(0, 0, 320, 200);
            drawFrontFigure(ctx, look, 160, 150 + 92 - Math.round(head.y), { time: 0.4, shadow: false });
        }
    }) }])),

    // --- the events: a story and a picture ----------------------------------------------------------------------------------
    'chug-karl': { wide: STAGE, shoot: (room) => {
        const run = room.play(CHUG, ['alois']); room.until(() => run.karlLeft !== null, drinks(run)); room.wait(0.3, drinks(run));
        return { crop: [92, 40, 136, 160] };
    } },
    'chug-lane': { wide: STAGE, shoot: (room) => {
        const run = room.play(CHUG, ['zenzi']); room.wait(3.1, drinks(run));
        return { crop: [0, 22, 320, 178] };
    } },
    'lift-snail': { wide: STAGE, shoot: (room) => {
        const run = room.play(LIFT, ['alois']); room.wait(26, holds(run));
        return { crop: [128, 150, 98, 32], frames: 24, ms: 1000 / 6, draw: (_, i) => { run.time = 300 + i / 6; run.tent.gloom = 0; room.app.render(); } };
    } },
    'lift-cord': { wide: STAGE, shoot: (room) => {
        const run = room.play(LIFT, ['toni']); room.wait(16, holds(run));
        return { crop: [90, 60, 150, 134] };
    } },
    'toast-company': { wide: STAGE, shoot: (room) => {
        const run = room.play(TOAST, ['korbi', 'sepp']); room.wait(2.4);
        return { crop: [0, 60, 320, 96], draw: (ctx) => { drawTable(ctx, run); drawFlyUpClose(ctx, 205, 126, { rubs: true, time: 2 }); } };
    } },
    'toast-gold': { wide: STAGE, shoot: (room) => {
        room.play(TOAST, ['mitzi', 'sepp']); room.wait(8);
        return { crop: [20, 34, 280, 166] };
    } },
    'pull-fists': { wide: PHONE, shoot: (room) => {
        const run = room.play(PULL, ['zenzi', 'xaver']); room.wait(1.3);
        run.tent.player = null; // no banner, and nobody calls out
        run.tent.shouted = null;
        return { crop: [58, 48, 204, 124], draw: (ctx) => { run.tent.drawBack(ctx); drawStage(ctx, run); drawCloseUp(ctx, run.players, run.closeUpAge, 3); } };
    } },
    'pull-gold': { wide: STAGE, shoot: (room) => {
        const run = room.play(PULL, ['toni', 'hias']); room.until(() => run.phase === 'PULL'); room.wait(3, (i) => ({ BUTTON_A: i % 100 < 70, BUTTON_B: i % 90 > 40 }));
        return { crop: [0, 22, 320, 178] };
    } },
    'caps-arm': { wide: STAGE, shoot: (room) => {
        const run = room.play(CAPS, ['liesl', 'hias']);
        const { table } = run;
        table.things = THINGS.filter(({ id }) => ['arm', 'radish'].includes(id)).map((thing) => ({ ...thing, solid: true }));
        for (const [owner, x, z] of [[1, 0.24, 1.02], [0, -0.06, 1.16]]) table.caps.push({ owner, x, z, vx: 0, vz: 0, points: 0, gone: null, bitten: 0, air: 0, held: false, share: 0 });
        run.rituals = null; run.phase = 'WAIT';
        return { crop: [150, 84, 116, 74], draw: (ctx) => drawLongTable(ctx, run) };
    } },
    'caps-table': { wide: STAGE, shoot: (room) => {
        room.play(CAPS, ['liesl', 'hias']); room.wait(9, (i) => ({ BUTTON_A: i % 200 > 60 && i % 200 < 95 }));
        return { crop: [0, 22, 320, 178] };
    } },
    'cans-night': { wide: CINEMA, shoot: (room) => {
        const run = room.play(CANS, ['resi', 'girgl']);
        return { crop: [-110, 24, 188, 172], frames: 24, ms: TWELFTH, draw: (ctx, i) => { run.time = 10 + i / 12; run.beat = 12 + i / 4; drawYardScene(ctx, run); } };
    } },
    'cans-duel': { wide: STAGE, shoot: (room) => {
        room.play(CANS, ['resi', 'girgl']); room.wait(4.4, (i) => ({ BUTTON_A: i % 90 < 50, BUTTON_B: i % 80 < 45 }));
        return { crop: [0, 22, 320, 178] };
    } },
    'run-dawn': { wide: PHONE, shoot: (room) => {
        const { run, stand, place } = fair(room); run.early = true; stand(place('show') + 60);
        return { crop: [-56, 24, 432, 160], draw: (ctx) => drawFair(ctx, run) };
    } },
    'run-finish': { wide: PHONE, shoot: (room) => {
        const { run, stand } = fair(room, 'alois'); stand(run.runner.course.length); Object.assign(run, { over: true, since: 0.3 });
        return { crop: [14, 24, 224, 160], draw: (ctx) => drawFair(ctx, run) };
    } },
    ...Object.fromEntries(['wheat', 'cans', 'sausages', 'lukas', 'carousel'].map((id) => [`stop-${id}`, { wide: STAGE, shoot: (room) => {
        const { run, stand } = fair(room); const station = run.runner.course.station(id); run.runner.open = ['wheat', 'cans', 'sausages', 'lukas', 'carousel', 'loo'];
        const middle = station.x + station.w / 2; stand(middle - 68);
        return { crop: [66, 24, 188, 158], draw: (ctx) => drawFair(ctx, run) };
    } }])),
    'bus-stop': { wide: STAGE, shoot: (room) => {
        const { run, stand, place } = fair(room, 'alois'); stand(place('stop') - 60);
        return { crop: [40, 40, 200, 140], draw: (ctx) => drawFair(ctx, run) };
    } },

    // --- who has paid for it ----------------------------------------------------------------------------------------------------
    ...Object.fromEntries(['grinness', 'heineklon', 'jaegerkleister', 'mack_damions_no8', 'caronas_extra', 'budweicher', 'schmirnoffski', 'tyger_brew'].map((id) => [`ad-${id.replaceAll('_', '-')}`, { wide: STAGE, shoot: (room) => {
        const sponsor = room.app.sponsors.find((one) => one.id === id);
        return { crop: [101, 62, 52, 30], empty: true, draw: (ctx) => drawWavingFlag(ctx, sponsor, 103, 64, 0.4) };
    } }])),

    // --- the morning ------------------------------------------------------------------------------------------------------------
    'training-tent': { wide: PHONE, shoot: (room) => { room.enter('TRAINING'); room.wait(3); return { crop: [-56, 24, 432, 152] }; } },
    'prize-photo': { wide: STAGE, shoot: (room) => {
        const print = takePhoto(room.people(['girgl', 'vroni', 'korbi', 'sepp', 'toni', 'liesl']).map((p) => ({ player_id: p.id, player_name: p.name, look: p.look })));
        return { crop: [4, 22, print.width, print.height], draw: (ctx) => ctx.drawImage(print, 4, 22) };
    } },
    broom: { wide: STAGE, shoot: () => ({ // the mayor sends his regards
        crop: [0, 130, 150, 52], empty: true, draw: (ctx) => drawBroom(ctx, { push: 1, reach: 0.45, leaves: 0 })
    }) },
    tug: { wide: STAGE, shoot: (room) => {
        const players = room.table(['zenzi', 'sepp', 'resi'], [CHUG]);
        room.app.tournament.recordRun([{ player_id: players[0].id, player_name: 'ZENZI', look: 'zenzi', sponsor: players[0].sponsor, raw_value: 9.9, calculated_score: 8.4, promille_added: 0.4, mistakes: 1, tricks: {}, perk: null, rating: '', details: '' }]);
        room.enter('JUDGES_SCORING');
        room.input.takeTaps = () => ({ left: Math.random() < 0.3 ? 1 : 0, right: Math.random() < 0.18 ? 1 : 0 });
        room.until(() => room.app.scoringScreen.tug?.running); room.wait(1.6);
        return { crop: [0, 24, 320, 176] };
    } },
    'last-dance': { wide: PHONE, shoot: (room) => {
        const [he, she] = [new Actor(MASTER), new Actor(MAID)];
        const band = new BrassBand(Math.random, BAND);
        const draw = (ctx, i) => {
            const time = 3 + i / 12;
            const couple = coupleAt(time);
            for (const [who, step] of [[he, couple.he], [she, couple.she]]) { who.play(step.pose, { once: step.pose === 'puts' }); if (step.pose === 'dance') who.at = who.tags.get('dance')[0] + couple.step; }
            drawDancePicture(ctx, { time, looks: ['girgl', 'vroni', 'korbi'], sponsor: room.app.sponsors[2], band, beat: time * 1.5, he, she, blush: 1 });
        };
        return { crop: [-30, 24, 330, 164], frames: 24, ms: TWELFTH, draw };
    } }
};
