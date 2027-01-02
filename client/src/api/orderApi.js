import { api } from './client.js';

export async function placeOrder(payload) {
  const { data } = await api.post('/orders', payload);
  return data.order;
}

export async function fetchMyOrders() {
  const { data } = await api.get('/orders/mine');
  return data.orders;
}

export async function fetchVendorOrders() {
  const { data } = await api.get('/vendor/orders');
  return data.orders;
}

export async function updateOrderStatus(orderId, status) {
  const { data } = await api.patch(`/orders/${orderId}/status`, { status });
  return data.order;
}
