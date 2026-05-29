import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const patientApi = {
  getAll: () => api.get('/patients').then(r => r.data),
  getOne: (id) => api.get(`/patients/${id}`).then(r => r.data),
  create: (data) => api.post('/patients', data).then(r => r.data),
  update: (id, data) => api.put(`/patients/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/patients/${id}`).then(r => r.data),
};

export default api;