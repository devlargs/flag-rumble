'use client';

import type { CurrentUser } from '@flag-rumble/battle-client';
import { useEffect, useState } from 'react';
import { getBattleRuntime } from '../../platform/battle';
import { ConfirmBanner } from './AccountScreen';

/** "Confirm your email" reminder on Home (FR-001d). Reads the saved session only; never starts a guest session. */
export function HomeConfirmBanner() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  useEffect(() => {
    const runtime = getBattleRuntime();
    if (!runtime) return;
    let alive = true;
    const load = () =>
      void runtime.auth.currentUser().then((u) => {
        if (alive) setUser(u);
      });
    load();
    const off = runtime.auth.onChange(load);
    return () => {
      alive = false;
      off();
    };
  }, []);
  const runtime = user ? getBattleRuntime() : null;
  if (!runtime) return null;
  return <ConfirmBanner pendingEmail={user?.pendingEmail ?? null} onResend={(e) => runtime.auth.resendConfirmation(e)} />;
}
