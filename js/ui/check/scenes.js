import { DISCIPLINES } from '../../disciplines/registry.js';

/**
 * What the man from the testing office wants to see: the scenes in which a device has the most to do, each with its
 * own music. `open(app)` puts one on the stage and returns { update(dt), render(), close() }. Nothing that happens here
 * is written down anywhere: no record, no tab, no player in the book.
 */
const IDLE = { isPressed: () => false, isJustPressed: () => false, takeTaps: () => ({ left: 0, right: 0 }) };
const event = (id) => DISCIPLINES.find((discipline) => discipline.id === id);
const LOOKS = ['resi', 'korbi', 'mitzi', 'girgl', 'sepp', 'vroni', 'hias', 'traudl'];

function guests(app, many) {
    return LOOKS.slice(0, many).map((look, i) => ({
        id: `check_${i}`, name: look.toUpperCase(), look, sponsor: app.sponsors[i % app.sponsors.length] ?? null, promille: 0.4 * i, introduced: true
    }));
}

/** An event in the middle of the evening, without cards, rituals and countdown. `press(t)` is what the thumbs do. */
function played(app, id, many, press) {
    const { runner } = app;
    runner.start(event(id), guests(app, many), 1, null, null, { field: many });
    runner.run.takeHold();
    runner.beginPlay();
    let time = 0;
    let held = {};
    return {
        update(dt) {
            time += dt;
            const was = held;
            held = press(time);
            if (runner.phase !== 'PLAYING') return; // a very short feast
            runner.update(dt, { ...IDLE, isPressed: (key) => Boolean(held[key]), isJustPressed: (key) => Boolean(held[key] && !was[key]) });
        },
        render: () => runner.render(app.renderer.ctx),
        close: () => runner.leave()
    };
}

export const SCENES = [
    {
        id: 'tent', name: 'THE FULL TENT', seconds: 7, says: 'SO THIS IS BEER.',
        open(app) {
            const { intro } = app;
            intro.reset(app.titleTrack());
            intro.ratingText = 'TAPPED FOR THE OFFICE';
            intro.enterState('FOUNTAIN'); // froth, confetti, flying hats, and then the waltz
            return { update: (dt) => intro.update(dt, IDLE), render: () => intro.render(), close: () => intro.stopAudio() };
        }
    },
    {
        id: 'title', name: 'THE TITLE', seconds: 5, says: 'WHOSE TEETH ARE THOSE?',
        open(app) {
            app.title.enter(null);
            app.musicPlayer.playTrack(app.titleTrack(), 0, { loop: true });
            return { update: (dt) => app.title.update(dt), render: () => app.title.render(), close() {} };
        }
    },
    {
        id: 'table', name: 'TABLE FOUR', seconds: 7, says: 'FIVE PASSENGERS. NO TICKETS.',
        open: (app) => played(app, 'zuprosten', 4, (t) => ({ BUTTON_A: t % 2 > 1 }))
    },
    {
        id: 'run', name: 'THE FAIR RUN', seconds: 10, says: 'NO RUNNING IN THE CORRIDOR!',
        open: (app) => played(app, 'volksfestlauf', 1, (t) => ({ BUTTON_A: true, BUTTON_B: t % 1.3 > 1.2 }))
    },
    {
        id: 'podium', name: 'THE PRIZE-GIVING', seconds: 8, says: 'AND WHO PAYS FOR THE FIREWORKS?',
        open(app) {
            const players = guests(app, 8);
            app.prizeGiving.start(players.map(({ id, name, sponsor, look }, i) => ({ player_id: id, player_name: name, sponsor, look, calculated_score: 9 - i })), players, { short: true });
            return { update: (dt) => app.prizeGiving.update(dt, IDLE), render: () => app.prizeGiving.render(), close() {} };
        }
    }
];
