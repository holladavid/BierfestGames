/** A raw result as it reads: "3.73s", or "3.73 s" with `gap`. */
export function formatValue(metric, value, { gap = false } = {}) {
    const number = value.toFixed(metric.decimals ?? 0);
    return metric.unit ? `${number}${gap ? ' ' : ''}${metric.unit}` : number;
}

/** "25.12.2026 08:49" in the time of the device; only the day with `time: false`. */
export function formatDate(iso, { time = true } = {}) {
    const date = new Date(iso);
    const two = (n) => String(n).padStart(2, '0');
    const day = `${two(date.getDate())}.${two(date.getMonth() + 1)}.${date.getFullYear()}`;
    return time ? `${day} ${two(date.getHours())}:${two(date.getMinutes())}` : day;
}

/** Sorts two raw results, the better one first. */
export function compareRaw(metric, a, b) {
    return metric?.better === 'higher' ? b - a : a - b;
}
