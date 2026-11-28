// Frontend-only demo: "api" is an in-browser mock (data kept in localStorage), no server needed.
import { mockApi } from './mockApi';
export const api = mockApi;
export const roomId = (a, b) => [a, b].sort().join('_');
export const DEMO = true; // frontend-only build: shows one-click demo accounts on the login page
// Demo login is kept per browser tab, so two tabs can be two different people (needed to try a video call on one computer).
export const tokenStore = { get: () => sessionStorage.getItem('token'), set: t => sessionStorage.setItem('token', t), clear: () => sessionStorage.removeItem('token') };
