export function envelope(
    local: number,
    length: number,
    fadeIn: number,
    fadeOut: number,
) {
    const inK = fadeIn > 0 ? Math.min(1, local / fadeIn) : 1;
    const outK = fadeOut > 0 ? Math.min(1, (length - local) / fadeOut) : 1;
    return Math.max(0, Math.min(inK, outK));
}
