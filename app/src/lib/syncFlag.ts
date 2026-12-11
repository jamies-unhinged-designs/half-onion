// Household sync is built but switched off. It is on only in a build made with
// VITE_SYNC=on, and it is NOT REVIEWED: see AI/PLANS/SYNC_THREAT_MODEL.md.
// vite.config.ts writes these constants in at build time, so when the flag is
// off the sync code is left out of the build entirely. Under plain Node (tests)
// they are not defined and sync stays off.
declare const __HALF_ONION_SYNC__: boolean | undefined;
declare const __HALF_ONION_RELAY__: string | undefined;

export const SYNC_ENABLED: boolean = typeof __HALF_ONION_SYNC__ !== 'undefined' && __HALF_ONION_SYNC__;

/** The relay a new household uses. Joining uses the relay written in the join code. */
export const RELAY_URL: string = typeof __HALF_ONION_RELAY__ !== 'undefined' ? __HALF_ONION_RELAY__ : 'ws://localhost:8787';
