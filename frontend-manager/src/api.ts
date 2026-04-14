import axios from 'axios';

const BASE_URL = 'http://localhost:8000/hunter/api/v1';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('manager_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('manager_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  updateProfile: (data: { first_name: string; last_name: string; email: string }) =>
    api.put('/auth/me/profile', {
      full_name: `${data.first_name} ${data.last_name}`.trim(),
      email: data.email,
    }),
  changePassword: (current_password: string, new_password: string) =>
    api.put('/auth/me/password', { current_password, new_password }),
};

// Roles
export const rolesApi = {
  // Hunters (salesmen in the UI)
  getSalesMen: () => api.get('/roles/hunters'),
  createSalesMan: (data: {
    first_name: string; last_name: string; email: string;
    phone?: string; manager_id: string; region?: string; specialization?: string;
  }) => api.post('/roles/hunters', {
    hunter_id: `H-${Date.now()}`,
    name: `${data.first_name} ${data.last_name}`.trim(),
    manager_id: data.manager_id || undefined,
    email: data.email || undefined,
    phone: data.phone || undefined,
    region: data.region || undefined,
    specialization: data.specialization || undefined,
    status: 'active',
  }),
  getSalesMan: (id: string) => api.get(`/roles/hunters/${id}`),
  getSalesManAssignments: (managerId: string) => api.get(`/roles/managers/${managerId}/hunters`),
  // Managers
  getManagers: () => api.get('/roles/managers'),
  // Assignments — hunters list used as proxy since no separate assignments table exists
  getAssignments: () => api.get('/roles/hunters'),
  assignStore: (_salesman_id: string, _customer_id: string) => Promise.resolve({ data: [] }),
  unassignStore: (_assignment_id: string) => Promise.resolve({ data: {} }),
  deleteSalesMan: (_id: string) => Promise.resolve({ data: {} }),
};

// Customers
export const customersApi = {
  list: async () => {
    // Fetch all customers by paginating through all pages
    let allCustomers: any[] = [];
    let page = 1;
    const pageSize = 100; // Max allowed by backend
    let hasMore = true;

    while (hasMore) {
      const res = await api.get('/customers/customers', {
        params: { page, page_size: pageSize }
      });
      const customers = res.data;
      
      if (customers && customers.length > 0) {
        allCustomers = [...allCustomers, ...customers];
        // If we got less than pageSize, we've reached the last page
        hasMore = customers.length === pageSize;
        page++;
      } else {
        hasMore = false;
      }
    }

    return { data: allCustomers };
  },
  create: (data: object) => api.post('/customers/customers', data),
  update: (id: string, data: object) => api.put(`/customers/customers/${id}`, data),
  delete: (id: string) => api.delete(`/customers/customers/${id}`),
};

// Products
export const productsApi = {
  list: (page = 1, pageSize = 20) =>
    api.get('/products/products', { params: { page, page_size: pageSize } }),
  get: (id: string) => api.get(`/products/products/${id}`),
  getVariants: (productId: string, page = 1, pageSize = 20) =>
    api.get(`/products/product_variants/${productId}`, { params: { page, page_size: pageSize } }),
};
