'use client';

import { useEffect, useState } from 'react';
import type { BattleRuntime } from '../../platform/battle';
import { useSolo } from '../solo/RoundProvider';

/** Pre-fill: the account nickname if logged in, else the local solo profile (FR-036). */
export function useDefaultNickname(runtime: BattleRuntime | null): string | null {
  const { profile, profileLoaded } = useSolo();
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    if (!profileLoaded) return;
    let alive = true;
    const local = profile?.nickname ?? '';
    void (async () => {
      const me = runtime ? await runtime.auth.loadMe() : null;
      if (alive) setValue(me?.nickname || local);
    })();
    return () => {
      alive = false;
    };
  }, [runtime, profile?.nickname, profileLoaded]);
  return value;
}
