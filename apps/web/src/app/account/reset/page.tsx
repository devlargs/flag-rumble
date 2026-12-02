'use client';

import { ResetPasswordScreen } from '../../../features/account/ResetPasswordScreen';
import { BattleShell } from '../../../features/battle/BattleShell';

/** Opened from the password reset email (R20). */
export default function ResetPasswordPage() {
  return (
    <BattleShell>
      <ResetPasswordScreen />
    </BattleShell>
  );
}
