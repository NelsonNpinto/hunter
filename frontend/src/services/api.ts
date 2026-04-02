import axios from 'axios';
import {Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Use your computer's local IP for physical devices
// For emulator: 10.0.2.2, For physical device: your computer's IP on the same network
const BASE_URL =
  Platform.OS === 'android'
    ? 'http://192.168.0.173:8000/api/v1'  // Change this to your computer's IP if different
    : 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {'Content-Type': 'application/json'},
});

// Attach JWT token to every request
api.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Auth ─────────────────────────────────────────────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserResponse {
  id: string;
  first_name: string;
  last_name: string;
  role: 'manager' | 'sales_man';
  email: string;
  created_at: string;
}

export interface UserProfileResponse {
  user: UserResponse;
  manager: Record<string, unknown> | null;
  sales_man: Record<string, unknown> | null;
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role: 'manager' | 'sales_man';
}

export const authApi = {
  login: (payload: LoginPayload) =>
    api.post<TokenResponse>('/auth/login', payload),

  register: (payload: RegisterPayload) =>
    api.post<UserResponse>('/auth/register', payload),

  getMe: () => api.get<UserResponse>('/auth/me'),

  getMeProfile: () => api.get<UserProfileResponse>('/auth/me/profile'),

  updateProfile: (payload: {first_name?: string; last_name?: string; email?: string}) =>
    api.put<UserResponse>('/auth/me/profile', payload),

  changePassword: (payload: {current_password: string; new_password: string}) =>
    api.put('/auth/me/password', payload),
};

// ── Customers ─────────────────────────────────────────────────────────────

export interface Customer {
  customer_id: string;
  customer_code: string;
  customer_name: string | null;
  customer_type: string | null;
  price_tier: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  gst_number: string | null;
  pan_number: string | null;
  credit_limit: number | null;
  credit_days: number | null;
  outstanding_balance: number | null;
  status: string | null;
  lat: number | null;
  lng: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CustomerCreate {
  customer_code: string;
  customer_name: string;
  customer_type: string;
  price_tier: string;
  margin_pct: number;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  gst_number?: string;
  pan_number?: string;
  credit_limit: number;
  credit_days: number;
  lat?: number;
  lng?: number;
}

export const customersApi = {
  list: (page = 1, pageSize = 100) =>
    api.get<Customer[]>('/customers/customers', {params: {page, page_size: pageSize}}),

  listAssigned: (page = 1, pageSize = 100) =>
    api.get<Customer[]>('/customers/assigned/me', {params: {page, page_size: pageSize}}),

  get: (customerId: string) =>
    api.get<Customer>(`/customers/customers/${customerId}`),

  create: (payload: CustomerCreate) =>
    api.post<Customer>('/customers/customers', payload),

  update: (customerId: string, payload: Partial<CustomerCreate>) =>
    api.put<Customer>(`/customers/customers/${customerId}`, payload),

  delete: (customerId: string) =>
    api.delete(`/customers/customers/${customerId}`),
};

export default api;
