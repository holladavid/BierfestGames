/**
 * Bavarian Athlete Spritesheet Animator (Aseprite JSON Driven)
 * Draws relative to bottom-center foot pivot with strict integer coordinates.
 */
export default class AthleteAnimator {
    constructor(canvasContext, spritesheetImage, asepriteJson = null) {
        this.ctx = canvasContext;
        this.image = spritesheetImage;

        this.spriteWidth = 48;
        this.spriteHeight = 48;
        this.customPivot = null; // Optional { x, y } override

        // Default frames matching bavarian_athlete_spritesheet.json (144x96, 48x48 cells)
        const strikeFrames = [{ x: 48, y: 48, w: 48, h: 48, duration: 100 }];
        this.animations = {
            run: {
                frameCount: 3,
                speed: 120,
                frames: [
                    { x: 0, y: 0, w: 48, h: 48, duration: 120 },
                    { x: 48, y: 0, w: 48, h: 48, duration: 120 },
                    { x: 96, y: 0, w: 48, h: 48, duration: 120 }
                ]
            },
            climb: {
                frameCount: 1,
                speed: 150,
                frames: [{ x: 0, y: 48, w: 48, h: 48, duration: 150 }]
            },
            strike: { frameCount: 1, speed: 100, frames: strikeFrames },
            swing: { frameCount: 1, speed: 100, frames: strikeFrames },
            triumph: {
                frameCount: 1,
                speed: 300,
                frames: [{ x: 96, y: 48, w: 48, h: 48, duration: 300 }]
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
                        duration: f.duration || 120
                    });
                }
            }

            if (tagFrames.length > 0) {
                const animData = {
                    frameCount: tagFrames.length,
                    frames: tagFrames,
                    speed: tagFrames[0].duration
                };

                this.animations[tag.name] = animData;
                if (tag.name === 'strike') this.animations['swing'] = animData;
                if (tag.name === 'swing') this.animations['strike'] = animData;
            }
        });
        console.log("Parsed Aseprite JSON Tags:", Object.keys(this.animations));
    }

    setAnimation(animName) {
        if (this.animations[animName] && this.currentAnim !== animName) {
            this.currentAnim = animName;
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