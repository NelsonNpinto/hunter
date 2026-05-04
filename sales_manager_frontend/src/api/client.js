import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');
const API_ROOT = `${API_BASE_URL}/api`;

const client = axios.create({
  baseURL: API_ROOT,
  headers: { 'Content-Type': 'application/json' },
});

export const authClient = axios.create({
  baseURL: API_ROOT,
  headers: { 'Content-Type': 'application/json' },
});

let token = localStorage.getItem('token') || null;

export function setAuthToken(nextToken) {
  token = nextToken;
  if (nextToken) {
    localStorage.setItem('token', nextToken);
  } else {
    localStorage.removeItem('token');
  }
}

export function clearAuthToken() {
  token = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

client.interceptors.request.use(
  (config) => {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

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

export default client;
