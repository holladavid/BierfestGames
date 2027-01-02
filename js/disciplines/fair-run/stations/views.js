import { drawAlley } from './alleyView.js';
import { drawCandy } from './candyView.js';
import { drawGrill } from './grillView.js';
import { drawLoo } from './looView.js';
import { drawRide } from './rideView.js';
import { drawWheat } from './wheatView.js';

const CLOSE = { wheat: drawWheat, candy: drawCandy, cans: drawAlley, sausages: drawGrill, loo: drawLoo, carousel: drawRide };

/** What is shown from close up just now, or null. `runner` is a Runner. */
export const closeUp = ({ station }) => (station && CLOSE[station.id] && station.rules.phase !== 'QUEUE' ? CLOSE[station.id] : null);
