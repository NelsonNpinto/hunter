import axios from 'axios';

const BASE_URL = 'http://localhost:8000/api/v1';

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
    api.put('/auth/me/profile', data),
  changePassword: (current_password: string, new_password: string) =>
    api.put('/auth/me/password', { current_password, new_password }),
};

// Roles
export const rolesApi = {
  getSalesMen: () => api.get('/roles/sales-men'),
  createSalesMan: (data: {
    first_name: string; last_name: string; email: string;
    password: string; manager_id: string;
  }) => api.post('/roles/sales-men', {
    user_data: {
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      password: data.password,
      role: 'sales_man'
    },
    profile_data: {
      manager_id: data.manager_id
    }
  }),
  deleteSalesMan: (id: string) => api.delete(`/roles/sales-men/${id}`),
  getSalesMan: (id: string) => api.get(`/roles/sales-men/${id}`),
  getSalesManAssignments: (id: string) => api.get(`/assignments/sales-men/${id}/assignments`),
  getAssignments: () => api.get('/assignments/assignments'),
  assignStore: (salesman_id: string, customer_id: string) =>
    api.post('/assignments/assignments', { salesman_id, customer_id }),
  unassignStore: (assignment_id: string) =>
    api.delete(`/assignments/assignments/${assignment_id}`),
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
