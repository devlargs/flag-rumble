'use client';

import { DEFAULT_SETTINGS, createProfile, type Profile, type RoundSettings } from '@flag-rumble/game-core';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { localStorageProfileStore } from '../../platform/profileStore';
import { useRound, type RoundApi } from './useRound';

interface SoloContext extends RoundApi {
  profile: Profile | null;
  profileLoaded: boolean;
  /** Save the nickname/settings locally and create a new round. */
  play: (nickname: string, settings: RoundSettings) => void;
  setMuted: (muted: boolean) => void;
}

const Ctx = createContext<SoloContext | null>(null);

/** Keeps the in-memory round shared between /play and /play/summary. */
export function RoundProvider({ children }: { children: ReactNode }) {
  const roundApi = useRound();
  const { newRound } = roundApi;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  useEffect(() => {
    localStorageProfileStore.load().then((p) => {
      setProfile(p);
      setProfileLoaded(true);
    });
  }, []);

  const play = useCallback(
    (nickname: string, settings: RoundSettings) => {
      const next = createProfile(nickname, settings, profile?.muted ?? false);
      setProfile(next);
      void localStorageProfileStore.save(next);
      newRound(nickname, settings);
    },
    [newRound, profile?.muted],
  );

  const setMuted = useCallback(
    (muted: boolean) => {
      setProfile((p) => {
        const next = createProfile(p?.nickname ?? '', p?.settings ?? DEFAULT_SETTINGS, muted);
        if (p) void localStorageProfileStore.save(next);
        return next;
      });
    },
    [],
  );

  const value = useMemo(
    () => ({ ...roundApi, profile, profileLoaded, play, setMuted }),
    [roundApi, profile, profileLoaded, play, setMuted],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSolo(): SoloContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSolo must be used inside <RoundProvider>');
  return ctx;
}
