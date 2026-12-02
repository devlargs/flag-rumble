'use client';

import { COUNTRIES } from '@flag-rumble/flag-data';
import {
  createRound,
  roundReducer,
  type RoundEvent,
  type RoundSettings,
  type RoundState,
} from '@flag-rumble/game-core';
import { useCallback, useEffect, useState } from 'react';
import { randomSeed } from '../../platform/seed';

const TICK_MS = 100;

export interface RoundApi {
  round: RoundState | null;
  /** Wall-clock time of the last tick, for rendering timers. */
  now: number;
  dispatch: (event: RoundEvent) => void;
  /** Create a new round (phase `created`); the Play screen starts it when shown. */
  newRound: (nickname: string, settings: RoundSettings) => void;
  clear: () => void;
}

/**
 * Thin platform adapter around the shared reducer (constitution II): supplies time,
 * randomness and page-visibility pauses. All rules live in game-core.
 */
export function useRound(): RoundApi {
  const [round, setRound] = useState<RoundState | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const dispatch = useCallback((event: RoundEvent) => {
    setRound((s) => (s ? roundReducer(s, event) : s));
  }, []);

  const newRound = useCallback((nickname: string, settings: RoundSettings) => {
    setRound(createRound({ nickname, settings, countries: COUNTRIES, seed: randomSeed() }));
  }, []);

  const clear = useCallback(() => setRound(null), []);

  const active = round?.phase === 'question' || round?.phase === 'feedback';

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setRound((s) => (s ? roundReducer(s, { type: 'TICK', now: t }) : s));
    }, TICK_MS);
    return () => clearInterval(id);
  }, [active]);

  // Pause the timer and feedback delay while the tab is hidden (spec edge case, G11).
  useEffect(() => {
    const onVisibility = () => {
      const t = Date.now();
      setNow(t);
      setRound((s) => (s ? roundReducer(s, { type: document.hidden ? 'PAUSE' : 'RESUME', now: t }) : s));
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return { round, now, dispatch, newRound, clear };
}
