import axios from 'axios'

const API_BASE_URL = import.meta.env.PROD ? '/api' : 'http://localhost:3001/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

export const ordersAPI = {
  getAll: (params) => api.get('/orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders', data),
  update: (id, data) => api.put(`/orders/${id}`, data),
  delete: (id) => api.delete(`/orders/${id}`),
  import: (orders) => api.post('/orders/import', { orders })
}

export const progressAPI = {
  update: (id, data) => api.put(`/progress/${id}`, data)
}

export const followRecordsAPI = {
  create: (data) => api.post('/follow-records', data)
}

export const exceptionsAPI = {
  create: (data) => api.post('/exceptions', data),
  update: (id, data) => api.put(`/exceptions/${id}`, data)
}

export const statisticsAPI = {
  get: () => api.get('/statistics')
}

export const suppliersAPI = {
  getAll: () => api.get('/suppliers')
}

export default api
