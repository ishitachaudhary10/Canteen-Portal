import { api } from './client.js';

export async function registerUser(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data.user;
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data.user;
}

export async function logoutUser() {
  await api.post('/auth/logout');
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data.user;
}
