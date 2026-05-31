import client from './api/client';

export const getDashboardStats = () => client.get('/dashboard/stats').then((r) => r.data);
export const getLeadsPipeline = () => client.get('/leads/pipeline').then((r) => r.data);
export const getPipelineSummary = () => client.get('/leads/pipeline-summary').then((r) => r.data);
export const getStaleLeads = () => client.get('/leads/stale').then((r) => r.data);

export const getLeads = (params) => client.get('/leads', { params }).then((r) => r.data);
export const getLead = (id) => client.get(`/leads/${id}`).then((r) => r.data);
export const createLead = (body) => client.post('/leads', body).then((r) => r.data);
export const getLeadFormOptions = () => client.get('/leads/form-options').then((r) => r.data);
export const getRecommendedHunters = (leadId) => client.get(`/leads/${leadId}/recommended-hunters`).then((r) => r.data);
export const assignLead = (id, body) => client.put(`/leads/${id}/assign`, body).then((r) => r.data);
export const reassignLead = (id, body) => client.put(`/leads/${id}/reassign`, body).then((r) => r.data);
export const changeLeadStage = (id, body) => client.put(`/leads/${id}/stage`, body).then((r) => r.data)
export const getLeadStageHistory = (id) => client.get(`/leads/${id}/stage-history`).then((r) => r.data)
export const getFollowups = (params) => client.get('/leads/followups', { params }).then((r) => r.data)
export const getVisits = (params) => client.get('/visits', { params }).then((r) => r.data);

export const getOrders = (params) => client.get('/orders', { params }).then((r) => r.data);
export const getOrder = (id) => client.get(`/orders/${id}`).then((r) => r.data);
export const getOrderActivity = (id) => client.get(`/orders/${id}/activity-log`).then((r) => r.data);
export const approveOrder = (id, body) => client.put(`/orders/${id}/approve`, body).then((r) => r.data);
export const rejectOrder = (id, body) => client.put(`/orders/${id}/reject`, body).then((r) => r.data);
export const reworkOrder = (id, body) => client.put(`/orders/${id}/rework`, body).then((r) => r.data);

export const getHunters = () => client.get('/hunters').then((r) => r.data);
export const getHunter = (id) => client.get(`/hunters/${id}`).then((r) => r.data);
export const getHunterLeads = (id) => client.get(`/hunters/${id}/leads`).then((r) => r.data);
export const createHunter = (body) => client.post('/hunters', body).then((r) => r.data);
export const updateHunter = (id, body) => client.put(`/hunters/${id}`, body).then((r) => r.data);


export const getProducts = (params) => client.get('/products', { params }).then((r) => r.data);
export const getProduct = (id) => client.get(`/products/${id}`).then((r) => r.data);
export const getProductVariants = (id) => client.get(`/products/${id}/variants`).then((r) => r.data);
export const getCustomers = () => client.get('/customers').then((r) => r.data);
export const getCustomer = (id) => client.get(`/customers/${id}`).then((r) => r.data);

export const getTerritories = () => client.get('/territories').then((r) => r.data);
export const getTerritory = (id) => client.get(`/territories/${id}`).then((r) => r.data);
export const updateTerritory = (id, body) => client.put(`/territories/${id}`, body).then((r) => r.data);
export const getTerritoriesMapData = () => client.get('/territories/map-data').then((r) => r.data);
export const quickAssignHunter = (data) => client.post('/territories/quick-assign', data).then((r) => r.data);
export const getAssignments = (params) => client.get('/hunter-assignments', { params }).then((r) => r.data);
export const createAssignment = (body) => client.post('/hunter-assignments', body).then((r) => r.data);
export const removeAssignment = (id, reason) =>
  client.delete(`/hunter-assignments/${id}`, { params: { reason } }).then((r) => r.data);

export const getActivityLog = (params) => client.get('/activity-log', { params }).then((r) => r.data);

export const getNotifications = (params) => client.get('/notifications', { params }).then((r) => r.data);
export const getUnreadCount = () => client.get('/notifications/unread-count').then((r) => r.data);
export const markRead = (id) => client.put(`/notifications/${id}/read`).then((r) => r.data);
export const markAllRead = () => client.put('/notifications/mark-all-read').then((r) => r.data);

export const getNotes = (params) => client.get('/notes', { params }).then((r) => r.data);
export const addNote = (body) => client.post('/notes', body).then((r) => r.data);

export const getHunterPerformance = () => client.get('/analytics/hunter-performance').then((r) => r.data);
export const getTerritoryPerformance = () => client.get('/analytics/territory-performance').then((r) => r.data);
export const getOrderSummary = () => client.get('/analytics/order-summary').then((r) => r.data);
export const getProductPerformance = () => client.get('/analytics/product-performance').then((r) => r.data);

export const getDiscountRules = (params) => client.get('/discount-rules', { params }).then((r) => r.data);
export const createDiscountRule = (body) => client.post('/discount-rules', body).then((r) => r.data);
export const updateDiscountRule = (id, body) => client.put(`/discount-rules/${id}`, body).then((r) => r.data);
export const deleteDiscountRule = (id) => client.delete(`/discount-rules/${id}`).then((r) => r.data);
export const getDiscountExceptions = (params) => client.get('/discount-exceptions', { params }).then((r) => r.data);
export const decideDiscountException = (id, body) => client.put(`/discount-exceptions/${id}/decide`, body).then((r) => r.data);
