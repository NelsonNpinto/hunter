import axios from 'axios';
import {Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Use your computer's local IP for physical devices
// For emulator: 10.0.2.2, For physical device: your computer's IP on the same network
const BASE_URL =
  Platform.OS === 'android'
    ? 'http://192.168.1.28:8000/hunter/api/v1'  // Change this to your computer's IP if different
    : 'http://localhost:8000/hunter/api/v1';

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
  user_id: string;
  username: string | null;
  full_name: string | null;
  email: string;
  phone: string | null;
  user_role: string;
  user_type: string | null;
  linked_entity_id: string | null;
  can_create_order: boolean | null;
  can_approve_order: boolean | null;
  can_create_lead: boolean | null;
  can_assign: boolean | null;
  status: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ManagerResponse {
  manager_id: string;
  manager_name: string | null;
  region: string | null;
  approval_limit: number | null;
  discount_cap_pct: number | null;
  phone: string | null;
  email: string | null;
  status: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface HunterResponse {
  hunter_id: string;
  name: string | null;
  manager_id: string | null;
  region: string | null;
  specialization: string | null;
  capacity: number | null;
  cur_leads: number | null;
  load_pct: number | null;
  phone: string | null;
  email: string | null;
  join_date: string | null;
  status: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface UserProfileResponse {
  user: UserResponse;
  manager: ManagerResponse | null;
  hunter: HunterResponse | null;
}

export interface RegisterPayload {
  username: string;
  full_name: string;
  email: string;
  phone?: string;
  password: string;
  user_type?: string;
  user_role: string;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    api.post<TokenResponse>('/auth/login', payload),

  register: (payload: RegisterPayload) =>
    api.post<UserResponse>('/auth/register', payload),

  getMe: () => api.get<UserResponse>('/auth/me'),

  getMeProfile: () => api.get<UserProfileResponse>('/auth/me/profile'),

  updateProfile: (payload: {username?: string; full_name?: string; email?: string; phone?: string}) =>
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
  margin_pct: number | null;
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

// ── Products ─────────────────────────────────────────────────────────────

export interface Product {
  product_id: string | number;
  design_code: string;
  product_name: string;
  category: string | null;
  occasion: string | null;
  gender: string | null;
  is_active: boolean;
  image_url: string | null;
  images?: string[];
  status: string | null;
}

export interface ProductVariant {
  variant_sku: string;
  product_id: string | number;
  metal: string | null;
  quality: string | null;
  weight: string | null;
  stock_qty: number | null;
  price: number | null;
}

export interface ProductsPage {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface ProductStoneDetail {
  stone_detail_id: string;
  product_id: string | number;
  stone_type: string | null;
  stone_weight: string | null;
  stone_quality: string | null;
}

export const productsApi = {
  list: (page = 1, pageSize = 20, category?: string) =>
    api.get<ProductsPage>('/products/products', {params: {page, page_size: pageSize, ...(category ? {category} : {})}}),

  get: (productId: string) =>
    api.get<Product>(`/products/products/${productId}`),

  getVariants: (productId: string, page = 1, pageSize = 50) =>
    api.get<{items: ProductVariant[]; total: number; page: number; page_size: number; pages: number}>(
      `/products/product_variants/${productId}`,
      {params: {page, page_size: pageSize}},
    ),

  getVariantBySku: (variantSku: string) =>
    api.get<ProductVariant>(`/products/product_variant/${variantSku}`),

  getStoneDetail: (productId: string) =>
    api.get<ProductStoneDetail>(`/products/product_stone_detail/${productId}`),
};

// ── Orders ───────────────────────────────────────────────────────────────

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  metal: string;
  quality: string;
  weight: string;
  qty: number;
}

export interface Order {
  id: string;
  customer_id: string;
  salesman_id: string;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
  items: OrderItem[];
}

export interface OrderCreate {
  customer_id: string;
  notes?: string;
  items: {
    product_id: string;
    product_name: string;
    metal: string;
    quality: string;
    weight: string;
    qty: number;
  }[];
}

export const ordersApi = {
  create: (payload: OrderCreate) =>
    api.post<Order>('/orders/', payload),

  listMine: (page = 1, pageSize = 50) =>
    api.get<Order[]>('/orders/', {params: {page, page_size: pageSize}}),

  listForCustomer: (customerId: string) =>
    api.get<Order[]>(`/orders/customer/${customerId}`),

  updateStatus: (orderId: string, status: string) =>
    api.patch(`/orders/${orderId}/status`, {status}),
};

export default api;
