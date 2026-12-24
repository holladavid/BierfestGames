import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';

// The sponsors' parody flags: small for tables and menus, waving for lobby, jukebox and ceremony.

function hexToRgb(hex, fallback = '#FFFFFF') {
    if (!hex || typeof hex !== 'string') return fallback;
    const clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
        const r = Math.min(7, parseInt(clean[0], 16) || 0);
        const g = Math.min(7, parseInt(clean[1], 16) || 0);
        const b = Math.min(7, parseInt(clean[2], 16) || 0);
        return rgb([r, g, b]);
    }
    return hex;
}

export function drawMiniFlag(ctx, sponsor, x, y) {
    const primary = hexToRgb(sponsor?.flag?.primary_color, '#333333');
    const secondary = hexToRgb(sponsor?.flag?.secondary_color, '#FFDB00');
    const border = hexToRgb(sponsor?.flag?.border_color, '#FFFFFF');

    ctx.fillStyle = border;
    ctx.fillRect(x, y, 11, 7);
    ctx.fillStyle = primary;
    ctx.fillRect(x + 1, y + 1, 9, 5);
    ctx.fillStyle = secondary;
    ctx.fillRect(x + 4, y + 2, 3, 3);
}

export function drawWavingFlag(ctx, sponsor, fx, fy, time) {
    const fw = 48;
    const fh = 24;
    const primary = hexToRgb(sponsor.flag.primary_color, '#111111');
    const secondary = hexToRgb(sponsor.flag.secondary_color, '#FFDB00');
    const border = hexToRgb(sponsor.flag.border_color, '#FFFFFF');
    const id = sponsor.id;

    for (let sx = 0; sx < fw; sx++) {
        const waveY = Math.round(Math.sin(time * 4.5 + sx * 0.16) * (sx / fw) * 2);
        const dx = fx + sx;
        const dy = fy + waveY;

        ctx.fillStyle = primary;
        ctx.fillRect(dx, dy, 1, fh);

        if (id === 'heineklon') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(dx, dy + 8, 1, 8);
        } else if (id === 'jaegerkleister') {
            const splitY = Math.floor((sx / fw) * fh);
            ctx.fillStyle = secondary;
            ctx.fillRect(dx, dy + splitY, 1, fh - splitY);
        } else if (id === 'mack_damions_no8') {
            if (sx >= 24) {
                ctx.fillStyle = '#494949';
                ctx.fillRect(dx, dy, 1, fh);
            }
        } else if (id === 'caronas_extra') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(dx, dy, 1, fh);
            const waveH = 8 + Math.round(Math.sin(sx * 0.35 + time * 3) * 1.5);
            ctx.fillStyle = primary;
            ctx.fillRect(dx, dy + fh - waveH, 1, waveH);
        } else if (id === 'budweicher') {
            for (let sy = 0; sy < fh; sy += 4) {
                ctx.fillStyle = (sy / 4) % 2 === 0 ? primary : '#FFFFFF';
                ctx.fillRect(dx, dy + sy, 1, Math.min(4, fh - sy));
            }
            if (sx < 18) {
                ctx.fillStyle = border;
                ctx.fillRect(dx, dy, 1, 12);
            }
        } else if (id === 'schmirnoffski') {
            const dist = Math.hypot(sx - 24, 0);
            if (dist < 10) {
                const span = Math.floor(Math.sqrt(100 - dist * dist));
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(dx, dy + 12 - span, 1, span * 2);
            }
        } else if (id === 'tyger_brew') {
            ctx.fillStyle = secondary;
            ctx.fillRect(dx, dy + 6, 1, 12);
            if ((sx >= 4 && sx <= 10) || (sx >= 37 && sx <= 43)) {
                if ((sx % 3) === 0) {
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(dx, dy + 6, 1, 5);
                    ctx.fillRect(dx, dy + 13, 1, 5);
                }
            }
        }

        ctx.fillStyle = border;
        ctx.fillRect(dx, dy, 1, 1);
        ctx.fillRect(dx, dy + fh - 1, 1, 1);
        if (sx === 0 || sx === fw - 1) {
            ctx.fillRect(dx, dy, 1, fh);
        }
    }

    const midWave = Math.round(Math.sin(time * 4.5 + 24 * 0.16) * 1);
    drawLogo(ctx, sponsor.flag.logo_symbol, fx + 16, fy + 4 + midWave);
}

function drawLogo(ctx, symbol, lx, ly) {
    if (symbol === 'lute') {
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(lx + 4, ly + 8, 7, 6);
        ctx.fillRect(lx + 3, ly + 9, 9, 4);
        ctx.fillRect(lx + 7, ly + 2, 2, 7);
        ctx.fillRect(lx + 9, ly + 2, 2, 2);
        ctx.fillStyle = '#492400';
        ctx.fillRect(lx + 6, ly + 10, 3, 2);
    } else if (symbol === 'asterisk') {
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(lx + 7, ly + 2, 2, 12);
        ctx.fillRect(lx + 2, ly + 7, 12, 2);
        ctx.fillRect(lx + 4, ly + 4, 2, 2);
        ctx.fillRect(lx + 10, ly + 4, 2, 2);
        ctx.fillRect(lx + 4, ly + 10, 2, 2);
        ctx.fillRect(lx + 10, ly + 10, 2, 2);
    } else if (symbol === 'cross_eyed_elk') {
        ctx.fillStyle = '#492400';
        ctx.fillRect(lx + 1, ly + 2, 2, 4);
        ctx.fillRect(lx + 3, ly + 4, 2, 2);
        ctx.fillRect(lx + 13, ly + 2, 2, 4);
        ctx.fillRect(lx + 11, ly + 4, 2, 2);
        ctx.fillStyle = '#924900';
        ctx.fillRect(lx + 5, ly + 6, 6, 8);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(lx + 5, ly + 8, 2, 2);
        ctx.fillRect(lx + 9, ly + 8, 2, 2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(lx + 6, ly + 8, 1, 1);
        ctx.fillRect(lx + 9, ly + 8, 1, 1);
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(lx + 6, ly + 2, 4, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(lx + 6, ly + 1, 4, 1);
    } else if (symbol === 'oak_barrel') {
        ctx.fillStyle = '#924900';
        ctx.fillRect(lx + 3, ly + 2, 10, 12);
        ctx.fillRect(lx + 2, ly + 4, 12, 8);
        ctx.fillStyle = '#B6B6B6';
        ctx.fillRect(lx + 2, ly + 5, 12, 1);
        ctx.fillRect(lx + 2, ly + 10, 12, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 6px monospace';
        drawText(ctx, '8', lx + 6, ly + 10);
    } else if (symbol === 'paper_crown') {
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(lx + 2, ly + 9, 12, 4);
        ctx.fillRect(lx + 2, ly + 5, 3, 4);
        ctx.fillRect(lx + 6, ly + 3, 4, 6);
        ctx.fillRect(lx + 11, ly + 6, 3, 3);
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(lx + 6, ly + 1, 4, 2);
    } else if (symbol === 'drooping_bowtie') {
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(lx + 1, ly + 5, 5, 4);
        ctx.fillRect(lx + 10, ly + 5, 5, 4);
        ctx.fillRect(lx + 2, ly + 9, 4, 3);
        ctx.fillRect(lx + 10, ly + 9, 4, 3);
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(lx + 6, ly + 7, 4, 4);
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(lx + 7, ly + 8, 2, 2);
    } else if (symbol === 'triple_glass') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(lx + 4, ly + 2, 8, 12);
        ctx.fillStyle = '#B6B6B6';
        ctx.fillRect(lx + 5, ly + 3, 6, 10);
        ctx.fillStyle = '#6DB6FF';
        ctx.fillRect(lx + 6, ly + 5, 4, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(lx + 6, ly + 5, 2, 2);
    } else if (symbol === 'derpy_tabby') {
        ctx.fillStyle = '#FFDB00';
        ctx.fillRect(lx + 2, ly + 2, 12, 5);
        ctx.fillStyle = '#FF9200';
        ctx.fillRect(lx + 3, ly + 3, 3, 3);
        ctx.fillRect(lx + 10, ly + 3, 3, 3);
        ctx.fillStyle = '#FF9292';
        ctx.fillRect(lx + 4, ly + 4, 1, 1);
        ctx.fillRect(lx + 11, ly + 4, 1, 1);
        ctx.fillStyle = '#FF9200';
        ctx.fillRect(lx + 3, ly + 5, 10, 8);
        ctx.fillRect(lx + 2, ly + 6, 12, 6);
        ctx.fillStyle = '#492400';
        ctx.fillRect(lx + 7, ly + 5, 2, 2);
        ctx.fillRect(lx + 2, ly + 8, 2, 1);
        ctx.fillRect(lx + 12, ly + 8, 2, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(lx + 4, ly + 7, 3, 3);
        ctx.fillRect(lx + 9, ly + 8, 3, 2);
        ctx.fillStyle = '#000000';
        ctx.fillRect(lx + 6, ly + 8, 1, 1);
        ctx.fillRect(lx + 9, ly + 8, 1, 1);
        ctx.fillStyle = '#FF9292';
        ctx.fillRect(lx + 7, ly + 10, 2, 1);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(lx + 1, ly + 10, 2, 1);
        ctx.fillRect(lx + 13, ly + 10, 2, 1);
        ctx.fillRect(lx + 6, ly + 12, 4, 1);
    }
}
