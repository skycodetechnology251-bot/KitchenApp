import * as WebBrowser from 'expo-web-browser';
import { api } from './api';

/**
 * Online payment (Razorpay) through the server's pay page, opened in an in-app browser.
 * The page sends the customer back to dailytable://payment?status=…&payment=…
 * Returns { status: 'paid' | 'wallet' | 'cancelled', orderId?, message? }.
 */
export async function payOnline(paymentUrl, paymentId) {
  const res = await WebBrowser.openAuthSessionAsync(paymentUrl, 'dailytable://payment');
  // Whatever the browser says, the server knows best (the webhook may have finished it).
  try {
    const p = await api.payment(paymentId);
    if (p.status === 'paid') {
      return p.result === 'refunded_to_wallet'
        ? { status: 'wallet', message: p.message || 'The order could not be placed, so the money is in your wallet.' }
        : { status: 'paid', orderId: p.order_id };
    }
  } catch { /* offline: fall through */ }
  return { status: res.type === 'success' ? 'pending' : 'cancelled' };
}
