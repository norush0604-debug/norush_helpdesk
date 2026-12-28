const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'norush_helpdesk_token';

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export const setStoredToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const apiRequest = async (path, options = {}) => {
  const { body, headers = {}, ...rest } = options;
  const token = getStoredToken();

  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const message = data?.message || data?.error || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data);
  }
  return data;
};

export const initHelpdeskLogin = (email, password) =>
  apiRequest('/helpdesk/auth/login-init', {
    method: 'POST',
    body: { email, password },
  });

export const verifyHelpdeskOtp = async (email, otp) => {
  const res = await apiRequest('/helpdesk/auth/verify-otp', {
    method: 'POST',
    body: { email, otp },
  });
  const token = res?.token || res?.data?.token || '';
  if (token) setStoredToken(token);
  return res;
};

export const changeHelpdeskPassword = (currentPassword, newPassword) =>
  apiRequest('/helpdesk/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });

export const loginUser = async (email, password) => {
  const res = await apiRequest('/user/login', {
    method: 'POST',
    body: { email, password },
  });
  const token = res?.token || res?.data?.token || '';
  if (token) setStoredToken(token);
  return res;
};

export const logoutUser = async () => {
  try {
    await apiRequest('/user/logout', { method: 'POST' });
  } catch {
    // ignore logout error if session already expired
  }
  setStoredToken('');
};

export const getHelpdeskProfile = () => apiRequest('/helpdesk/me');
export const getHelpdeskStats = () => apiRequest('/helpdesk/stats');

export const listTickets = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/helpdesk/tickets${suffix}`);
};

export const createTicket = (payload) =>
  apiRequest('/helpdesk/tickets', { method: 'POST', body: payload });

export const getTicketDetail = (id) => apiRequest(`/helpdesk/tickets/${id}`);

export const addTicketMessage = (id, payload) =>
  apiRequest(`/helpdesk/tickets/${id}/messages`, { method: 'POST', body: payload });

export const updateTicket = (id, payload) =>
  apiRequest(`/helpdesk/tickets/${id}`, { method: 'PATCH', body: payload });

export const lookupOrders = (q = '') => {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  return apiRequest(`/helpdesk/orders/lookup${qs}`);
};

export const runOrderAction = (orderId, payload) =>
  apiRequest(`/helpdesk/orders/${orderId}/action`, { method: 'POST', body: payload });

export const listRefundReturns = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/helpdesk/refund-returns${suffix}`);
};

export const createRefundOrReturn = (payload) =>
  apiRequest('/helpdesk/refund-returns', { method: 'POST', body: payload });

export const updateRefundOrReturn = (id, payload) =>
  apiRequest(`/helpdesk/refund-returns/${id}`, { method: 'PATCH', body: payload });

export const listSellerProfileRequests = (status = 'all') => {
  const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest(`/helpdesk/seller-profile-requests${qs}`);
};

export const reviewSellerProfileRequest = (id, payload) =>
  apiRequest(`/helpdesk/seller-profile-requests/${id}`, { method: 'PATCH', body: payload });
