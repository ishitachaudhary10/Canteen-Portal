import { api } from './client.js';

export async function fetchCanteens() {
  const { data } = await api.get('/canteens');
  return data.canteens;
}
