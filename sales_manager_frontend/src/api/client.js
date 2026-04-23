import axios from 'axios';

const client = axios.create({
  baseURL: '/api/v1/manager',
  headers: { 'Content-Type': 'application/json' },
});

// Token holder — defaults to localStorage to survive HMR/reloads
let _token = localStorage.getItem('token') || null;

export const setAuthToken = (token) => {
  _token = token;
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
};

export const clearAuthToken = () => {
  _token = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// Request interceptor — attach Bearer token
client.interceptors.request.use(
  (config) => {
    if (_token) {
      config.headers.Authorization = `Bearer ${_token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — auto-logout on 401
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const detail = error.response?.data?.detail;
    if (status === 401 || (status === 403 && detail === 'Not authenticated')) {
      clearAuthToken();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoint uses different base
export const authClient = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

export default client;
