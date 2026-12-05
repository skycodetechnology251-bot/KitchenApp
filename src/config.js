import Constants from 'expo-constants';
import { store } from './storage';

/*
 * Where the Daily Table server lives.
 * - A branded APK can have it built in: set EXPO_PUBLIC_API_URL (GitHub variable API_URL, or eas.json).
 * - Otherwise (the ready-made APK in the installation package) the app asks for it on first launch:
 *   the customer types the website address, e.g. dailytable.in, and it is kept on the phone.
 * - Expo Go testing: "extra.apiUrl" in app.json (your computer's LAN address).
 */
const clean = (u) => (u || '').trim().replace(/\/+$/, '');
const usable = (u) => !!u && !/YOUR-SERVER/i.test(u);

const fromBuild = clean(process.env.EXPO_PUBLIC_API_URL);
const fromDev = __DEV__ ? clean(Constants.expoConfig?.extra?.apiUrl) : '';

export const BUILT_IN_SERVER = usable(fromBuild) ? fromBuild : usable(fromDev) ? fromDev : '';

let apiUrl = BUILT_IN_SERVER;
let serverInfo = null;

export const getApiUrl = () => apiUrl;
export const getSiteUrl = () => apiUrl.replace(/\/api\/v1$/, '');
export const getServerInfo = () => serverInfo;
export const serverHost = () => getSiteUrl().replace(/^https?:\/\//, '');

/** Load the saved server (if the build has none). Returns true when the app knows where to connect. */
export async function loadServer() {
  if (BUILT_IN_SERVER) {
    serverInfo = await store.get('server_info');
    return true;
  }
  const saved = await store.get('server');
  if (saved?.apiUrl) {
    apiUrl = saved.apiUrl;
    serverInfo = saved.info || null;
  }
  return !!apiUrl;
}

/** Turn what the customer typed into candidate API addresses (https first). */
export function candidates(typed) {
  let t = (typed || '').trim().replace(/\s+/g, '');
  if (!t) return [];
  t = t.replace(/\/+$/, '').replace(/\/api(\/v1)?$/i, '');
  if (/^https?:\/\//i.test(t)) return [`${t}/api/v1`];
  return [`https://${t}/api/v1`, `http://${t}/api/v1`];
}

/** Check an address really is a Daily Table server, then remember it. Throws a friendly message otherwise. */
export async function connectServer(typed) {
  const list = candidates(typed);
  if (!list.length) throw new Error('Type your Daily Table website address, e.g. dailytable.in');
  let lastError = 'We could not reach that address. Check it and your internet connection.';
  for (const url of list) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 10000);
      const res = await fetch(`${url}/app-info`, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
      clearTimeout(timer);
      if (res.status === 503) { lastError = 'That Daily Table site is still being set up. Try again once it is installed.'; continue; }
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.app !== 'daily-table') { lastError = 'That address is not a Daily Table site.'; continue; }
      apiUrl = url;
      serverInfo = data;
      await store.set('server', { apiUrl: url, info: data });
      return data;
    } catch {
      /* try the next candidate */
    }
  }
  throw new Error(lastError);
}

/** Refresh name / Google client id from the server (quietly; used at start-up). */
export async function refreshServerInfo() {
  if (!apiUrl) return;
  try {
    const res = await fetch(`${apiUrl}/app-info`, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    if (res.ok && data?.app === 'daily-table') {
      serverInfo = data;
      if (BUILT_IN_SERVER) await store.set('server_info', data);
      else await store.set('server', { apiUrl, info: data });
    }
  } catch { /* offline: keep what we have */ }
}

export async function forgetServer() {
  if (BUILT_IN_SERVER) return;
  apiUrl = '';
  serverInfo = null;
  await store.set('server', null);
  await store.set('token', null);
  await store.set('basket', null);
  await store.set('place', null);
}

export const CURRENCY = '₹';
