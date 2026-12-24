/** A raw result as it reads: "3.73s", or "3.73 s" with `gap`. */
export function formatValue(metric, value, { gap = false } = {}) {
    const number = value.toFixed(metric.decimals ?? 0);
    return metric.unit ? `${number}${gap ? ' ' : ''}${metric.unit}` : number;
}

/** Sorts two raw results, the better one first. */
export function compareRaw(metric, a, b) {
    return metric?.better === 'higher' ? b - a : a - b;
}
