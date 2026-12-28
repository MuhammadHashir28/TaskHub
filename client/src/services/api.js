// Resolve where the API lives.
// - Same origin as the app (merged client + API server): use relative URLs.
// - Dev on localhost: use REACT_APP_API_URL as configured.
// - Opened from another device (e.g. a phone on the LAN): localhost would point
//   at that device, so reuse the host that served the page.
const API_BASE_URL = (() => {
  const configured = process.env.REACT_APP_API_URL;
  if (!configured) return '/api';
  try {
    const apiUrl = new URL(configured);
    const pageHost = window.location.hostname;
    const isLoopback = (host) => host === 'localhost' || host === '127.0.0.1';
    if (isLoopback(apiUrl.hostname) && !isLoopback(pageHost)) {
      apiUrl.hostname = pageHost;
    }
    if (apiUrl.host === window.location.host) return '/api';
    return `${apiUrl.origin}/api`;
  } catch (err) {
    return `${configured.replace(/\/$/, '')}/api`;
  }
})();

// Helper to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

// Fetch with a friendly message when the API can't be reached at all
const request = async (url, options) => {
  try {
    return await fetch(url, options);
  } catch (err) {
    console.error(`Network error calling ${url}:`, err);
    throw new Error('Unable to connect to the server. Please check your connection and try again.');
  }
};

// Helper to handle responses
const handleResponse = async (response) => {
  const raw = await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch (err) {
      // Keep the technical detail in the console, show users a friendly message.
      console.error(`Expected JSON from ${response.url} but received:`, raw.slice(0, 300));
      throw new Error('Unable to connect to the server. Please try again in a moment.');
    }
  }
  if (!response.ok) {
    throw new Error((data && data.message) || 'Something went wrong. Please try again.');
  }
  return data;
};

// API service object
const api = {
  // Auth endpoints
  auth: {
    login: async (email, password, captchaToken) => {
      const response = await request(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, ...(captchaToken && { captchaToken }) })
      });
      return handleResponse(response);
    },

    register: async (name, email, password, role = 'user', captchaToken) => {
      const response = await request(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role, ...(captchaToken && { captchaToken }) })
      });
      return handleResponse(response);
    }
  },

  // Users endpoints
  users: {
    getAll: async () => {
      const response = await request(`${API_BASE_URL}/users`, {
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    getMe: async () => {
      const response = await request(`${API_BASE_URL}/users/me`, {
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    update: async (id, data) => {
      const response = await request(`${API_BASE_URL}/users/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      });
      return handleResponse(response);
    },

    delete: async (id) => {
      const response = await request(`${API_BASE_URL}/users/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    }
  },

  // Tasks endpoints
  tasks: {
    getAll: async (filters = {}) => {
      const queryParams = new URLSearchParams();
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.priority) queryParams.append('priority', filters.priority);
      if (filters.search) queryParams.append('search', filters.search);
      if (filters.assignedTo) queryParams.append('assignedTo', filters.assignedTo);

      const response = await request(`${API_BASE_URL}/tasks?${queryParams}`, {
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    getById: async (id) => {
      const response = await request(`${API_BASE_URL}/tasks/${id}`, {
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    create: async (taskData) => {
      const response = await request(`${API_BASE_URL}/tasks`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(taskData)
      });
      return handleResponse(response);
    },

    update: async (id, taskData) => {
      const response = await request(`${API_BASE_URL}/tasks/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(taskData)
      });
      return handleResponse(response);
    },

    delete: async (id) => {
      const response = await request(`${API_BASE_URL}/tasks/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    }
  },

  // Statuses endpoints
  statuses: {
    getAll: async () => {
      const response = await request(`${API_BASE_URL}/statuses`, {
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    create: async (statusData) => {
      const response = await request(`${API_BASE_URL}/statuses`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(statusData)
      });
      return handleResponse(response);
    },

    update: async (id, statusData) => {
      const response = await request(`${API_BASE_URL}/statuses/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(statusData)
      });
      return handleResponse(response);
    },

    delete: async (id) => {
      const response = await request(`${API_BASE_URL}/statuses/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    }
  },

  // Notifications endpoints
  notifications: {
    getAll: async () => {
      const response = await request(`${API_BASE_URL}/notifications`, {
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    markAsRead: async (id) => {
      const response = await request(`${API_BASE_URL}/notifications/${id}/read`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    markAllAsRead: async () => {
      const response = await request(`${API_BASE_URL}/notifications/read-all`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    clearAll: async () => {
      const response = await request(`${API_BASE_URL}/notifications`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    },

    delete: async (id) => {
      const response = await request(`${API_BASE_URL}/notifications/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      return handleResponse(response);
    }
  }
};

export default api;