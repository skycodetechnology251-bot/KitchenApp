import * as SecureStore from 'expo-secure-store';

// Small JSON values kept on the phone (token, chosen place, basket).
export const store = {
  async get(key, fallback = null) {
    try {
      const v = await SecureStore.getItemAsync(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  async set(key, value) {
    try {
      if (value === null || value === undefined) await SecureStore.deleteItemAsync(key);
      else await SecureStore.setItemAsync(key, JSON.stringify(value));
    } catch { /* storage full or unavailable: keep going in memory */ }
  },
};
