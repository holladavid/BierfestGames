/** Sparks: rings round a medal, and rockets in broad daylight, because they were left over. */
export default class Fireworks {
    constructor() { this.reset(); }

    reset() {
        this.particles = [];
        this.waits = 0;       // s since the last rocket
    }

    /** Ten in a circle, in two colours. */
    ring(x, y, colours) {
        for (let i = 0; i < 10; i++) {
            const angle = (i / 10) * Math.PI * 2;
            this.particles.push({ x, y, vx: Math.cos(angle) * 34, vy: Math.sin(angle) * 34 - 8, gravity: 40, size: 2, life: 0.5, css: colours[i % 2] });
        }
    }

    /** `accent`: the colour of whoever pays for it. */
    rocket(x, y, accent = '#FFDB00') {
        const palette = [accent, '#FFFFFF', '#FFDB00', '#6DB6FF'];
        const count = 18;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
            const speed = 26 + Math.random() * 28;
            this.particles.push({
                x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                gravity: 42, size: i % 3 === 0 ? 2 : 1, life: 0.75 + Math.random() * 0.35, css: palette[i % palette.length]
            });
        }
    }

    /** Is it time for the next one? `interval` in s. */
    isDue(dt, interval) {
        this.waits += dt;
        if (this.waits < interval) return false;
        this.waits = 0;
        return true;
    }

    update(dt) {
        this.particles.forEach((p) => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt;
        });
        this.particles = this.particles.filter((p) => p.life > 0 && p.y < 180);
    }

    draw(ctx) {
        this.particles.forEach((p) => {
            ctx.fillStyle = p.css;
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });
    }
}
