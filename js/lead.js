// Sending a lead to the sheet. Used by the quote form and the cart.
export const endpoint = (window.OSS_CONFIG?.leadEndpoint || '').trim();

export function newId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'OSS-' + [...crypto.getRandomValues(new Uint8Array(7))].map(n => abc[n % abc.length]).join('');
}

export function phoneOk(v) {
  const digits = v.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15 && /^[\d\s()+.-]+$/.test(v.trim());
}

export function source() {
  const q = new URLSearchParams(location.search).get('utm_source');
  if (q) return q;
  const from = document.referrer && new URL(document.referrer).hostname;
  return from && from !== location.hostname ? from : 'direct';
}

export async function send(data) {
  const signal = AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined;
  // text/plain keeps this a simple request; Apps Script cannot answer a CORS preflight
  const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data), signal });
  const j = await r.json();
  if (!r.ok || !j.ok) throw new Error(j.error || 'rejected');
  return j;
}
