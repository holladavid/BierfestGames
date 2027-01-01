import { riseOf } from '../../../shared/athlete/builds.js';
import { CX, FEET } from '../../../shared/athlete/frontPixels.js';
import { drawScene } from '../../../shared/athlete/rituals/index.js';
import { playStamp } from '../../../shared/inn/sounds.js';
import { MAID, MASTER, drawArms, drawHands } from '../covers.js';
import { HANDS, handsAt, medalHeight } from '../honours.js';
import { MEN } from './men.js';
import { WOMEN } from './women.js';

/**
 * Everybody has signed up for something: it is in the book, and everybody has read it at the beginning of the evening
 * (shared/athlete/stories.js). Whoever wins gets it, on the podium, between the three cheers and the flag.
 *
 * A wish is a scene like the rituals before a turn (shared/athlete/rituals/index.js: seconds, pose, behind, front, cues, in the
 * coordinates of front.js, twelve drawn phases a second). What it has on top of that, as far as it needs it:
 *
 *   gift       { at, end, draw(ctx, x, y, t), by, back, to, high }: hands bring it from behind, as they have brought the medal.
 *              `at` from which second on, `end` px above the chest where they let go; `by` 'master' for once; `back`: down behind
 *              the winner, not in front; `to(body, t)` somewhere else than to the chest, from `high` px above it
 *   pats       [from, to]: the same hands on two shoulders, with nothing in them
 *   far(ctx, t)              behind the podium, on the meadow; like the following in screen coordinates
 *   over(ctx, t, around)     in front of the podium; `around`: { bodies: of all three, seat: the commander of the fire brigade }
 *   others(t, rank)          what is different about second and third, as drawFrontFigure() wants it
 *   row(t)     the first row: { chews, holds, claps, still, hops: px, ducks: px, who: { name: px lower } }
 *   quiet(t)   the band does not even breathe
 *   rush(t)    how much faster than usual the Ferris wheel turns
 *   stays      what is left of it until everybody goes home: { act: for the figure, under(ctx, place), draw(ctx, place) }
 *
 * There is one star and one punchline in each of them, and animals, bands and skiers come out of it unharmed.
 */
export const WISHES = { ...MEN, ...WOMEN };

/** s until something happens, for the slate has to be read first; and s in which it is stamped at the end. */
export const READ = 1;
export const GRANTED = 0.75;
export const lastsOf = (look) => (WISHES[look?.id] ? READ + WISHES[look.id].seconds + 0.35 : 0);

/** Everything that is to be heard: [{ at: s after the beginning, play(synth) }]. */
export function soundsOf({ id }) {
    const { cues, seconds } = WISHES[id];
    return [...cues.map(([after, play]) => ({ at: READ + after, play })), { at: READ + seconds - GRANTED, play: (synth) => playStamp(synth) }];
}
/** Has Mrs. Huber put her stamp below it, `t` seconds into the scene? */
export const isGranted = ({ id }, t) => t >= WISHES[id].seconds - GRANTED;

const HIGH = 46;       // px above the chest from which they bring things
const BEAM = 34;       // y above which nothing can be seen
const BY_MEDAL = 34;   // honours.js
const TWELFTH = 1 / 12;

/**
 * The winner, and everything on the winner's block.
 * @param {object} scene look; (x, y) the ground; t: s into the scene; body: where they were in the last picture;
 *        chest: paints what hangs there, given that place
 */
export function drawWish(ctx, { look, x, y, t, body, chest }) {
    const wish = WISHES[look.id];
    const { gift, pats } = wish;
    const by = gift?.by === 'master' ? MASTER : MAID;
    const since = gift ? t - gift.at : pats && t >= pats[0] - HANDS.down && t < pats[1] ? HANDS.down + (t - pats[0]) % 0.3 : -1;
    const reach = gift ? handsAt(since) : pats && t > pats[0] - 0.2 && t < pats[1] ? 1 : null;
    const place = body && (gift?.to?.(body, Math.floor(t / TWELFTH) * TWELFTH) ?? { x: body.belt.x, y: body.belt.y - 6 });
    const high = gift?.high ?? HIGH;
    const fall = gift ? medalHeight(since) : 0;
    const up = gift ? gift.end + ((fall ?? BY_MEDAL) / BY_MEDAL) * (high - gift.end) : 0;
    const holds = gift && place && fall !== null && since < HANDS.down + 0.05;
    const at = place && [place.x, Math.max(BEAM, Math.round(place.y - up))];

    if (reach !== null && place) drawArms(ctx, place.x, place.y, Math.round(up), reach, by);
    if (holds && gift.back) gift.draw(ctx, ...at, t);
    if (gift?.back && reach !== null && place) drawHands(ctx, place.x, place.y, Math.round(up), reach, 0, by);
    const [dx, dy] = [Math.round(x) - CX, Math.round(y) - FEET - riseOf(look)]; // from the coordinates of `front` to those of the picture
    const front = (inPlace, drawn, body) => {
        const bob = wish.pose(drawn).bob ?? Math.floor(drawn * 2) % 2; // the chest breathes, and what hangs on it goes along
        const there = Object.fromEntries(Object.entries(body).map(([part, { x: px, y: py }]) => [part, { x: px + dx, y: py + dy }]));
        inPlace.save();
        inPlace.translate(-dx, -dy);
        chest?.({ ...there, belt: { x: there.belt.x, y: there.belt.y + bob } }); // below whatever they hold in their hands
        inPlace.restore();
        wish.front?.(inPlace, drawn, body);
    };
    const now = drawScene(ctx, { ...wish, front }, look, x, y, t);
    if (holds && !gift.back) gift.draw(ctx, ...at, t);
    if (reach !== null && place && !gift?.back) drawHands(ctx, place.x, place.y, Math.round(up), reach, pats ? Math.floor(t * 7) % 2 : 0, by);
    return now;
}
