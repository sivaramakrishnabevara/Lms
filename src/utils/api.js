const API_BASE = (import.meta.env.VITE_API_BASE || '/lms_v3').replace(/\/+$/, '');

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem('lms_auth');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage parse failure
  }
  return null;
}

export async function apiRequest(path, options = {}) {
  const cleanPath = String(path || '').replace(/^\/+/, '');
  const url = `${API_BASE}/${cleanPath}`;
  const auth = getStoredAuth();
  const token = options.token ?? auth?.token ?? '';

  const headers = { ...(options.headers || {}) };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
  }

  const fetchOpts = {
    method: options.method || 'GET',
    headers,
    cache: options.cache || 'no-store',
  };

  if (options.body !== undefined) {
    fetchOpts.body =
      typeof options.body === 'string' || options.body instanceof FormData
        ? options.body
        : JSON.stringify(options.body);
  }

  const res = await fetch(url, fetchOpts);
  const rawText = await res.text();

  let data = null;
  try {
    const jsonStart = rawText.indexOf('{');
    const jsonEnd = rawText.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd !== -1) {
      data = JSON.parse(rawText.slice(jsonStart, jsonEnd + 1));
    } else if (rawText.trim() !== '') {
      data = JSON.parse(rawText);
    } else {
      data = {};
    }
  } catch {
    const cleanMsg = rawText.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
    throw new Error(cleanMsg || 'Server returned an invalid response.');
  }

  if (res.status === 401 && !options.skipAuthRedirect && typeof unauthorizedHandler === 'function') {
    unauthorizedHandler();
  }

  if (!res.ok || data?.Success === false || data?.success === false) {
    const err = new Error(data?.message || data?.Message || data?.['Error message'] || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}
