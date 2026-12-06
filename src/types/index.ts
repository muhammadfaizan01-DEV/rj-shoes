export interface Category {
  id: number;
  name: string;
  urdu_name: string;
  slug: string;
  image_url: string;
  display_order: number;
  product_count?: number;
}

export interface Product {
  id: number;
  name: string;
  urdu_name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  category_id: number;
  category_name: string;
  category_urdu_name: string;
  category_slug: string;
  image_url: string;
  gallery: string[];
  sizes: string[];
  colors: string[];
  stock: number;
  badge: string;
  is_featured: boolean;
  is_active: boolean;
  rating: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  customer_name: string;
  city: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface CartItem {
  product_id: number;
  slug: string;
  name: string;
  urdu_name: string;
  price: number;
  image_url: string;
  size: string;
  color: string;
  quantity: number;
  max_stock: number;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  size: string;
  color: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  city: string;
  area: string;
  address: string;
  notes: string;
  payment_method: string;
  payment_status: 'unpaid' | 'paid';
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  discount_amount: number;
  coupon_code: string;
  total_amount: number;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Coupon {
  id: number;
  code: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  is_active: number | boolean;
  usage_count: number;
  created_at: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  is_read: number | boolean;
  created_at: string;
}

export interface StoreSettings {
  store_name: string;
  tagline: string;
  hero_subtitle: string;
  whatsapp_number: string;
  whatsapp_intl: string;
  delivery_fee_karachi: string;
  delivery_fee_nationwide: string;
  free_delivery_threshold: string;
  announcement_text: string;
  store_address: string;
  [key: string]: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AnalyticsData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    totalProducts: number;
    lowStockCount: number;
    unreadMessages: number;
  };
  statusBreakdown: Array<{ status: OrderStatus; count: number }>;
  lowStockItems: Array<{
    id: number;
    name: string;
    sku: string;
    stock: number;
    image_url: string;
    price: number;
  }>;
  recentOrders: Order[];
  topProducts: Array<{ product_name: string; units_sold: number; revenue: number }>;
}
