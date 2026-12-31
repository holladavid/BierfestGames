import { PODIUM_BUTTONS, drawFooterButtons, hitFooterButton } from '../../shared/FooterButtons.js';

const KEYS = [['BUTTON_A', 'rematch'], ['BUTTON_B', 'slate'], ['ROW_UP', 'photo'], ['START', 'lobby']];
const LEADS_TO = { rematch: 'REMATCH', slate: 'SLATE', photo: 'PHOTO', lobby: 'LOBBY' };

/**
 * The signs at the end of a prize-giving, whichever picture that is, and what somebody has chosen: `exit` is null, 'REMATCH', 'SLATE',
 * 'PHOTO' or 'LOBBY'. For a moment after they have been put up nothing can be pressed: whoever is still clapping shall not go home by accident.
 */
export default class Signs {
    constructor({ synth = null, musicPlayer = null, input = null, buttons = PODIUM_BUTTONS } = {}) {
        Object.assign(this, { synth, musicPlayer, input, usual: buttons });
        this.reset();
    }

    reset() {
        this.buttons = this.usual;
        this.exit = null;
        this.lock = 0;
    }

    /** Here they are, or something in front of them has been taken away again. */
    put(buttons = this.buttons, seconds = 1) {
        this.buttons = buttons;
        this.lock = seconds;
    }

    update(dt) { this.lock = Math.max(0, this.lock - dt); }

    press(input) {
        if (this.lock > 0) return;
        const hit = KEYS.find(([key, id]) => input.isJustPressed(key) && this.buttons.some((sign) => sign.id === id));
        if (hit) this.choose(hit[1]);
    }

    /** One of the signs, and nothing else. */
    tap(vx, vy) {
        if (this.lock > 0) return true;
        const hit = hitFooterButton(this.buttons, vx, vy);
        if (hit) this.choose(hit);
        return hit !== null;
    }

    /** A rematch asks first, and behind the slate the party goes on: only whoever goes home ends the music. */
    choose(id) {
        if (id === 'lobby') {
            this.musicPlayer?.stop();
            this.synth?.playConfirmSFX?.();
        } else this.synth?.playSelectSFX?.();
        this.exit = LEADS_TO[id];
    }

    draw(ctx, time) {
        drawFooterButtons(ctx, this.buttons, { mobile: Boolean(this.input?.isMobileMode()), blink: Math.floor(time * 3) % 2 === 0 });
    }
}
