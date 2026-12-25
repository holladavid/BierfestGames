/**
 * Bavarian Athlete Spritesheet Animator (Aseprite JSON Driven)
 * Draws relative to bottom-center foot pivot with strict integer coordinates.
 */
const TAG_FALLBACKS = {
    idle: ['run'],
    windup: ['strike', 'run'],
    miss: ['strike', 'run'],
    swing: ['strike', 'run'],
    strike: ['swing', 'run']
};

export default class AthleteAnimator {
    constructor(canvasContext, spritesheetImage, asepriteJson = null) {
        this.ctx = canvasContext;
        this.image = spritesheetImage;

        this.spriteWidth = 48;
        this.spriteHeight = 48;
        this.customPivot = null;

        // Default frames matching the 12-frame 192x144 (4x3 grid) sheet
        const strikeFrames = [{ x: 0, y: 96, w: 48, h: 48, duration: 120 }];
        this.animations = {
            run: {
                frameCount: 4,
                speed: 100,
                frames: [
                    { x: 0,   y: 0, w: 48, h: 48, duration: 100 },
                    { x: 48,  y: 0, w: 48, h: 48, duration: 100 },
                    { x: 96,  y: 0, w: 48, h: 48, duration: 100 },
                    { x: 144, y: 0, w: 48, h: 48, duration: 100 }
                ]
            },
            climb: {
                frameCount: 2,
                speed: 140,
                frames: [
                    { x: 0,  y: 48, w: 48, h: 48, duration: 140 },
                    { x: 48, y: 48, w: 48, h: 48, duration: 140 }
                ]
            },
            idle: {
                frameCount: 1,
                speed: 250,
                frames: [{ x: 96, y: 48, w: 48, h: 48, duration: 250 }]
            },
            windup: {
                frameCount: 1,
                speed: 160,
                frames: [{ x: 144, y: 48, w: 48, h: 48, duration: 160 }]
            },
            strike: { frameCount: 1, speed: 120, frames: strikeFrames },
            swing:  { frameCount: 1, speed: 120, frames: strikeFrames },
            miss: {
                frameCount: 1,
                speed: 200,
                frames: [{ x: 48, y: 96, w: 48, h: 48, duration: 200 }]
            },
            triumph: {
                frameCount: 2,
                speed: 220,
                frames: [
                    { x: 96,  y: 96, w: 48, h: 48, duration: 220 },
                    { x: 144, y: 96, w: 48, h: 48, duration: 220 }
                ]
            }
        };

        this.currentAnim = 'run';
        this.currentFrame = 0;
        this.timer = 0;

        if (asepriteJson) {
            this.parseAsepriteJson(asepriteJson);
        }
    }

    setPivot(pivotX, pivotY) {
        this.customPivot = { x: pivotX, y: pivotY };
    }

    parseAsepriteJson(json) {
        if (!json || !json.meta || !json.meta.frameTags) return;

        const frameList = Array.isArray(json.frames)
            ? json.frames
            : Object.values(json.frames || {});

        // Reset defaults to actual tags present in the loaded JSON
        const parsed = {};
        json.meta.frameTags.forEach(tag => {
            const tagFrames = [];
            for (let i = tag.from; i <= tag.to; i++) {
                if (frameList[i]) {
                    const f = frameList[i];
                    tagFrames.push({
                        x: f.frame.x,
                        y: f.frame.y,
                        w: f.frame.w,
                        h: f.frame.h,
                        duration: f.duration || 120,
                        body: f.body
                    });
                }
            }

            if (tagFrames.length > 0) {
                const animData = {
                    frameCount: tagFrames.length,
                    frames: tagFrames,
                    speed: tagFrames[0].duration
                };
                parsed[tag.name] = animData;
                if (tag.name === 'strike') parsed['swing'] = animData;
                if (tag.name === 'swing') parsed['strike'] = animData;
            }
        });

        if (Object.keys(parsed).length > 0) {
            this.animations = parsed;
            if (!this.animations[this.currentAnim]) {
                this.currentAnim = Object.keys(parsed)[0];
                this.currentFrame = 0;
            }
            console.log("Parsed Aseprite JSON Tags:", Object.keys(this.animations));
        }
    }

    resolveAnimationName(animName) {
        if (this.animations[animName]) return animName;
        const candidates = TAG_FALLBACKS[animName] || [];
        for (const name of candidates) {
            if (this.animations[name]) return name;
        }
        return this.currentAnim;
    }

    setAnimation(animName) {
        const target = this.resolveAnimationName(animName);
        if (this.animations[target] && this.currentAnim !== target) {
            this.currentAnim = target;
            this.currentFrame = 0;
            this.timer = 0;
        }
    }

    update(dt) {
        const anim = this.animations[this.currentAnim];
        if (!anim || anim.frameCount <= 1) return;

        this.timer += dt * 1000;

        let safety = 0;
        while (safety++ < 8) {
            const currentFrameData = anim.frames && anim.frames[this.currentFrame];
            const frameDuration = Math.max(16, currentFrameData ? currentFrameData.duration : anim.speed);
            if (this.timer < frameDuration) break;

            this.timer -= frameDuration;
            this.currentFrame = (this.currentFrame + 1) % anim.frameCount;
        }
    }

    /** Where the upper body is in this frame, for whatever hangs on it: { x, y } in pixels. */
    get bodyOffset() {
        return this.animations[this.currentAnim]?.frames?.[this.currentFrame]?.body || { x: 0, y: 0 };
    }

    draw(x, y, flipX = false) {
        if (!this.image) return;

        const anim = this.animations[this.currentAnim];
        if (!anim) return;

        let sourceX = 0;
        let sourceY = 0;
        let w = this.spriteWidth;
        let h = this.spriteHeight;

        if (anim.frames && anim.frames[this.currentFrame]) {
            const f = anim.frames[this.currentFrame];
            sourceX = f.x;
            sourceY = f.y;
            w = f.w;
            h = f.h;
        } else {
            sourceX = this.currentFrame * this.spriteWidth;
            sourceY = (anim.row || 0) * this.spriteHeight;
        }

        const pivotX = this.customPivot ? this.customPivot.x : Math.floor(w / 2);
        const pivotY = this.customPivot ? this.customPivot.y : h - 1;
        const anchorX = Math.floor(x);
        const anchorY = Math.floor(y);

        this.ctx.save();
        if (flipX) {
            this.ctx.translate(anchorX, anchorY - pivotY);
            this.ctx.scale(-1, 1);
            this.ctx.drawImage(this.image, sourceX, sourceY, w, h, -pivotX, 0, w, h);
        } else {
            this.ctx.drawImage(this.image, sourceX, sourceY, w, h, anchorX - pivotX, anchorY - pivotY, w, h);
        }
        this.ctx.restore();
    }
}
