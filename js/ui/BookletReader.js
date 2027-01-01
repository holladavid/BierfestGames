/**
 * The festival booklet (guide/index.html) in front of the title screen. It is a web page of its own and can be read without
 * the game; from in here it lies on top of it, so that the band plays on and nobody has to come in through the entrance again.
 * Plain DOM: a canvas cannot be scrolled with a thumb.
 *
 * In the booklet Escape puts it away, the arrows to the left and right turn the pages, and M is the sound as everywhere; on a gamepad
 * START and the same arrows.
 */
import { playDeal, playLeaves } from '../shared/inn/sounds.js';

const ADDRESS = 'guide/index.html';

/** Where a reader lands who is at `at` and turns the page: at the top of the next one, or a bit further down a long one. */
export function nextStop(tops, at, height, step) {
    const far = height * 0.85;
    const near = 24; // that is still the same one
    if (step > 0) return Math.min(tops.find((top) => top > at + near) ?? Infinity, at + far);
    return Math.max(tops.findLast((top) => top < at - near) ?? 0, at - far, 0);
}

export default class BookletReader {
    constructor(synth) {
        this.synth = synth;
        this.sheet = null;
        this.frame = null;
    }

    get isOpen() { return this.sheet !== null; }

    open() {
        if (this.isOpen) return;
        playLeaves(this.synth);
        const sheet = document.createElement('div');
        sheet.id = 'booklet';
        sheet.setAttribute('role', 'dialog');
        sheet.setAttribute('aria-label', 'The festival booklet');
        const note = document.createElement('p'); // for as long as there is nothing to read
        note.textContent = 'SOMEBODY IS STILL READING IT.';
        const away = document.createElement('button');
        away.type = 'button';
        away.className = 'touch-btn';
        away.textContent = 'BACK TO THE TENT';
        away.addEventListener('click', () => this.close());
        const frame = document.createElement('iframe');
        frame.title = 'The Official Festival Booklet';
        frame.src = ADDRESS;
        frame.addEventListener('load', () => this.isOpen && this.arrive(note));
        sheet.append(note, away, frame);
        document.body.appendChild(sheet);
        this.sheet = sheet;
        this.frame = frame;
    }

    /** It is here: the way back leads to the running game, not to a new one. */
    arrive(note) {
        const page = this.page();
        const back = page?.querySelector('.bar > a');
        if (!back) { // no network, and what came instead is not ours to look into
            note.textContent = 'THE BOOKLET IS STILL AT THE PRINTER\'S.';
            return;
        }
        back.addEventListener('click', (e) => {
            e.preventDefault();
            this.close();
        });
        page.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (e.key === 'Escape') this.close();
            else if (step) this.turn(step);
            else if (e.code === 'KeyM') window.dispatchEvent(new KeyboardEvent('keydown', { code: e.code, key: e.key })); // whoever wants to read in peace
            else return;
            e.preventDefault();
        });
        this.sheet.classList.add('is-here');
        this.frame.contentWindow.focus();
    }

    /** The document in the frame; null before it is there, and where the browser does not let us in. */
    page() {
        try {
            return this.frame?.contentDocument ?? null;
        } catch (_) {
            return null;
        }
    }

    /** One page forward or back. */
    turn(step) {
        const page = this.page();
        const root = page?.scrollingElement;
        if (!root) return;
        const bar = page.querySelector('.bar')?.offsetHeight ?? 0;
        const tops = [...page.querySelectorAll('.page')].map((one) => Math.round(one.getBoundingClientRect().top + root.scrollTop - bar - 8));
        root.scrollTop = nextStop([...new Set(tops)].sort((a, b) => a - b), root.scrollTop, root.clientHeight - bar, step);
    }

    /** Whoever has a gamepad in their hands, or whose keys do not reach the booklet yet. */
    update(input) {
        if (input.isJustPressed('START') || input.isJustPressed('PAUSE')) this.close();
        else if (input.isJustPressed('BUTTON_A')) this.turn(-1);
        else if (input.isJustPressed('BUTTON_B')) this.turn(1);
    }

    close() {
        if (!this.isOpen) return;
        playDeal(this.synth, 1);
        this.sheet.remove();
        this.sheet = null;
        this.frame = null;
        window.focus();
    }
}
