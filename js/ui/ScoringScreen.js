import { drawMiniFlag } from '../shared/Flags.js';
import { getLook } from '../shared/athlete/looks.js';
import { PERKS } from '../shared/athlete/perks.js';
import { drawPortrait } from '../shared/athlete/portrait.js';
import { formatValue } from '../shared/metrics.js';
import { drawText } from '../render/PixelFont.js';
import { clink, heart, note, stink } from '../shared/trickArt.js';
import { playClink, playFart, playSmooch, playYodel } from '../shared/trickSounds.js';

// What the judges' desk shows and plays when a trick reaches one of them (perks.js, `judge`)
const TRICK_SOUNDS = { regular: playClink, charmer: playSmooch, fart: playFart, yodel: playYodel };

/**
 * Animated 3-Judge Scoring Screen (Clara, Dieter, Svetlana)
 * Renders real 48x64 I8 pixel-art portraits from judges_sheet.png with
 * weighted scoring, mood animations and unobstructed desk scorecards.
 */
export default class ScoringScreen {
    constructor(renderer, synth, assetLoader = null, input = null) {
        this.renderer = renderer;
        this.synth = synth;
        this.assetLoader = assetLoader;
        this.input = input;

        this.result = null;
        this.discipline = null;
        this.isLastPlayer = false;
        this.judges = [];
        this.finalScore = 0;

        this.timer = 0;
        this.revealedCount = 0;
        this.finalRevealed = false;
        this.actionLock = 0;
        this.finished = false;
    }

    static round1(v) {
        return Math.round(Math.max(0, Math.min(10, v)) * 10) / 10;
    }

    static evaluate(result) {
        const base = Number(result?.calculated_score ?? 5.0);
        const mistakes = Number(result?.mistakes ?? 0);
        const bac = Number(result?.player_bac ?? 0);

        const cards = {
            clara: ScoringScreen.round1(base + (mistakes === 0 ? 0.5 : -mistakes * 0.9)),
            dieter: ScoringScreen.round1(base + 0.6 - mistakes * 0.25 + (bac >= 0.8 ? 0.4 : 0.0)),
            svetlana: ScoringScreen.round1(
                base >= 9.9 && mistakes === 0
                    ? 10.0
                    : base >= 9.7 && mistakes === 0
                        ? 9.6
                        : base - 0.9 - mistakes * 0.65
            )
        };

        // The player's trick may sway a judge
        const perk = PERKS[result?.perk];
        const swayed = perk?.judges ? perk.judges(cards, result) : cards;
        const [claraScore, dieterScore, svetlanaScore] = [swayed.clara, swayed.dieter, swayed.svetlana]
            .map(ScoringScreen.round1);
        const bonus = (score, card) => Math.round((score - card) * 10) / 10;
        const acts = perk && (!perk.onPlay || result.tricks?.[result.perk]);
        const said = acts ? perk.says : null;

        const finalScore = ScoringScreen.round1(
            claraScore * 0.35 + dieterScore * 0.35 + svetlanaScore * 0.30
        );

        const moodFor = (s) => (s >= 8.0 ? 'cheer' : s >= 5.0 ? 'idle' : 'disappointed');
        const trickAt = (judge) => (acts && perk.judge === judge ? result.perk : null);

        return {
            finalScore,
            judges: [
                {
                    id: 'clara', name: 'CLARA', weight: '35%', x: 68, col: 0,
                    score: claraScore, mood: moodFor(claraScore), bonus: bonus(claraScore, cards.clara),
                    trick: trickAt('clara'),
                    comment: said?.clara ?? (claraScore >= 8.5 ? 'CLARA: PURE RHYTHM!'
                        : claraScore >= 5.0 ? 'CLARA: FAIR TECHNIQUE.'
                            : 'CLARA: SO SLOPPY!')
                },
                {
                    id: 'dieter', name: 'DIETER', weight: '35%', x: 160, col: 1,
                    score: dieterScore, mood: moodFor(dieterScore), bonus: bonus(dieterScore, cards.dieter),
                    trick: trickAt('dieter'),
                    comment: said?.dieter ?? (dieterScore >= 8.5 ? 'DIETER: PROST MEISTER!'
                        : dieterScore >= 5.0 ? 'DIETER: PASST SCHO!'
                            : 'DIETER: MEHR SCHWUNG!')
                },
                {
                    id: 'svetlana', name: 'SVETLANA', weight: '30%', x: 252, col: 2,
                    score: svetlanaScore, mood: moodFor(svetlanaScore),
                    bonus: bonus(svetlanaScore, cards.svetlana), trick: trickAt('svetlana'),
                    comment: said?.svetlana ?? (svetlanaScore >= 8.5 ? 'SVETLANA: ACCEPTABLE.'
                        : svetlanaScore >= 5.0 ? 'SVETLANA: MEDIOCRE.'
                            : 'SVETLANA: DISGRACE.')
                }
            ]
        };
    }

    show(result, isLastPlayer, discipline) {
        this.result = result;
        this.discipline = discipline;
        this.isLastPlayer = isLastPlayer;
        const evaluation = ScoringScreen.evaluate(result);
        this.judges = evaluation.judges;
        this.finalScore = evaluation.finalScore;

        this.timer = 0;
        this.revealedCount = 0;
        this.finalRevealed = false;
        this.actionLock = 0.35;
        this.finished = false;
    }

    /** A card turns over; a trick that reaches this judge starts here. */
    reveal(judge) {
        judge.since = this.timer;
        TRICK_SOUNDS[judge.trick]?.(this.synth, 0.25);
    }

    isFinished() { return this.finished; }
    getFinalScore() { return this.finalScore; }
    getJudgeBreakdown() { return this.judges.map(j => ({ name: j.name, score: j.score })); }

    update(dt, input) {
        this.timer += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);

        const revealTimes = [0.85, 1.65, 2.45];
        while (this.revealedCount < 3 && this.timer >= revealTimes[this.revealedCount]) {
            const j = this.judges[this.revealedCount];
            this.revealedCount++;
            this.playJudgeSFX(j.score);
            this.reveal(j);
        }

        if (!this.finalRevealed && this.timer >= 3.15) {
            this.finalRevealed = true;
            this.playFinalSFX(this.finalScore);
        }

        if (this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'))) {
            if (!this.finalRevealed) {
                this.judges.slice(this.revealedCount).forEach((judge) => this.reveal(judge));
                this.revealedCount = 3;
                this.finalRevealed = true;
                this.actionLock = 0.28;
                this.playFinalSFX(this.finalScore);
            } else {
                this.synth.playConfirmSFX();
                this.finished = true;
            }
        }
    }

    playJudgeSFX(score) {
        this.synth?.playCardFlipSFX?.();
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        if (score >= 8.0) {
            this.synth.playTone(587.33, now, 0.08, 0.18, 0, 'lead');
            this.synth.playTone(880.00, now + 0.07, 0.14, 0.20, 0, 'lead');
        } else if (score >= 5.0) {
            this.synth.playTone(440.00, now, 0.10, 0.16, 0, 'lead');
        } else {
            this.synth.playTone(220.00, now, 0.12, 0.20, 0, 'bass');
            this.synth.playTone(175.00, now + 0.10, 0.18, 0.20, 0, 'bass');
        }
    }

    playFinalSFX(score) {
        if (!this.synth) return;
        this.synth.resume();
        if (!this.synth.ctx) return;
        const now = this.synth.ctx.currentTime;
        if (score >= 8.0) {
            this.synth.playTone(523.25, now, 0.12, 0.20, 0, 'brass');
            this.synth.playTone(659.25, now + 0.10, 0.12, 0.20, 0, 'brass');
            this.synth.playTone(783.99, now + 0.20, 0.30, 0.24, 0, 'brass');
            this.synth?.playCrowdCheerSFX?.(1.0);
        } else if (score >= 5.0) {
            this.synth.playTone(440.00, now, 0.14, 0.18, 0, 'brass');
            this.synth.playTone(554.37, now + 0.12, 0.22, 0.18, 0, 'brass');
        } else {
            this.synth.playSadTromboneSFX();
        }
    }

    rgb(triplet) {
        return this.renderer.atari9BitToRgb(triplet);
    }

    render() {
        const ctx = this.renderer.ctx;

        // Warm wood-paneled judges hall backdrop
        ctx.fillStyle = this.rgb([1, 1, 2]);
        ctx.fillRect(0, 0, 320, 200);
        for (let x = 0; x < 320; x += 24) {
            ctx.fillStyle = (x / 24) % 2 === 0 ? this.rgb([2, 1, 0]) : this.rgb([1, 1, 0]);
            ctx.fillRect(x, 24, 23, 176);
        }

        // Top header bar & player strip
        this.renderer.renderStatusHeader('JUDGES PANEL', this.discipline?.name ?? '');
        this.renderPlayerStrip(ctx);

        // Draw all 3 judges FULLY VISIBLE above the desk (y = 44..108)
        const sheet = this.assetLoader?.get('judges_sheet');
        const json = this.assetLoader?.getJson('judges_json');

        this.judges.forEach((judge, idx) => {
            const revealed = idx < this.revealedCount;
            const mood = revealed ? judge.mood : 'idle';
            this.drawJudgePortrait(ctx, judge, mood, sheet, json);
        });

        // Wooden judges tribune desk (y = 108..141) — scorecards sit cleanly ON THE DESK!
        ctx.fillStyle = '#000000';
        ctx.fillRect(16, 107, 288, 34);
        ctx.fillStyle = this.rgb([5, 3, 1]);
        ctx.fillRect(17, 108, 286, 3);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(17, 111, 286, 29);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(114, 111, 1, 29);
        ctx.fillRect(206, 111, 1, 29);

        // Scorecards + high-contrast dark walnut nameplates on desk front
        this.judges.forEach((judge, idx) => {
            const cx = judge.x;
            const revealed = idx < this.revealedCount;

            if (revealed) {
                this.drawDeskScoreCard(ctx, cx, 111, judge.score);
                if (judge.bonus) this.drawBonusTag(ctx, cx + 22, 111, judge.bonus);
            } else {
                // Face-down card placeholder
                ctx.fillStyle = '#221810';
                ctx.fillRect(cx - 20, 111, 40, 16);
                ctx.strokeStyle = this.rgb([6, 4, 1]);
                ctx.strokeRect(cx - 20, 111, 40, 16);
                ctx.fillStyle = this.rgb([7, 5, 0]);
                ctx.font = 'bold 8px monospace';
                ctx.textAlign = 'center';
                drawText(ctx, '?.?', cx, 122);
            }

            // Crisp readable dark nameplate with gold name & weight
            ctx.fillStyle = '#140A02';
            ctx.fillRect(cx - 38, 129, 76, 10);
            ctx.strokeStyle = this.rgb([7, 5, 0]);
            ctx.strokeRect(cx - 38, 129, 76, 10);
            ctx.fillStyle = this.rgb([7, 6, 1]);
            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            drawText(ctx, `${judge.name} (${judge.weight})`, cx, 136);
            ctx.textAlign = 'left';
        });

        this.judges.forEach((judge, idx) => {
            if (idx < this.revealedCount && judge.trick) this.drawTrick(ctx, judge, this.timer - judge.since);
        });

        // Lower summary / comment box
        this.renderScoreBox(ctx);

        // Footer prompt
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(0, 180, 320, 20);
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = Math.floor(this.timer * 3) % 2 === 0 ? '#00FF00' : this.rgb([0, 4, 1]);
        const mobile = Boolean(this.input?.isMobileMode());
        drawText(ctx,
            !this.finalRevealed
                ? (mobile ? 'TAP REVEAL TO SHOW SCORES' : 'SPACE: REVEAL ALL SCORES')
                : (this.isLastPlayer
                    ? (mobile ? 'TAP NEXT FOR STANDINGS' : 'SPACE: VIEW STANDINGS')
                    : (mobile ? 'TAP NEXT FOR CHALLENGER' : 'SPACE: NEXT CHALLENGER')),
            160,
            193
        );
        ctx.textAlign = 'left';
    }

    drawJudgePortrait(ctx, judge, mood, sheet, json) {
        const cx = judge.x;
        const t = this.timer;

        // Subtle arched wood frame / booth behind each judge
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 26, 46, 52, 62);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(cx - 25, 47, 50, 60);
        ctx.fillStyle = this.rgb([1, 2, 3]);
        ctx.fillRect(cx - 23, 49, 46, 58);

        const hop = mood === 'cheer' ? -Math.floor(Math.abs(Math.sin(t * 9)) * 2) : 0;
        const shakeX = mood === 'disappointed' && judge.id === 'dieter'
            ? Math.round(Math.sin(t * 8) * 1.5)
            : 0;

        if (sheet) {
            const key = `${judge.id}_${mood}.png`;
            const frameInfo = json?.frames?.[key]?.frame;
            const row = mood === 'idle' ? 0 : (mood === 'cheer' ? 1 : 2);
            const sx = frameInfo ? frameInfo.x : judge.col * 48;
            const sy = frameInfo ? frameInfo.y : row * 64;
            const sw = frameInfo ? frameInfo.w : 48;
            const sh = frameInfo ? frameInfo.h : 64;

            ctx.drawImage(
                sheet,
                sx, sy, sw, sh,
                Math.floor(cx - sw / 2 + shakeX),
                Math.floor(44 + hop),
                sw, sh
            );
        }

        // Animated pixel-art emotional particles around the portrait!
        if (mood === 'cheer') {
            if (judge.id === 'clara') {
                // Floating red heart
                const hy = 48 - Math.floor((t * 10) % 7);
                ctx.fillStyle = this.rgb([7, 0, 1]);
                ctx.fillRect(cx + 14, hy, 2, 2);
                ctx.fillRect(cx + 17, hy, 2, 2);
                ctx.fillRect(cx + 14, hy + 1, 5, 2);
                ctx.fillRect(cx + 15, hy + 3, 3, 1);
            } else if (judge.id === 'dieter') {
                // Foam droplets flying off his Stein!
                const fy = 52 - Math.floor((t * 14) % 8);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(cx + 16, fy, 2, 2);
                ctx.fillRect(cx + 20, fy + 2, 1, 1);
            } else {
                // Rare floating crimson kiss!
                const kx = cx - 14 - Math.floor((t * 10) % 8);
                ctx.fillStyle = this.rgb([7, 0, 1]);
                ctx.fillRect(kx, 60, 2, 2);
                ctx.fillRect(kx + 2, 61, 1, 1);
            }
        } else if (mood === 'disappointed') {
            if (judge.id === 'clara') {
                // Animated falling sweat drop
                const dropY = 58 + Math.floor((t * 14) % 12);
                ctx.fillStyle = this.rgb([3, 6, 7]);
                ctx.fillRect(cx + 12, dropY, 2, 3);
            } else if (judge.id === 'svetlana') {
                // Icy frost-sigh cloud drifting outward
                const sx = cx + 10 + Math.floor((t * 12) % 9);
                ctx.fillStyle = this.rgb([6, 7, 7]);
                ctx.fillRect(sx, 66, 3, 2);
                ctx.fillRect(sx + 2, 64, 2, 2);
            }
        }
    }

    /** The player's trick at this judge's booth; `age` in seconds since the card turned. */
    drawTrick(ctx, judge, age) {
        const cx = judge.x;
        if (judge.trick === 'regular') {
            clink(ctx, cx, 84, age % 1.4, 2); // Prost, again and again
        } else if (judge.trick === 'charmer') {
            for (let i = 0; i < 6; i++) {
                if (age * 0.6 < i / 6) continue; // one after the other
                const t = (age * 0.6 - i / 6) % 1;
                const side = i % 2 === 0 ? -1 : 1;
                const x = Math.round(cx - 6 + side * 24 + Math.sin(t * 9 + i) * 4);
                heart(ctx, x, Math.round(96 - t * 48), { size: i % 3 === 0 ? 1 : 2 });
            }
        } else if (judge.trick === 'fart') {
            stink(ctx, cx - 14, 100, age);
            stink(ctx, cx + 12, 94, age + 0.5);
        } else if (judge.trick === 'yodel') {
            for (let i = 0; i < 4; i++) { // notes flying at her from the side
                const t = (age * 1.3 + i / 4) % 1;
                note(ctx, Math.round(cx - 48 + t * 30), Math.round(56 + i * 11 + Math.sin(t * 10) * 3),
                    this.rgb(i % 2 === 0 ? [7, 6, 1] : [7, 3, 6]));
            }
            if (Math.floor(age * 6) % 2 === 0) { // ...and it hurts
                ctx.fillStyle = '#FFFFFF';
                [cx + 14, cx + 19].forEach((x) => {
                    ctx.fillRect(x, 52, 2, 6);
                    ctx.fillRect(x, 60, 2, 2);
                });
            }
        }
    }

    drawDeskScoreCard(ctx, cx, y, score) {
        const bg = score >= 8.0
            ? this.rgb([0, 6, 1])
            : score >= 5.0
                ? this.rgb([7, 4, 0])
                : this.rgb([7, 0, 0]);

        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 21, y - 1, 42, 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - 20, y, 40, 16);
        ctx.fillStyle = bg;
        ctx.fillRect(cx - 19, y + 1, 38, 14);

        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        drawText(ctx, score.toFixed(1), cx + 1, y + 12);
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, score.toFixed(1), cx, y + 11);
    }

    /** What the player's trick did to this card. */
    drawBonusTag(ctx, x, y, bonus) {
        const text = `${bonus > 0 ? '+' : ''}${bonus.toFixed(1)}`;
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, y + 3, 21, 11);
        ctx.fillStyle = bonus > 0 ? this.rgb([3, 7, 2]) : this.rgb([7, 3, 2]);
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, text, x + 10, y + 11);
        ctx.textAlign = 'left';
    }

    renderPlayerStrip(ctx) {
        if (!this.result) return;
        const r = this.result;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
        ctx.fillRect(16, 26, 288, 16);
        ctx.strokeStyle = r.sponsor?.ui_accent || this.rgb([7, 5, 0]);
        ctx.strokeRect(16, 26, 288, 16);

        drawPortrait(ctx, getLook(r.look), 21, 29);
        if (r.sponsor) drawMiniFlag(ctx, r.sponsor, 33, 31);

        ctx.fillStyle = r.sponsor?.ui_accent || '#FFDB00';
        ctx.font = 'bold 8px monospace';
        drawText(ctx, r.player_name, 49, 37);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '7px monospace';
        ctx.textAlign = 'right';
        const value = formatValue(this.discipline.metric, r.raw_value);
        drawText(ctx,
            `${value}  BASE:${r.calculated_score.toFixed(1)}  ${this.discipline.mistakes}:${r.mistakes ?? 0}`,
            298,
            37
        );
        ctx.textAlign = 'left';
    }

    renderScoreBox(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
        ctx.fillRect(16, 144, 288, 32);
        ctx.strokeStyle = this.finalRevealed ? this.rgb([7, 6, 1]) : '#555555';
        ctx.strokeRect(16, 144, 288, 32);

        ctx.textAlign = 'center';
        if (this.finalRevealed) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 7px monospace';
            const breakdown = this.judges
                .map(j => `${j.name} ${j.score.toFixed(1)}`)
                .join('  |  ');
            drawText(ctx, breakdown, 160, 155);

            ctx.fillStyle = this.finalScore >= 8.0
                ? '#00FF00'
                : this.finalScore >= 5.0
                    ? this.rgb([7, 6, 1])
                    : this.rgb([7, 2, 2]);
            ctx.font = 'bold 11px monospace';
            drawText(ctx, `FINAL SCORE: ${this.finalScore.toFixed(1)} / 10.0`, 160, 169);
        } else if (this.revealedCount > 0) {
            const latest = this.judges[this.revealedCount - 1];
            ctx.fillStyle = latest.score >= 8.0
                ? '#00FF00'
                : (latest.score >= 5.0 ? this.rgb([7, 6, 1]) : this.rgb([7, 2, 2]));
            ctx.font = 'bold 9px monospace';
            drawText(ctx, latest.comment, 160, 163);
        } else {
            ctx.fillStyle = '#CCCCCC';
            ctx.font = 'bold 8px monospace';
            drawText(ctx, 'JUDGES ARE DELIBERATING...', 160, 163);
        }
        ctx.textAlign = 'left';
    }
}
