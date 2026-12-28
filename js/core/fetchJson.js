const PAUSES = [400, 1200]; // ms before the second and the third try

/**
 * A data file. A phone in a beer tent loses the network for a moment now and then: that is no reason to go home.
 * @returns {Promise<object>} what is in it; rejects when all tries have failed
 */
export async function fetchJson(url, { pauses = PAUSES, fetcher = fetch, wait = (ms) => new Promise((done) => { setTimeout(done, ms); }) } = {}) {
    for (let tries = 0; ; tries++) {
        try {
            const res = await fetcher(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return await res.json();
        } catch (error) {
            if (tries >= pauses.length) throw error;
            await wait(pauses[tries]);
        }
    }
}
