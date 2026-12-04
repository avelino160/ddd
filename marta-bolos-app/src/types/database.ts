export interface ProductVariation {
  label: string;
  price_mt: number;
}

export interface ProductAdditionalOption {
  label: string;
  price_mt: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  is_personalized: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  price_mt: number | null;
  main_image_url: string;
  gallery_urls: string[];
  variations: ProductVariation[];
  additional_options: ProductAdditionalOption[];
  product_type: 'regular' | 'personalized';
  is_available: boolean;
  is_hidden: boolean;
  is_featured: boolean;
  whatsapp_override: string | null;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  badge_text: string;
  cta_text: string;
  destination_url: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  sort_order: number;
}

export interface StoreSettings {
  id: number;
  business_name: string;
  logo_url: string;
  description: string;
  phone: string;
  whatsapp_main: string;
  whatsapp_personalized: string;
  whatsapp_default_message: string;
  delivery_enabled: boolean;
  collection_enabled: boolean;
  delivery_fee_mt: number;
  delivery_instructions: string;
  collection_instructions: string;
  opening_hours: string;
  store_location: string;
  instagram_url: string;
  facebook_url: string;
  footer_text: string;
}

export type OrderStatus =
  | 'Novo pedido'
  | 'Em confirmação'
  | 'Confirmado'
  | 'Em preparação'
  | 'Pronto'
  | 'Saiu para entrega'
  | 'Concluído'
  | 'Cancelado';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  variation_label: string | null;
  additional_options: ProductAdditionalOption[];
  quantity: number;
  unit_price_mt: number;
  line_total_mt: number;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_method: 'delivery' | 'collection';
  delivery_address: string;
  neighborhood: string;
  delivery_notes: string;
  payment_method_id: string | null;
  payment_method_name: string;
  subtotal_mt: number;
  delivery_fee_mt: number;
  total_mt: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface CartItem {
  key: string;
  product_id: string;
  name: string;
  slug: string;
  image_url: string;
  unit_price_mt: number;
  quantity: number;
  variation_label?: string;
  additional_options: ProductAdditionalOption[];
  whatsapp_override?: string | null;
}
