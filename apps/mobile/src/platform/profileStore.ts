import AsyncStorage from '@react-native-async-storage/async-storage';
import { PROFILE_STORAGE_KEY, parseProfile, type Profile, type ProfileStore } from '@flag-rumble/game-core';

/** Mobile ProfileStore: one profile in AsyncStorage; nothing leaves the device (constitution III). */
export const asyncStorageProfileStore: ProfileStore = {
  async load() {
    try {
      const raw = await AsyncStorage.getItem(PROFILE_STORAGE_KEY);
      return raw ? parseProfile(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  },
  async save(profile: Profile) {
    try {
      await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Play still works; the name just isn't remembered.
    }
  },
};
