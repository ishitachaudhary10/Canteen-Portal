import { api } from './client.js';

export async function fetchVendorProfile() {
  const { data } = await api.get('/vendor/profile');
  return data.vendor;
}

export async function saveVendorProfile(payload) {
  const { data } = await api.put('/vendor/profile', payload);
  return data.vendor;
}

export async function fetchVendorItems() {
  const { data } = await api.get('/vendor/items');
  return data.items;
}

export async function createVendorItem(payload) {
  const { data } = await api.post('/vendor/items', payload);
  return data.item;
}

export async function updateVendorItem(id, payload) {
  const { data } = await api.patch(`/vendor/items/${id}`, payload);
  return data.item;
}

export async function deleteVendorItem(id) {
  await api.delete(`/vendor/items/${id}`);
}
