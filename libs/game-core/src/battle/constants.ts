import { FEEDBACK_MS, QUESTIONS_PER_ROUND } from '../constants';

export const BATTLE_QUESTIONS = QUESTIONS_PER_ROUND;
export const COUNTDOWN_MS = 3_000;
/** Questions are scheduled slightly in the future so both devices draw them together (R3). */
export const SHOW_LEAD_MS = 600;
export const REVEAL_MS = FEEDBACK_MS;
export const AWAY_AFTER_MS = 10_000;
export const FORFEIT_AFTER_MS = 30_000;
export const MAX_LATENCY_ALLOWANCE_MS = 1_000;
export const DEFAULT_RTT_MS = 300;
export const ROOM_IDLE_MS = 10 * 60_000;
/** No look-alikes: no I, L, O, 0, 1 (FR-002). */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;
