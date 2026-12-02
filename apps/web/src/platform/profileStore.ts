import { PROFILE_STORAGE_KEY, parseProfile, type Profile, type ProfileStore } from '@flag-rumble/game-core';

/** Web ProfileStore: one profile in localStorage; nothing leaves the device (constitution III). */
export const localStorageProfileStore: ProfileStore = {
  async load() {
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? parseProfile(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  },
  async save(profile: Profile) {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Storage full or blocked (private mode): play still works, name just isn't remembered.
    }
  },
};
