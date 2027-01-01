const LONGEST = 0.1; // s

/**
 * One update and one picture for every frame of the screen, however many of them it has in a second: everything that
 * moves is told how much time has passed (`dt`), and the tests of the events make sure that 30, 60 and 144 Hz play alike.
 * No frame counts for more than LONGEST: after a hitch the game goes on where it was, instead of jumping ahead.
 */
export default class GameLoop {
    constructor(updateCallback, renderCallback, errorCallback = null) {
        this.update = updateCallback;
        this.render = renderCallback;
        this.onError = errorCallback;
        this.onFrame = null; // (ms since the last picture, ms of work on this one) => void: for the testing office

        this.lastTime = 0;
        this.isRunning = false;
        this.requestId = null;
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.lastTime = performance.now();
        this.loop(this.lastTime);
    }

    stop() {
        this.isRunning = false;
        if (this.requestId) {
            cancelAnimationFrame(this.requestId);
        }
    }

    loop(currentTime) {
        if (!this.isRunning) return;

        // Schedule first: an exception below must not end the loop for good.
        this.requestId = requestAnimationFrame((time) => this.loop(time));

        // Calculate delta time in seconds
        const interval = currentTime - this.lastTime;
        const deltaTime = Math.min(interval / 1000, LONGEST);
        this.lastTime = currentTime;
        const began = this.onFrame ? performance.now() : 0;

        // Game State Update & Render Cycle
        try {
            this.update(deltaTime);
            this.render();
        } catch (error) {
            if (this.onError) this.onError(error);
            else console.error(error);
        }
        this.onFrame?.(interval, performance.now() - began);
    }
}
