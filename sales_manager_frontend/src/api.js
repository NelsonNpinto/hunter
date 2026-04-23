import axios from 'axios'

const api = axios.create({ baseURL: 'http://localhost:8000' })

// Dashboard
export const getDashboardStats   = () => api.get('/api/dashboard/stats').then(r => r.data)
export const getLeadsPipeline    = () => api.get('/api/leads/pipeline').then(r => r.data)
export const getPipelineSummary  = () => api.get('/api/leads/pipeline-summary').then(r => r.data)
export const getStaleLeads       = () => api.get('/api/leads/stale').then(r => r.data)

// Leads
export const getLeads       = (params) => api.get('/api/leads', { params }).then(r => r.data)
export const getLead        = (id) => api.get(`/api/leads/${id}`).then(r => r.data)
export const assignLead     = (id, body) => api.put(`/api/leads/${id}/assign`, body).then(r => r.data)
export const reassignLead   = (id, body) => api.put(`/api/leads/${id}/reassign`, body).then(r => r.data)
export const changeLeadStage = (id, body) => api.put(`/api/leads/${id}/stage`, body).then(r => r.data)

// Orders
export const getOrders         = (params) => api.get('/api/orders', { params }).then(r => r.data)
export const getOrder          = (id) => api.get(`/api/orders/${id}`).then(r => r.data)
export const getOrderActivity  = (id) => api.get(`/api/orders/${id}/activity-log`).then(r => r.data)
export const approveOrder      = (id, body) => api.put(`/api/orders/${id}/approve`, body).then(r => r.data)
export const rejectOrder       = (id, body) => api.put(`/api/orders/${id}/reject`, body).then(r => r.data)
export const reworkOrder       = (id, body) => api.put(`/api/orders/${id}/rework`, body).then(r => r.data)

// Hunters
export const getHunters     = () => api.get('/api/hunters').then(r => r.data)
export const getHunter      = (id) => api.get(`/api/hunters/${id}`).then(r => r.data)
export const getHunterLeads = (id) => api.get(`/api/hunters/${id}/leads`).then(r => r.data)

// Products & Customers
export const getProducts        = (params) => api.get('/api/products', { params }).then(r => r.data)
export const getProduct         = (id) => api.get(`/api/products/${id}`).then(r => r.data)
export const getProductVariants = (id) => api.get(`/api/products/${id}/variants`).then(r => r.data)
export const getCustomers       = () => api.get('/api/customers').then(r => r.data)
export const getCustomer        = (id) => api.get(`/api/customers/${id}`).then(r => r.data)

// Territories
export const getTerritories       = () => api.get('/api/territories').then(r => r.data)
export const getTerritory         = (id) => api.get(`/api/territories/${id}`).then(r => r.data)
export const getTerritoriesMapData = () => api.get('/api/territories/map-data').then(r => r.data)
export const quickAssignHunter    = (data) => api.post('/api/territories/quick-assign', data).then(r => r.data)
export const getAssignments  = (params) => api.get('/api/hunter-assignments', { params }).then(r => r.data)
export const createAssignment = (body) => api.post('/api/hunter-assignments', body).then(r => r.data)
export const removeAssignment = (id, reason) => api.delete(`/api/hunter-assignments/${id}`, { params: { reason } }).then(r => r.data)

// Activity Log
export const getActivityLog = (params) => api.get('/api/activity-log', { params }).then(r => r.data)

// Notifications
export const getNotifications   = (params) => api.get('/api/notifications', { params }).then(r => r.data)
export const getUnreadCount     = () => api.get('/api/notifications/unread-count').then(r => r.data)
export const markRead           = (id) => api.put(`/api/notifications/${id}/read`).then(r => r.data)
export const markAllRead        = () => api.put('/api/notifications/mark-all-read').then(r => r.data)

// Manager Notes
export const getNotes  = (params) => api.get('/api/notes', { params }).then(r => r.data)
export const addNote   = (body) => api.post('/api/notes', body).then(r => r.data)

// Analytics
export const getHunterPerformance    = () => api.get('/api/analytics/hunter-performance').then(r => r.data)
export const getTerritoryPerformance = () => api.get('/api/analytics/territory-performance').then(r => r.data)
export const getOrderSummary         = () => api.get('/api/analytics/order-summary').then(r => r.data)
export const getProductPerformance   = () => api.get('/api/analytics/product-performance').then(r => r.data)
