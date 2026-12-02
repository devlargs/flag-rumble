export interface BattleConfigInput {
  readonly supabaseUrl?: string | null | undefined;
  readonly anonKey?: string | null | undefined;
  readonly webOrigin?: string | null | undefined;
}

export type BattleConfig =
  | { readonly available: true; readonly supabaseUrl: string; readonly anonKey: string; readonly webOrigin: string; readonly functionsUrl: string }
  | { readonly available: false };

/** Battles need Supabase settings; without them the apps show the offline gate (FR-033). */
export function resolveConfig(input: BattleConfigInput): BattleConfig {
  const supabaseUrl = input.supabaseUrl?.trim().replace(/\/$/, '');
  const anonKey = input.anonKey?.trim();
  if (!supabaseUrl || !anonKey) return { available: false };
  const webOrigin = (input.webOrigin?.trim() || 'http://localhost:3000').replace(/\/$/, '');
  return { available: true, supabaseUrl, anonKey, webOrigin, functionsUrl: `${supabaseUrl}/functions/v1/battle` };
}

/** `https://site/join/ABC234` for a room code. */
export function shareUrl(webOrigin: string, code: string): string {
  return `${webOrigin.replace(/\/$/, '')}/join/${code}`;
}
