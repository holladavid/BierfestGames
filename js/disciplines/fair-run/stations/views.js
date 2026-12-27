import { drawAlley } from './alleyView.js';
import { drawGrill } from './grillView.js';
import { drawWheat } from './wheatView.js';

const CLOSE = { wheat: drawWheat, cans: drawAlley, sausages: drawGrill };

/** What is shown from close up just now, or null. `runner` is a Runner. */
export const closeUp = ({ station }) => (station && CLOSE[station.id] && station.rules.phase !== 'QUEUE' ? CLOSE[station.id] : null);
