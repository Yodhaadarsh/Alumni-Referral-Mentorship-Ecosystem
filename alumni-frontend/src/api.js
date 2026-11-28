
import axios from 'axios';

export const tokenStore = {
  get: () => localStorage.getItem('token'),
  set: (token) => localStorage.setItem('token', token),
  clear: () => localStorage.removeItem('token')
};

export const API = import.meta.env.VITE_API_URL;

export const api = axios.create({
  baseURL: `${API}/api`
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const roomId = (a, b) => [a, b].sort().join('_');

export const DEMO = false;
