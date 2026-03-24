const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.1.136:5000';

function toJsonSafe(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch (e) {
    const msg = e?.message || 'Network request failed';
    const hint = msg.toLowerCase().includes('network') || msg.toLowerCase().includes('failed')
      ? 'Check that the backend is running (npm run dev) and your phone is on the same Wi‑Fi as this PC.'
      : msg;
    const err = new Error(hint);
    err.status = 0;
    err.data = { networkError: true };
    throw err;
  }

  const text = await res.text();
  const data = text ? toJsonSafe(text) : null;

  if (!res.ok) {
    const error = new Error(data?.message || data?.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function fetchServices() {
  const res = await apiFetch('/api/services', { method: 'GET' });
  if (__DEV__) console.log('[ifcdcApi] fetchServices ->', Array.isArray(res) ? res.length : 'n/a');
  return res;
}

export async function createMobileBooking({ serviceName, price, duration, phone, email, date, time, name }) {
  const res = await apiFetch('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({ serviceName, price, duration, phone, email, date, time, name }),
  });
  if (__DEV__) console.log('[ifcdcApi] createMobileBooking ->', res?.booking?.id ?? 'ok');
  return res;
}

export async function fetchMyBookings(email) {
  const res = await apiFetch(`/api/my-bookings/${encodeURIComponent(email)}`, { method: 'GET' });
  if (__DEV__) console.log('[ifcdcApi] fetchMyBookings ->', email, Array.isArray(res) ? res.length : 'n/a');
  return res;
}

