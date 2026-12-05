import Constants from 'expo-constants';
import { getServerInfo } from './config';

/*
 * "Continue with Google" using the phone's own Google account picker.
 * Works in the installed APK. In Expo Go the native part is missing, so the button is hidden.
 */
let lib = null;
try {
  // eslint-disable-next-line global-require
  lib = require('@react-native-google-signin/google-signin');
} catch {
  lib = null;
}

// Built into the APK, or (for the ready-made APK) taken from the server the customer connected to.
const BUILT_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || Constants.expoConfig?.extra?.googleWebClientId || '';
const clientId = () => BUILT_CLIENT_ID || getServerInfo()?.google_client_id || '';

export const googleAvailable = () => !!(lib?.GoogleSignin && clientId());

let configured = false;

/** Opens the Google account picker. Returns an ID token, or null if the person backed out. */
export async function googleIdToken() {
  const { GoogleSignin } = lib;
  if (!configured) {
    GoogleSignin.configure({ webClientId: clientId() });
    configured = true;
  }
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const res = await GoogleSignin.signIn();
    // v13+ returns { type, data }; older versions return the user directly.
    if (res?.type === 'cancelled') return null;
    const token = res?.data?.idToken ?? res?.idToken ?? null;
    if (!token) throw new Error('Google did not return a sign-in token. Please try again.');
    return token;
  } catch (e) {
    if (lib.statusCodes && (e?.code === lib.statusCodes.SIGN_IN_CANCELLED || e?.code === lib.statusCodes.IN_PROGRESS)) return null;
    throw new Error(e?.code === lib.statusCodes?.PLAY_SERVICES_NOT_AVAILABLE
      ? 'Google Play services are needed for Google sign-in.'
      : 'Google sign-in did not work. Please try again or use your mobile number.');
  }
}

/** Forget the chosen Google account so the next sign-in shows the picker again. */
export async function googleSignOut() {
  if (!googleAvailable) return;
  try { await lib.GoogleSignin.signOut(); } catch { /* not signed in with Google */ }
}
