export type UserRole = 'ADMIN' | 'SELLER' | 'BUYER';
export type OrderStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export interface User {
  userId: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  location: string;
  active: boolean;
}

export interface Category {
  categoryId: number;
  categoryName: string;
  description: string;
}

export interface Product {
  productId: number;
  sellerId: number;
  sellerName: string;
  sellerPhone: string;
  categoryId: number;
  categoryName: string;
  productName: string;
  description: string;
  price: number;
  quantity: number;
  unit: string;
  location: string;
}

export interface Order {
  orderId: number;
  buyerId: number;
  buyerName: string;
  productId: number;
  productName: string;
  sellerId: number;
  quantity: number;
  totalPrice: number;
  status: OrderStatus;
  notes?: string;
  orderDate?: string;
}

export interface ReportSummary {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  totalOrderValue: number;
  ordersByStatus: Record<string, number>;
  generatedAt: string;
}

export interface AppNotification {
  notificationId: number;
  userId: number;
  orderId?: number;
  message: string;
  channel: string;
  read: boolean;
  createdAt?: string;
}