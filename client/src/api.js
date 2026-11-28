import axios from 'axios';
export const tokenStore = { get: () => localStorage.getItem('token'), set: t => localStorage.setItem('token', t), clear: () => localStorage.removeItem('token') };
export const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const api = axios.create({ baseURL: `${API}/api` });
api.interceptors.request.use(c => {
  const t = tokenStore.get();
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
export const roomId = (a, b) => [a, b].sort().join('_');
export const DEMO = false;
