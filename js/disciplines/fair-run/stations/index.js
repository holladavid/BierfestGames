import Alley from './Alley.js';
import Grill from './Grill.js';
import Loo from './Loo.js';
import Ride from './Ride.js';
import Striker from './Striker.js';
import Wheat from './Wheat.js';

/** The stations that are open: the rules of each, and how fast the pulse comes down there (a second). */
export const OPEN = {
    wheat: { Rules: Wheat, calms: 0.15 },
    cans: { Rules: Alley, calms: 0.17 },
    sausages: { Rules: Grill, calms: 0.18 },
    lukas: { Rules: Striker, calms: 0.04 },
    carousel: { Rules: Ride, calms: 0.06 },
    loo: { Rules: Loo, calms: 0.12 }   // not on the way: one turns off at a sign, or one has to
};
