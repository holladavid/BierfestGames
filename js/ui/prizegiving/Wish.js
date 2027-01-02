import { textWidth } from '../../render/PixelFont.js';
import { STORIES } from '../../shared/athlete/stories.js';
import { drawPrint } from '../../shared/inn/paper.js';
import { SLATE_ROOM, SLATE, drawFact } from './call.js';
import { READ, WISHES, drawWish, isGranted, lastsOf, soundsOf } from './wishes/index.js';
import { spoken } from '../../render/occasion.js';

/** A line of the sign-up book, as wide as the slate. */
export function linesOf(text, room = SLATE_ROOM) {
    const lines = [''];
    for (const word of text.split(' ')) {
        const longer = `${lines.at(-1)} ${word}`.trim();
        if (textWidth(longer, '6px monospace') <= room) lines[lines.length - 1] = longer;
        else lines.push(word);
    }
    return lines;
}

const NOTHING = {};

/** The wish of whoever has won (wishes/), while it is being granted and afterwards. VictoryPodium.js asks it what is different. */
export default class Wish {
    /** `look` of the winner; without one there is nothing to be granted. */
    constructor(look = null) {
        this.look = look;
        this.scene = WISHES[look?.id] ?? null;
        this.lasts = lastsOf(look);
        this.sounds = this.scene ? soundsOf(look) : [];
        this.goal = this.scene ? linesOf(spoken(STORIES[look.id].goal)) : [];
        this.time = -Infinity;       // s since it has begun
    }

    /** s into the scene, below 0 while everybody is still reading the slate. */
    get t() { return this.time - READ; }
    /** From the slate to the stamp. */
    get isOn() { return this.time >= 0 && this.time < this.lasts; }
    get isActing() { return this.isOn && this.t >= 0; }
    get isOver() { return this.scene !== null && this.time >= this.lasts; }

    get isQuiet() { return this.isActing && Boolean(this.scene.quiet?.(this.t)); }
    get rush() { return this.isActing ? this.scene.rush?.(this.t) ?? 1 : 1; }
    get row() { return (this.isActing && this.scene.row?.(this.t)) || NOTHING; }
    /** What is different about second and third. */
    others(rank) { return (this.isActing && this.scene.others?.(this.t, rank)) || NOTHING; }
    /** What is different about the winner for good. */
    get act() { return (this.isOver && this.scene.stays?.act) || NOTHING; }

    drawFar(ctx) { if (this.isActing) this.scene.far?.(ctx, this.t); }
    /** The winner; see drawWish(). */
    draw(ctx, place) { return drawWish(ctx, { ...place, look: this.look, t: this.t }); }

    drawOver(ctx, around) {
        if (this.isActing) this.scene.over?.(ctx, this.t, around);
        if (!this.isOn) return;
        drawFact(ctx, { name: 'SIGNED UP FOR', lines: [...this.goal, ''] }, this.time - 0.1); // with room for a stamp
        if (isGranted(this.look, this.t)) drawPrint(ctx, 'GRANTED', SLATE.x + SLATE.w - 40, SLATE.y + 11 + this.goal.length * 8, { colour: '#FF4924' });
    }

    /** What stays: below the winner, and on top. */
    drawUnder(ctx, place) { if (this.isOver) this.scene.stays?.under?.(ctx, { ...place, look: this.look }); }
    drawRest(ctx, place) { if (this.isOver) this.scene.stays?.draw?.(ctx, { ...place, look: this.look }); }
}
