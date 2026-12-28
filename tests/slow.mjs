/**
 * For tests that take longer than a second, because hundreds of evenings are played in them or every picture is painted:
 *
 *   test('...', SLOW, () => { ... })
 *
 * `npm test` leaves them out and is over in less than half a minute; `npm run test:all` plays them as well, and so does CI.
 */
export const SLOW = { skip: process.env.QUICK ? 'only in npm run test:all' : false };
