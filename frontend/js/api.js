// ==========================================================================
// RENTAL PAY — CENTRALIZED FETCH API CLIENT
// ==========================================================================

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('rp_token');
}

function setToken(token) {
  if (token) localStorage.setItem('rp_token', token);
  else localStorage.removeItem('rp_token');
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('rp_user') || 'null');
  } catch {
    return null;
  }
}

function setUser(user) {
  if (user) localStorage.setItem('rp_user', JSON.stringify(user));
  else localStorage.removeItem('rp_user');
}

function clearSession() {
  localStorage.removeItem('rp_token');
  localStorage.removeItem('rp_user');
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

const authAPI = {
  register: (payload) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiFetch('/auth/me'),
  logout: () => apiFetch('/auth/logout', { method: 'POST' }),
};

const propertiesAPI = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return apiFetch(`/properties${query ? `?${query}` : ''}`);
  },
  getById: (id) => apiFetch(`/properties/${id}`),
  create: (formData) => apiFetch('/properties', { method: 'POST', body: formData }),
  update: (id, payload) => apiFetch(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => apiFetch(`/properties/${id}`, { method: 'DELETE' }),
};

const enquiriesAPI = {
  create: (payload) => apiFetch('/enquiries', { method: 'POST', body: JSON.stringify(payload) }),
  mine: () => apiFetch('/enquiries/mine'),
  ownerList: () => apiFetch('/enquiries/owner'),
  updateStatus: (id, status) => apiFetch(`/enquiries/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};

const bookingsAPI = {
  create: (payload) => apiFetch('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  mine: () => apiFetch('/bookings/mine'),
  ownerList: () => apiFetch('/bookings/owner'),
  updateStatus: (id, status) => apiFetch(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
const agreementsAPI = {
  create: (payload) =>
    apiFetch('/agreements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  mine: () => apiFetch('/agreements/mine'),

  ownerList: () => apiFetch('/agreements/owner'),

  updateStatus: (id, status) =>
    apiFetch(`/agreements/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Download Rental Agreement PDF
  downloadPdf: async (id) => {
    const token = getToken();

    const response = await fetch(
      `${API_BASE}/agreements/${id}/pdf`,
      {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      }
    );

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || 'PDF download failed');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `Rental-Agreement-${id}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

const favoritesAPI = {
  list: () => apiFetch('/favorites'),
  toggle: (propertyId) => apiFetch(`/favorites/${propertyId}`, { method: 'POST' }),
};

const donationsAPI = {
  create: (payload) => apiFetch('/donations', { method: 'POST', body: JSON.stringify(payload) }),
  list: () => apiFetch('/donations'),
  adminReport: () => apiFetch('/donations/admin/report'),

studentDonationList: () => apiFetch('/donations/admin/student-list'),
};
const institutionsAPI = {
  approved: () => apiFetch('/institutions/approved'),

  register: (formData) =>
    apiFetch('/institutions', {
      method: 'POST',
      body: formData,
    }),

  pending: () => apiFetch('/institutions/admin/pending'),

  all: () => apiFetch('/institutions/admin/all'),

  approve: (id) =>
    apiFetch(`/institutions/${id}/approve`, {
      method: 'PATCH',
    }),

  reject: (id, admin_note) =>
    apiFetch(`/institutions/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ admin_note }),
    }),
    remove: (id) =>
    apiFetch(`/institutions/${id}`, {
      method: 'DELETE',
    }),
    downloadDocument: async (id) => {
  const token = getToken();

  const response = await fetch(
    `${API_BASE}/institutions/admin/${id}/document`,
    {
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(
      data.message || data.error || 'Document download failed'
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `Institution-${id}-Registration-Document`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
},
};
const verificationsAPI = {
  getMy: () =>
    apiFetch('/verifications/my'),

  submit: (formData) =>
    apiFetch('/verifications/my/document', {
      method: 'POST',
      body: formData,
    }),

  getPending: () =>
    apiFetch('/verifications/admin/pending'),

  getAll: () =>
    apiFetch('/verifications/admin/all'),
downloadDocument: async (id) => {
  const token = getToken();

  const response = await fetch(
    `${API_BASE}/verifications/admin/${id}/document`,
    {
      headers: token
        ? { Authorization: `Bearer ${token}` }
        : {},
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(
      data.error || 'Verification document download failed'
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `User-Verification-${id}-Document`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
},

  approve: (id) =>
    apiFetch(`/verifications/${id}/approve`, {
      method: 'PATCH',
    }),

  reject: (id, verification_note) =>
    apiFetch(`/verifications/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ verification_note }),
    }),
};
const paymentsAPI = {
  create: (payload) =>
    apiFetch('/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  complete: (id, outcome) =>
    apiFetch(`/payments/${id}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ outcome }),
    }),

  mine: () => apiFetch('/payments/my'),
  owner: () => apiFetch('/payments/owner'),

  all: () => apiFetch('/payments/all'),
};
// ==========================================================================
// CUSTOMER SUPPORT API
// ==========================================================================

const supportAPI = {
  // Create new support ticket
  createTicket: (payload) =>
    apiFetch('/support', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Get logged-in user's tickets
  getMyTickets: () => apiFetch('/support/my'),

  // Admin: Get all support tickets
  getAllTickets: () => apiFetch('/support/admin/all'),

  // Admin: Update ticket status
  updateTicket: (id, payload) =>
    apiFetch(`/support/admin/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Get conversation/reply history
  getReplies: (ticketId) =>
    apiFetch(`/support/${ticketId}/replies`),

  // Send a reply
  addReply: (ticketId, message) =>
    apiFetch(`/support/${ticketId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};
const messagesAPI = {
  // Get all conversations
  getConversations: () =>
    apiFetch('/messages/conversations'),

  // Get unread message count
  getUnreadCount: () =>
    apiFetch('/messages/unread-count'),

  // Get conversation between two users for a property
  getConversation: (propertyId, userId) =>
    apiFetch(`/messages/conversation/${propertyId}/${userId}`),

  // Send a message
  sendMessage: (propertyId, receiverId, message) =>
    apiFetch(`/messages/${propertyId}`, {
      method: 'POST',
      body: JSON.stringify({
        receiver_id: receiverId,
        message,
      }),
    }),
};
const usersAPI = {
  profile: () => apiFetch('/users/profile'),
  tenants: () => apiFetch('/users/tenants'),
};
const adminAPI = {
  stats: () => apiFetch('/admin/stats'),
  users: () => apiFetch('/admin/users'),
  updateUserRole: (id, role) => apiFetch(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  properties: () => apiFetch('/admin/properties'),
  updatePropertyStatus: (id, status) => apiFetch(`/admin/properties/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};

window.RentalPayAPI = {
  getToken,
  setToken,
  getUser,
  setUser,
  clearSession,
  usersAPI,
  authAPI,
  propertiesAPI,
  enquiriesAPI,
  bookingsAPI,
  agreementsAPI,
  favoritesAPI,
  donationsAPI,
  institutionsAPI,
  verificationsAPI,
  paymentsAPI,
  supportAPI,
  messagesAPI,
  adminAPI,

};
