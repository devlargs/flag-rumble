'use client';

import type { ReactNode } from 'react';
import { TopBar } from '../solo/components/TopBar';
import solo from '../solo/solo.module.css';
import { BattleGate } from './BattleGate';

/** Same frame as solo (top bar), with the online-only gate (FR-033). */
export function BattleShell({ children, gate = true }: { children: ReactNode; gate?: boolean }) {
  return (
    <div className={solo.app}>
      <TopBar />
      {gate ? <BattleGate>{children}</BattleGate> : children}
    </div>
  );
}
