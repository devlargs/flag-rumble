# battle-client

Shared networking for 1v1 battles (web + mobile): Supabase auth (guest + account), typed calls to
the `battle` Edge Function, Realtime channel, clock sync and the battle store. No React here;
apps inject storage and lifecycle ports. See `specs/002-1v1-flag-battle/`.
