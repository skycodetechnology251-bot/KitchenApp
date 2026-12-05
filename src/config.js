import Constants from 'expo-constants';

// Where the Laravel API lives.
// - APK builds: set EXPO_PUBLIC_API_URL in eas.json to your live server (must be https).
// - Testing with Expo Go: set "extra.apiUrl" in app.json to your computer's LAN address,
//   e.g. http://192.168.1.10:8000/api/v1 (not localhost — the phone must reach your computer).
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiUrl || 'http://localhost:8000/api/v1').replace(/\/$/, '');

export const CURRENCY = '₹';
