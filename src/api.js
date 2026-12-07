import { getApiUrl } from './config';

let authToken = null;
let onUnauthorized = null;

export const setToken = (token) => { authToken = token; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`${getApiUrl()}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new ApiError('Cannot reach Daily Table. Check your internet connection and try again.', 0);
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    if (res.status === 401 && authToken && onUnauthorized) onUnauthorized();
    const errors = data?.errors || {};
    const first = Object.values(errors)[0];
    const message = (Array.isArray(first) ? first[0] : first) || data?.message || 'Something went wrong. Please try again.';
    throw new ApiError(message, res.status, errors);
  }
  return data;
}

const qs = (params) => Object.entries(params)
  .filter(([, v]) => v !== undefined && v !== null && v !== '')
  .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');

export const api = {
  // Login
  requestOtp: (phone) => request('POST', '/auth/otp/request', { phone }),
  verifyOtp: (phone, code) => request('POST', '/auth/otp/verify', { phone, code, device_name: 'customer-app' }),
  login: (email, password) => request('POST', '/auth/login', { email, password, device_name: 'customer-app' }),
  registerStart: (body) => request('POST', '/auth/register/start', body),
  register: (body) => request('POST', '/auth/register', { ...body, device_name: 'customer-app' }),
  health: () => request('GET', '/me/health'),
  saveHealth: (body) => request('PUT', '/me/health', body).then((r) => r.data),
  skipHealth: () => request('POST', '/me/health/skip').then((r) => r.data),
  setPassword: (body) => request('PUT', '/me/password', body).then((r) => r.data),
  google: (idToken) => request('POST', '/auth/google', { id_token: idToken, device_name: 'customer-app' }),
  phoneOtp: (phone) => request('POST', '/me/phone/otp', { phone }),
  phoneVerify: (phone, code) => request('POST', '/me/phone', { phone, code }).then((r) => r.data),
  logout: () => request('POST', '/auth/logout'),
  me: () => request('GET', '/me').then((r) => r.data),
  updateMe: (body) => request('PUT', '/me', body).then((r) => r.data),

  // Browsing
  banners: (placement) => request('GET', `/banners/${placement}`).then((r) => r.data),
  branches: () => request('GET', '/branches').then((r) => r.data),
  serviceability: (lat, lng) => request('GET', `/serviceability?${qs({ lat, lng })}`),
  locations: () => request('GET', '/locations').then((r) => r.data),
  reverseGeocode: (lat, lng) => request('GET', `/geocode/reverse?${qs({ lat, lng })}`).then((r) => r.data || {}),
  menu: (branchId, date) => request('GET', `/menu?${qs({ branch_id: branchId, date })}`),
  dish: (slug) => request('GET', `/dishes/${encodeURIComponent(slug)}`).then((r) => r.data),

  // Addresses
  addresses: () => request('GET', '/addresses').then((r) => r.data),
  addAddress: (body) => request('POST', '/addresses', body).then((r) => r.data),
  updateAddress: (id, body) => request('PUT', `/addresses/${id}`, body).then((r) => r.data),
  deleteAddress: (id) => request('DELETE', `/addresses/${id}`),

  // Ordering
  quote: (body) => request('POST', '/checkout/quote', body),
  checkout: (body) => request('POST', '/checkout', body).then((r) => r.data),
  orders: () => request('GET', '/orders').then((r) => r.data),
  order: (id) => request('GET', `/orders/${id}`).then((r) => r.data),
  cancelOrder: (id) => request('POST', `/orders/${id}/cancel`).then((r) => r.data),

  rateOrder: (id, ratings) => request('POST', `/orders/${id}/ratings`, { ratings }),
  payment: (uuid) => request('GET', `/payments/${uuid}`),
  checkoutRaw: (body) => request('POST', '/checkout', body), // { data: order } or { payment_url, payment }

  wallet: () => request('GET', '/wallet'),
  topup: (amount) => request('POST', '/wallet/topup', { amount }),

  // Meal plans
  plans: () => request('GET', '/subscriptions').then((r) => r.data),
  planOptions: () => request('GET', '/subscriptions/options'),
  createPlan: (body) => request('POST', '/subscriptions', body).then((r) => r.data),
  updatePlan: (id, body) => request('PUT', `/subscriptions/${id}`, body).then((r) => r.data),
  skipPlanDay: (id, date, skip = true) => request('POST', `/subscriptions/${id}/skip`, { date, skip }).then((r) => r.data),
};
