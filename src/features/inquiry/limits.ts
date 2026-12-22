export const MAX_ITEMS = 50;
export const MAX_QUANTITY = 9999;
export const clampQuantity = (n: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(n) || 1));
/** Faster than this between showing and sending the form means a script. */
export const MIN_FILL_MS = 1500;
