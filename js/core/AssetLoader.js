/**
 * Asynchronous Asset Loader & Sprite Blitter Engine
 * Handles image & JSON preloading, progress tracking, sprite sheet slicing,
 * and procedural 8-bit fallbacks.
 */
export default class AssetLoader {
    constructor() {
        this.images = {};
        this.jsonData = {};
        this.totalAssets = 0;
        this.loadedAssets = 0;
    }

    loadImage(key, src) {
        return new Promise((resolve) => {
            this.totalAssets++;
            const img = new Image();
            img.src = src;

            img.onload = () => {
                this.loadedAssets++;
                this.images[key] = img;
                console.log(`[AssetLoader] Loaded: ${key} (${src})`);
                resolve(img);
            };

            img.onerror = () => {
                console.warn(`[AssetLoader] ${src} not found. Generating 8-Bit Fallback Texture for '${key}'...`);
                const fallbackImg = this.createFallbackTexture(key);
                fallbackImg.isFallback = true; // lets a screen draw its own version instead
                this.loadedAssets++;
                this.images[key] = fallbackImg;
                resolve(fallbackImg);
            };
        });
    }

    async loadJson(key, src) {
        this.totalAssets++;
        try {
            const res = await fetch(src);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            this.jsonData[key] = data;
            console.log(`[AssetLoader] Loaded JSON: ${key} (${src})`);
            return data;
        } catch (err) {
            console.warn(`[AssetLoader] JSON '${src}' could not be loaded:`, err);
            this.jsonData[key] = null;
            return null;
        } finally {
            this.loadedAssets++;
        }
    }

    async loadManifest(manifest) {
        const promises = Object.entries(manifest).map(([key, src]) => this.loadImage(key, src));
        await Promise.all(promises);
    }

    async loadJsonManifest(manifest) {
        const promises = Object.entries(manifest).map(([key, src]) => this.loadJson(key, src));
        await Promise.all(promises);
    }

    getProgress() {
        return this.totalAssets > 0 ? this.loadedAssets / this.totalAssets : 1.0;
    }

    get(key) {
        return this.images[key];
    }

    getJson(key) {
        return this.jsonData[key] ?? null;
    }

    drawSprite(ctx, key, frameX, frameY, frameWidth, frameHeight, destX, destY) {
        const img = this.get(key);
        if (!img) return;

        ctx.drawImage(
            img,
            frameX * frameWidth,
            frameY * frameHeight,
            frameWidth,
            frameHeight,
            Math.floor(destX),
            Math.floor(destY),
            frameWidth,
            frameHeight
        );
    }

    createFallbackTexture(key) {
        const c = document.createElement('canvas');
        c.width = 320;
        c.height = 200;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        if (key === 'stadium_bg') {
            ctx.fillStyle = '#0a0a18';
            ctx.fillRect(0, 0, 320, 200);

            for (let i = 0; i < 320; i += 8) {
                ctx.fillStyle = (i / 8) % 2 === 0 ? '#1a1a38' : '#2a2a48';
                ctx.fillRect(i, 110, 8, 40);
                ctx.fillStyle = '#ffcc99';
                ctx.fillRect(i + 2, 105, 4, 4);
            }

            ctx.fillStyle = '#883311';
            ctx.fillRect(0, 150, 320, 50);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 150, 320, 2);
        } else {
            ctx.fillStyle = '#222222';
            ctx.fillRect(0, 0, 320, 200);
            ctx.fillStyle = '#00ff00';
            ctx.font = '8px monospace';
            ctx.fillText(`TEXTURE: ${key}`, 10, 20);
        }

        const img = new Image();
        img.src = c.toDataURL();
        return img;
    }
}
