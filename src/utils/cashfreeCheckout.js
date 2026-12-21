/**
 * Dynamically loads Cashfree JS SDK v3 and launches modal checkout.
 * Works identically for both "sandbox" and "production" (controlled by backend .env).
 */

let sdkPromise = null;

export const loadCashfreeSdk = () => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Cashfree SDK requires a browser environment.'));
  }
  if (window.Cashfree) {
    return Promise.resolve(window.Cashfree);
  }
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-cashfree-sdk="v3"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Cashfree));
      existing.addEventListener('error', () => reject(new Error('Failed to load Cashfree SDK')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.dataset.cashfreeSdk = 'v3';
    script.onload = () => {
      if (window.Cashfree) resolve(window.Cashfree);
      else reject(new Error('Cashfree SDK loaded without global constructor.'));
    };
    script.onerror = () => reject(new Error('Could not load Cashfree checkout script.'));
    document.body.appendChild(script);
  });

  return sdkPromise;
};

export const openCashfreeCheckout = async ({ paymentSessionId, mode = 'sandbox' }) => {
  const CashfreeCtor = await loadCashfreeSdk();
  const cashfree = CashfreeCtor({ mode: mode === 'production' ? 'production' : 'sandbox' });
  return cashfree.checkout({
    paymentSessionId,
    redirectTarget: '_modal',
  });
};
