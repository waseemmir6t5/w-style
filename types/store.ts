
import type { PaymentMethodCode, PaymentStatus } from "@/lib/payments";

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  sku: string;
  size: string;
  color: string;
  color_hex: string;
  stock_qty: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  url: string;
  alt_text: string | null;
  sort_order: number;
}

export interface Product {
  id: number;
  category_id: number | null;
  category_slug?: string | null;
  category_name?: string | null;

  slug: string;
  title: string;
  subtitle: string | null;
  description: string;

  fabric_info: string | null;
  care_info: string | null;

  price_pkr: number;
  compare_at_pkr: number | null;

  badge: string | null;
  is_featured: boolean;
  is_active: boolean;

  image_url: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface CartItem {
  variant_id: number;
  product_id: number;

  slug: string;
  title: string;

  sku: string;
  size: string;
  color: string;

  price_pkr: number;
  image_url: string;

  quantity: number;
  max_stock: number;
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled";

export interface OrderSummary {
  id: number;
  order_number: string;

  customer_name: string;
  phone?: string;
  email?: string | null;

  city: string;
  address?: string;

  subtotal_pkr: number;
  shipping_pkr: number;
  total_pkr: number;

  payment_method: PaymentMethodCode;
  payment_status: PaymentStatus;
  payment_reference?: string | null;
  payment_account_title_snapshot?: string | null;
  payment_account_identifier_snapshot?: string | null;
  payment_instructions_snapshot?: string | null;
  status: OrderStatus;
  created_at: string;
}
