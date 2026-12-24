import { rgb } from '../render/palette.js';

/** Little square bits: spray, splashes, confetti. */
export default class Particles {
    constructor(limit = 85) {
        this.limit = limit;
        this.list = [];
    }

    /** `make` is only called while there is room. */
    add(make) {
        if (this.list.length >= this.limit) return false;
        this.list.push(make());
        return true;
    }

    /** Celebrations ignore the limit. */
    push(particle) {
        this.list.push(particle);
    }

    update(dt) {
        this.list.forEach((p) => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt;
        });
        this.list = this.list.filter((p) => p.life > 0 && p.y < 200);
    }

    draw(ctx) {
        this.list.forEach((p) => {
            ctx.fillStyle = rgb(p.color);
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        });
    }

    /** Burst of confetti over the middle of the screen. */
    confetti(count = 20) {
        const colors = [[7, 7, 7], [7, 6, 1], [2, 5, 7], [0, 7, 2]];
        for (let i = 0; i < count; i++) {
            this.push({
                x: 100 + Math.random() * 120,
                y: 30 + Math.random() * 20,
                vx: (Math.random() - 0.5) * 45,
                vy: -20 - Math.random() * 25,
                gravity: 65,
                size: 2,
                life: 1.2 + Math.random() * 0.6,
                color: colors[i % colors.length]
            });
        }
    }
}
