/**
 * Animated 3-Judge Scoring Screen (Clara, Dieter, Svetlana)
 * Calculates individual weighted scores from the discipline base score,
 * mistakes/chokes, and player promille level.
 */
export default class ScoringScreen {
    constructor(renderer, synth, lobby = null) {
        this.renderer = renderer;
        this.synth = synth;
        this.lobby = lobby;

        this.result = null;
        this.isLastPlayer = false;
        this.judges = [];
        this.finalScore = 0;

        this.timer = 0;
        this.revealedCount = 0; // 0..3 judges revealed
        this.finalRevealed = false;
        this.actionLock = 0;
        this.finished = false;
    }

    static round1(v) {
        return Math.round(Math.max(0, Math.min(10, v)) * 10) / 10;
    }

    /**
     * Computes Clara (35%), Dieter (35%), Svetlana (30%) & official final score.
     */
    static evaluate(result) {
        const base = Number(result?.calculated_score ?? 5.0);
        const mistakes = Number(result?.chokes ?? result?.mistakes ?? 0);
        const bac = Number(result?.player_bac ?? 0);

        const claraScore = ScoringScreen.round1(
            base + (mistakes === 0 ? 0.5 : -mistakes * 0.9)
        );
        const dieterScore = ScoringScreen.round1(
            base + 0.6 - mistakes * 0.25 + (bac >= 0.8 ? 0.4 : 0.0)
        );
        const svetlanaScore = ScoringScreen.round1(
            base >= 9.9 && mistakes === 0 && bac >= 0.4
                ? 10.0
                : base >= 9.7 && mistakes === 0
                    ? 9.6
                    : base - 0.9 - mistakes * 0.65
        );

        const finalScore = ScoringScreen.round1(
            claraScore * 0.35 + dieterScore * 0.35 + svetlanaScore * 0.30
        );

        const moodFor = (s) => (s >= 8.0 ? 'cheer' : s >= 5.0 ? 'idle' : 'disappointed');

        return {
            finalScore,
            judges: [
                {
                    id: 'clara',
                    name: 'CLARA',
                    weight: '35%',
                    x: 68,
                    score: claraScore,
                    mood: moodFor(claraScore),
                    comment: claraScore >= 8.5
                        ? 'CLARA: PURE RHYTHM!'
                        : claraScore >= 5.0
                            ? 'CLARA: FAIR TECHNIQUE.'
                            : 'CLARA: SO SLOPPY!'
                },
                {
                    id: 'dieter',
                    name: 'DIETER',
                    weight: '35%',
                    x: 160,
                    score: dieterScore,
                    mood: moodFor(dieterScore),
                    comment: dieterScore >= 8.5
                        ? 'DIETER: PROST MEISTER!'
                        : dieterScore >= 5.0
                            ? 'DIETER: PASST SCHO!'
                            : 'DIETER: MEHR SCHWUNG!'
                },
                {
                    id: 'svetlana',
                    name: 'SVETLANA',
                    weight: '30%',
                    x: 252,
                    score: svetlanaScore,
                    mood: moodFor(svetlanaScore),
                    comment: svetlanaScore >= 8.5
                        ? 'SVETLANA: ACCEPTABLE.'
                        : svetlanaScore >= 5.0
                            ? 'SVETLANA: MEDIOCRE.'
                            : 'SVETLANA: DISGRACE.'
                }
            ]
        };
    }

    show(result, isLastPlayer = false) {
        this.result = result;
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

    isFinished() {
        return this.finished;
    }

    getFinalScore() {
        return this.finalScore;
    }

    getJudgeBreakdown() {
        return this.judges.map(j => ({ name: j.name, score: j.score }));
    }

    update(dt, input) {
        this.timer += dt;
        if (this.actionLock > 0) this.actionLock = Math.max(0, this.actionLock - dt);

        // Sequential reveal timings: Clara -> Dieter -> Svetlana -> Final
        const revealTimes = [0.85, 1.65, 2.45];
        while (this.revealedCount < 3 && this.timer >= revealTimes[this.revealedCount]) {
            const j = this.judges[this.revealedCount];
            this.revealedCount++;
            this.playJudgeSFX(j.score);
        }

        if (!this.finalRevealed && this.timer >= 3.15) {
            this.finalRevealed = true;
            this.playFinalSFX(this.finalScore);
        }

        if (this.actionLock <= 0 && (input.isJustPressed('START') || input.isJustPressed('BUTTON_A'))) {
            if (!this.finalRevealed) {
                // Fast-forward reveal immediately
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
        } else if (score >= 5.0) {
            this.synth.playTone(440.00, now, 0.14, 0.18, 0, 'brass');
            this.synth.playTone(554.37, now + 0.12, 0.22, 0.18, 0, 'brass');
        } else {
            // Classic sad trombone fail!
            this.synth.playTone(293.66, now, 0.16, 0.20, 0, 'bass');
            this.synth.playTone(277.18, now + 0.16, 0.16, 0.20, 0, 'bass');
            this.synth.playTone(261.63, now + 0.32, 0.16, 0.20, 0, 'bass');
            this.synth.playTone(246.94, now + 0.48, 0.36, 0.20, 0, 'bass');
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

        // Top header bar
        this.renderer.renderStatusHeader('JUDGES PANEL', 'CHUG SIPHON');

        // Player info strip
        this.renderPlayerStrip(ctx);

        // Draw all 3 judges behind the shared wooden table
        this.judges.forEach((judge, idx) => {
            const revealed = idx < this.revealedCount;
            const mood = revealed ? judge.mood : 'idle';
            this.drawJudge(ctx, judge, mood);
        });

        // Shared wooden judges tribune desk
        ctx.fillStyle = '#000000';
        ctx.fillRect(16, 110, 288, 28);
        ctx.fillStyle = this.rgb([5, 3, 1]);
        ctx.fillRect(17, 111, 286, 4);
        ctx.fillStyle = this.rgb([4, 2, 0]);
        ctx.fillRect(17, 115, 286, 22);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(17, 126, 286, 1);
        ctx.fillRect(114, 115, 1, 22);
        ctx.fillRect(206, 115, 1, 22);

        // Brass name plaques + weight badges + revealed scorecards
        this.judges.forEach((judge, idx) => {
            const cx = judge.x;
            // Brass nameplate
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 28, 117, 56, 16);
            ctx.fillStyle = this.rgb([7, 5, 0]);
            ctx.fillRect(cx - 27, 118, 54, 14);
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(judge.name, cx, 125);
            ctx.fillStyle = this.rgb([3, 1, 0]);
            ctx.font = '6px monospace';
            ctx.fillText(judge.weight, cx, 131);

            if (idx < this.revealedCount) {
                this.drawScoreCard(ctx, cx, judge.score);
            }
            ctx.textAlign = 'left';
        });

        // Lower summary / comment box
        this.renderScoreBox(ctx);

        // Footer prompt
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(0, 178, 320, 22);
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = Math.floor(this.timer * 3) % 2 === 0 ? '#00FF00' : this.rgb([0, 4, 1]);
        if (!this.finalRevealed) {
            ctx.fillText('SPACE: REVEAL ALL SCORES', 160, 192);
        } else {
            ctx.fillText(
                this.isLastPlayer ? 'SPACE: VIEW STANDINGS' : 'SPACE: NEXT CHALLENGER',
                160,
                192
            );
        }
        ctx.textAlign = 'left';
    }

    renderPlayerStrip(ctx) {
        if (!this.result) return;
        const r = this.result;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
        ctx.fillRect(16, 28, 288, 17);
        ctx.strokeStyle = r.sponsor?.ui_accent || this.rgb([7, 5, 0]);
        ctx.strokeRect(16, 28, 288, 17);

        if (r.sponsor && this.lobby) {
            this.lobby.renderMiniFlag(ctx, r.sponsor, 22, 33);
        }

        ctx.fillStyle = r.sponsor?.ui_accent || '#FFDB00';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(r.player_name, 38, 39);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '7px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
            `${r.raw_value.toFixed(2)}s  BASE:${r.calculated_score.toFixed(1)}  CHOKES:${r.chokes ?? 0}`,
            298,
            39
        );
        ctx.textAlign = 'left';
    }

    drawScoreCard(ctx, cx, score) {
        const cardColor = score >= 8.0
            ? this.rgb([0, 6, 1])
            : score >= 5.0
                ? this.rgb([7, 5, 0])
                : this.rgb([7, 0, 0]);

        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 17, 87, 34, 21);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - 16, 88, 32, 19);
        ctx.fillStyle = cardColor;
        ctx.fillRect(cx - 15, 89, 30, 17);

        ctx.fillStyle = '#000000';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(score.toFixed(1), cx + 1, 101);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(score.toFixed(1), cx, 100);
    }

    drawJudge(ctx, judge, mood) {
        const cx = judge.x;
        const t = this.timer;
        const hop = mood === 'cheer' ? -Math.floor(Math.abs(Math.sin(t * 9)) * 3) : 0;
        const shakeX = mood === 'disappointed' && judge.id === 'dieter'
            ? Math.round(Math.sin(t * 8) * 1.5)
            : 0;
        const by = 82 + hop;

        // Subtle seat backrest behind each judge
        ctx.fillStyle = this.rgb([3, 1, 0]);
        ctx.fillRect(cx - 20, 56, 40, 54);
        ctx.fillStyle = this.rgb([2, 1, 0]);
        ctx.fillRect(cx - 18, 58, 36, 50);

        if (judge.id === 'clara') {
            // Sporty teal jacket shoulders
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 13, by + 6, 26, 24);
            ctx.fillStyle = this.rgb([0, 5, 5]);
            ctx.fillRect(cx - 12, by + 7, 24, 23);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx - 2, by + 7, 4, 20);

            // Neck & head
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(cx - 7, by - 10, 14, 16);
            // Red hair up-do + sporty white headband
            ctx.fillStyle = this.rgb([6, 1, 0]);
            ctx.fillRect(cx - 8, by - 15, 16, 7);
            ctx.fillRect(cx - 4, by - 20, 8, 5); // bun
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx - 7, by - 10, 14, 2);
            // Glasses
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 5, by - 6, 4, 3);
            ctx.fillRect(cx + 1, by - 6, 4, 3);
            ctx.fillRect(cx - 1, by - 5, 2, 1);

            if (mood === 'cheer') {
                // Raised cheering arms + tiny red heart!
                ctx.fillStyle = this.rgb([0, 5, 5]);
                ctx.fillRect(cx - 18, by - 6, 6, 15);
                ctx.fillRect(cx + 12, by - 6, 6, 15);
                const hy = by - 22 - Math.floor(Math.sin(t * 7) * 2);
                ctx.fillStyle = this.rgb([7, 0, 1]);
                ctx.fillRect(cx + 11, hy, 2, 2);
                ctx.fillRect(cx + 14, hy, 2, 2);
                ctx.fillRect(cx + 11, hy + 1, 5, 2);
                ctx.fillRect(cx + 12, hy + 3, 3, 1);
            } else if (mood === 'disappointed') {
                // Hands on face + falling blue sweat drop
                ctx.fillStyle = this.rgb([7, 5, 3]);
                ctx.fillRect(cx - 6, by - 5, 4, 7);
                ctx.fillRect(cx + 2, by - 5, 4, 7);
                const dropY = by - 10 + Math.floor((t * 14) % 9);
                ctx.fillStyle = this.rgb([3, 6, 7]);
                ctx.fillRect(cx + 8, dropY, 2, 3);
            } else {
                // Pencil tap
                ctx.fillStyle = this.rgb([7, 6, 1]);
                const tap = Math.floor(t * 4) % 2;
                ctx.fillRect(cx + 10, by + 2 + tap, 2, 7);
            }
        } else if (judge.id === 'dieter') {
            // Broad Bavarian shoulders & traditional shirt
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 16, by + 5, 32, 25);
            ctx.fillStyle = this.rgb([0, 4, 1]);
            ctx.fillRect(cx - 15, by + 6, 30, 24);
            ctx.fillStyle = this.rgb([4, 2, 0]);
            ctx.fillRect(cx - 9, by + 6, 4, 24);
            ctx.fillRect(cx + 5, by + 6, 4, 24);

            // Head + bushy grey beard!
            const hx = cx + shakeX;
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(hx - 8, by - 11, 16, 16);
            ctx.fillStyle = this.rgb([5, 5, 5]);
            ctx.fillRect(hx - 9, by - 1, 18, 10); // full beard
            ctx.fillRect(hx - 7, by + 7, 14, 4);
            // Green Bavarian hat
            ctx.fillStyle = this.rgb([0, 4, 1]);
            ctx.fillRect(hx - 9, by - 14, 18, 3);
            ctx.fillRect(hx - 6, by - 19, 12, 5);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(hx - 8, by - 21, 2, 4);
            // Eyes
            ctx.fillStyle = '#000000';
            ctx.fillRect(hx - 4, by - 6, 2, 2);
            ctx.fillRect(hx + 2, by - 6, 2, 2);

            if (mood === 'cheer') {
                // Swinging foaming beer stein high!
                const mx = cx + 15;
                const my = by - 10 + Math.round(Math.sin(t * 10) * 2);
                ctx.fillStyle = this.rgb([0, 4, 1]);
                ctx.fillRect(cx + 12, by - 4, 6, 12);
                ctx.fillStyle = '#000000';
                ctx.fillRect(mx - 1, my - 1, 9, 10);
                ctx.fillStyle = this.rgb([5, 5, 5]);
                ctx.fillRect(mx, my + 1, 7, 7);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(mx, my - 2, 7, 3);
                ctx.fillRect(mx + 2, my - 5 - (Math.floor(t * 8) % 2), 2, 2);
            } else if (mood === 'idle') {
                // Casual sip mug beside beard
                ctx.fillStyle = this.rgb([5, 5, 5]);
                ctx.fillRect(cx + 10, by + 2, 6, 6);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(cx + 10, by + 1, 6, 1);
            }
        } else {
            // Svetlana: sleek ice-blue coat + fluffy white fur collar
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 13, by + 6, 26, 24);
            ctx.fillStyle = this.rgb([1, 2, 5]);
            ctx.fillRect(cx - 12, by + 7, 24, 23);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx - 12, by + 5, 24, 5); // fur collar

            // Head & sleek blonde hair
            ctx.fillStyle = this.rgb([7, 5, 3]);
            ctx.fillRect(cx - 7, by - 10, 14, 15);
            ctx.fillStyle = this.rgb([7, 6, 3]);
            ctx.fillRect(cx - 8, by - 14, 16, 6);
            ctx.fillRect(cx - 8, by - 9, 2, 13);
            ctx.fillRect(cx + 6, by - 9, 2, 13);
            // Stern glasses
            ctx.fillStyle = '#000000';
            ctx.fillRect(cx - 5, by - 6, 4, 2);
            ctx.fillRect(cx + 1, by - 6, 4, 2);

            if (mood === 'cheer') {
                // Rare smile + floating pixel kiss!
                ctx.fillStyle = this.rgb([7, 0, 1]);
                ctx.fillRect(cx - 2, by + 1, 4, 2);
                const kx = cx - 10 - Math.floor((t * 10) % 10);
                ctx.fillRect(kx, by - 2, 2, 2);
                ctx.fillRect(kx + 2, by - 1, 1, 1);
            } else if (mood === 'disappointed') {
                // Raised icy eyebrow + animated frost-sigh puff!
                ctx.fillStyle = '#000000';
                ctx.fillRect(cx - 5, by - 8, 4, 1);
                ctx.fillRect(cx - 2, by + 2, 4, 1);
                const sx = cx + 8 + Math.floor((t * 12) % 8);
                ctx.fillStyle = this.rgb([6, 7, 7]);
                ctx.fillRect(sx, by - 1, 3, 2);
                ctx.fillRect(sx + 2, by - 3, 2, 2);
            }
        }
    }

    renderScoreBox(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
        ctx.fillRect(16, 141, 288, 33);
        ctx.strokeStyle = this.finalRevealed ? this.rgb([7, 6, 1]) : '#555555';
        ctx.strokeRect(16, 141, 288, 33);

        ctx.textAlign = 'center';
        if (this.finalRevealed) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 7px monospace';
            const breakdown = this.judges
                .map(j => `${j.name} ${j.score.toFixed(1)}`)
                .join('  |  ');
            ctx.fillText(breakdown, 160, 152);

            ctx.fillStyle = this.finalScore >= 8.0
                ? '#00FF00'
                : this.finalScore >= 5.0
                    ? this.rgb([7, 6, 1])
                    : this.rgb([7, 2, 2]);
            ctx.font = 'bold 11px monospace';
            ctx.fillText(`FINAL SCORE: ${this.finalScore.toFixed(1)} / 10.0`, 160, 167);
        } else if (this.revealedCount > 0) {
            const latest = this.judges[this.revealedCount - 1];
            ctx.fillStyle = latest.score >= 8.0 ? '#00FF00' : (latest.score >= 5.0 ? this.rgb([7, 6, 1]) : this.rgb([7, 2, 2]));
            ctx.font = 'bold 9px monospace';
            ctx.fillText(latest.comment, 160, 161);
        } else {
            ctx.fillStyle = '#CCCCCC';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('JUDGES ARE DELIBERATING...', 160, 161);
        }
        ctx.textAlign = 'left';
    }
}