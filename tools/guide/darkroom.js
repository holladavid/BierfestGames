// The darkroom: takes hold of the running game, stops its clock and moves everybody by hand, sixtieth by sixtieth, until
// they stand where the photographer wants them. Runs in the browser (tools/capture_guide.mjs opens it).
//
// Chance is the same every time, so the same picture comes out every time.

const FPS = 60;

export default class Darkroom {
    constructor(app) {
        this.app = app;
        this.ctx = app.renderer.ctx;
        this.held = {};
        this.was = {};
        this.input = {
            isPressed: (button) => Boolean(this.held[button]), isJustPressed: (button) => Boolean(this.held[button] && !this.was[button]),
            takeTaps: () => ({ left: 0, right: 0 }), isMobileMode: () => this.mobile
        };
        this.mobile = true;
        app.loop.stop();
        app.savedGame.save = () => {};
        app.updateMobileControls = () => {};
        app.keepsake.storage = null;
        app.menu.close();
        window.sameAgain(); // the dice (tools/capture_guide.mjs)
        // And two clocks that do not wait for anybody: that of the browser, and that of the sound card
        this.now = 10;
        performance.now = () => this.now * 1000;
        app.synth.resume();
        if (app.synth.ctx) Object.defineProperty(app.synth.ctx, 'currentTime', { get: () => this.now });
    }

    /** So many seconds go by; `keys(i)` or one set of them: what is held down meanwhile. */
    wait(seconds, keys = {}) {
        for (let i = 0; i < Math.round(seconds * FPS); i++) {
            this.was = this.held;
            this.held = typeof keys === 'function' ? keys(i) ?? {} : keys;
            this.now += 1 / FPS;
            this.app.stateMachine.update(1 / FPS, this.input);
        }
        this.held = {};
    }

    /** ...until something has happened. */
    until(happens, keys = {}, most = 60) {
        for (let i = 0; i < most * FPS; i++) {
            if (happens()) return;
            this.wait(1 / FPS, typeof keys === 'function' ? () => keys(i) : keys);
        }
        throw new Error(`Nobody has seen it: ${happens}`);
    }

    enter(state) { this.app.stateMachine.transitionTo(state); this.app.transition.left = 0; }

    people(looks, promille = 0.4) {
        return looks.map((look, i) => ({ id: `p${i}`, name: look.toUpperCase(), look, sponsor: this.app.sponsors[(i * 3 + 6) % 8], promille, drinks: 1, introduced: true }));
    }

    /** They sit down for a tournament of these events; `results`: one of them is over already. */
    table(looks, events, { results = false, promille } = {}) {
        const { tournament } = this.app;
        const players = this.people(looks, promille);
        const scored = players.map((p, i) => ({
            player_id: p.id, player_name: p.name, look: p.look, sponsor: p.sponsor, raw_value: 9 + i, calculated_score: Math.round((9.2 - i * 0.7) * 10) / 10,
            promille_added: 0.3, mistakes: i, tricks: {}, perk: null, judges: [], tent: 0
        }));
        const seats = events[0].table ?? (events[0].duel ? 2 : 1);
        const turns = [];
        for (let i = 0; i < players.length; i += seats) turns.push(players.slice(i, i + seats));
        Object.assign(tournament, { players, events, eventIndex: 0, turns, index: results ? turns.length : 0, history: results ? [scored] : [], results: results ? scored : [], encore: false });
        return players;
    }

    /** The event itself, without cards and countdown. Returns its run. */
    play(event, looks, options) {
        this.table(looks, [event], options);
        this.enter('PLAYING');
        this.app.runner.beginPlay();
        return this.app.runner.run;
    }

    /** What the picture shows now; `draw` instead of the whole screen. [x, y, w, h] in pixels of the stage, which begins at 0. */
    take([x, y, w, h], draw = null, { empty = false } = {}) {
        const { renderer } = this.app;
        const picture = renderer.offscreen;
        if (empty) this.ctx.clearRect(-200, 0, 800, 200);
        if (draw) draw(this.ctx);
        else this.app.render();
        const wing = (picture.width - 320) / 2;
        const from = document.createElement('canvas');
        [from.width, from.height] = [w, h];
        const ctx = from.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(picture, x + wing, y, w, h, 0, 0, w, h);
        return ctx.getImageData(0, 0, w, h).data;
    }
}
