import { COUNTRIES } from '@flag-rumble/flag-data';
import {
  createRound,
  roundReducer,
  type RoundEvent,
  type RoundSettings,
  type RoundState,
} from '@flag-rumble/game-core';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { randomSeed } from '../../platform/seed';

const TICK_MS = 100;

export interface RoundApi {
  round: RoundState | null;
  now: number;
  dispatch: (event: RoundEvent) => void;
  newRound: (nickname: string, settings: RoundSettings) => void;
  clear: () => void;
}

/**
 * Thin platform adapter around the shared reducer (constitution II): supplies time,
 * randomness and app-background pauses. All rules live in game-core.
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

  // Pause while the app is in the background (spec edge case, G11).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      const t = Date.now();
      setNow(t);
      setRound((s) =>
        s ? roundReducer(s, { type: status === 'active' ? 'RESUME' : 'PAUSE', now: t }) : s,
      );
    });
    return () => sub.remove();
  }, []);

  return { round, now, dispatch, newRound, clear };
}
