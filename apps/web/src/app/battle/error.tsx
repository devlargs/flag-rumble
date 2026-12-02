'use client';

import { messages } from '@flag-rumble/kid-copy';
import { ErrorFallback } from '../../components/ErrorFallback';

/** A battle crash stays inside /battle, so solo play on "/" keeps working. */
export default function BattleError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorFallback error={error} retry={retry} body={messages.error.battleBody} />;
}
