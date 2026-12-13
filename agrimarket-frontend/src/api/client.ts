import type { AppNotification, Category, Order, OrderStatus, Product, ReportSummary, User, UserRole } from '../types/models';

const API_BASE = 'http://localhost:8080/agrimarket/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ user: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  register: (payload: { name: string; email: string; password: string; phone: string; role: UserRole; location: string }) =>
    request<User>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  getCategories: () => request<Category[]>('/categories'),

  createCategory: (categoryName: string, description: string) =>
    request<Category>('/categories', { method: 'POST', body: JSON.stringify({ categoryName, description }) }),

  getProducts: (filters?: { q?: string; categoryId?: string; location?: string; maxPrice?: string }) => {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.categoryId) params.set('categoryId', filters.categoryId);
    if (filters?.location) params.set('location', filters.location);
    if (filters?.maxPrice) params.set('maxPrice', filters.maxPrice);
    const qs = params.toString();
    return request<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  },

  createProduct: (payload: {
    sellerId: number; categoryId: number; productName: string; description: string;
    price: number; quantity: number; unit: string; location: string;
  }) => request<Product>('/products', { method: 'POST', body: JSON.stringify(payload) }),

  updateProduct: (payload: {
    productId: number; categoryId: number; productName: string; description: string;
    price: number; quantity: number; unit: string; location: string;
  }) => request<{ updated: boolean }>('/products', { method: 'PUT', body: JSON.stringify(payload) }),

  deleteProduct: (productId: number) =>
    request<{ deleted: boolean }>(`/products?id=${productId}`, { method: 'DELETE' }),

  getOrders: (params: { buyerId?: number; sellerId?: number }) => {
    const qs = new URLSearchParams();
    if (params.buyerId) qs.set('buyerId', String(params.buyerId));
    if (params.sellerId) qs.set('sellerId', String(params.sellerId));
    return request<Order[]>(`/orders?${qs.toString()}`);
  },

  createOrder: (payload: { buyerId: number; productId: number; quantity: number; notes: string }) =>
    request<{ order: Order; tcpNotified: boolean }>('/orders', { method: 'POST', body: JSON.stringify(payload) }),

  updateOrderStatus: (orderId: number, status: OrderStatus) =>
    request<{ updated: boolean; tcpNotified: boolean }>('/orders', { method: 'PATCH', body: JSON.stringify({ orderId, status }) }),

  getNotifications: (userId: number) =>
    request<AppNotification[]>(`/notifications?userId=${userId}`),

  markNotificationRead: (id: number) =>
    request<{ read: boolean }>(`/notifications?id=${id}`, { method: 'PATCH' }),

  getUsers: () => request<User[]>('/users'),

  toggleUserActive: (userId: number, active: boolean) =>
    request<{ updated: boolean }>('/users', { method: 'PATCH', body: JSON.stringify({ userId, active }) }),

  getReportSummary: () => request<ReportSummary>('/reports'),
  reportCsvUrl: () => `${API_BASE}/reports?format=csv`,
};