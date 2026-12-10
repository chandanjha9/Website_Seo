/** Request-time clock for server components (keeps impure calls out of component bodies). */
export const nowMs = () => Date.now();
export const isoFromNow = (days: number) => new Date(nowMs() + days * 86400_000).toISOString();
