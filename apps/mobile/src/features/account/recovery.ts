import { readAuthRedirect, type AuthResult } from '@flag-rumble/battle-client';
import { getBattleRuntime } from '../../platform/battle';

let last: { url: string; result: Promise<AuthResult> } | null = null;

/**
 * Password reset links (R20) open the app at /account/reset with the recovery
 * tokens in the URL fragment. Expo Router drops the fragment, so we read the raw
 * link and start the session ourselves. Same on iPhone and Android.
 * Each link is used once; calling again with the same link returns the same result.
 */
export function recoverFromLink(url: string | null): Promise<AuthResult> | null {
  if (!url || !url.includes('account/reset') || readAuthRedirect(url).kind === 'none') return null;
  if (last?.url === url) return last.result;
  const runtime = getBattleRuntime();
  if (!runtime) return null;
  last = { url, result: runtime.auth.recoverFromUrl(url) };
  return last.result;
}

/** The most recent recovery attempt started from a link, if any. */
export function latestRecovery(): Promise<AuthResult> | null {
  return last?.result ?? null;
}
