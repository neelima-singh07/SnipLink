const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(
  /\/+$/,
  ''
);

function buildHeaders(token, includeJson = false) {
  const headers = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseJsonResponse(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    const error = new Error('Received an invalid response from the server.');
    error.status = response.status;
    throw error;
  }

  if (!response.ok || !payload?.success) {
    const error = new Error(payload?.message || 'Request failed. Please try again.');
    error.status = response.status;
    throw error;
  }

  return payload.data;
}

export async function registerUser({ name, email, password }) {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: buildHeaders(null, true),
    body: JSON.stringify({ name, email, password }),
  });

  return parseJsonResponse(response);
}

export async function loginUser({ email, password }) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: buildHeaders(null, true),
    body: JSON.stringify({ email, password }),
  });

  return parseJsonResponse(response);
}

export async function fetchCurrentUser(token) {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    headers: buildHeaders(token),
  });

  return parseJsonResponse(response);
}

export async function createShortUrl(originalUrl, token, customAlias = '') {
  const payload = { originalUrl };
  if (customAlias && customAlias.trim()) {
    payload.customAlias = customAlias.trim();
  }

  const response = await fetch(`${API_BASE_URL}/api/urls`, {
    method: 'POST',
    headers: buildHeaders(token, true),
    body: JSON.stringify(payload),
  });

  return parseJsonResponse(response);
}

export async function fetchUrls(token) {
  const response = await fetch(`${API_BASE_URL}/api/urls`, {
    headers: buildHeaders(token),
  });

  return parseJsonResponse(response);
}

export async function deleteShortUrl(id, token) {
  const response = await fetch(`${API_BASE_URL}/api/urls/${id}`, {
    method: 'DELETE',
    headers: buildHeaders(token),
  });

  return parseJsonResponse(response);
}

export async function fetchAnalytics(token, days = 7) {
  const response = await fetch(`${API_BASE_URL}/api/analytics?days=${encodeURIComponent(days)}`, {
    headers: buildHeaders(token),
  });

  return parseJsonResponse(response);
}
