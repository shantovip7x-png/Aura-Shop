export type Language = 'bn' | 'en';

export type DeliveryZone = 'inside' | 'sub' | 'outside';

export type PaymentMethod = 'bKash' | 'Nagad' | 'COD';

export type PaymentStatus = 'Due' | 'Unverified' | 'Verified' | 'Paid';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled'
  | 'Rejected';

export interface CategoryItem {
  name: string;
  image: string;
}

export interface DeliveryRates {
  inside: number;
  sub: number;
  outside: number;
}

export interface SiteSettings {
  logoUrl: string;
  heroBanners: string[];
  categories: CategoryItem[];
  bkash: string;
  nagad: string;
  delivery: DeliveryRates;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  oldPrice: number | null;
  image: string;
  category: string;
  tag: string;
  order: number;
  active: boolean;
  code?: string;
  description?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Order {
  id: string;
  orderId: string;
  uid: string;
  name: string;
  district: string;
  thana: string;
  village: string;
  address: string;
  mobile: string;
  productName: string;
  productCode: string;
  unitPrice: number;
  quantity: number;
  deliveryCharge: number;
  total: number;
  zone: DeliveryZone;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  trx: string;
  size: string;
  status: OrderStatus;
  createdAt?: unknown;
}

export interface CustomerProfile {
  name: string;
  mobile: string;
  completedCount: number;
}

export type CartMap = Record<string, number>;
