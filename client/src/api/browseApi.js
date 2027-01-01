import { api } from './client.js';

export async function fetchVendors(canteenId) {
  const params = canteenId ? { canteen: canteenId } : undefined;
  const { data } = await api.get('/vendors', { params });
  return data.vendors;
}

export async function fetchVendorMenu(vendorId) {
  const { data } = await api.get(`/vendors/${vendorId}/menu`);
  return data;
}
