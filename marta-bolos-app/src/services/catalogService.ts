import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_PAYMENT_METHODS,
  SEED_PRODUCTS,
  SEED_SETTINGS,
} from '../data/seedData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Banner,
  CartItem,
  Category,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  StoreSettings,
} from '../types/database';

const LS_KEYS = {
  banners: 'mb_banners_v1',
  categories: 'mb_categories_v1',
  products: 'mb_products_v1',
  paymentMethods: 'mb_payment_methods_v1',
  settings: 'mb_settings_v1',
  orders: 'mb_orders_v1',
};

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export async function fetchPublicCatalog() {
  if (isSupabaseConfigured && supabase) {
    const [bannersRes, categoriesRes, productsRes, paymentsRes, settingsRes] = await Promise.all([
      supabase.from('banners').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('categories').select('*').eq('is_active', true).order('sort_order'),
      supabase
        .from('products')
        .select('*')
        .eq('is_available', true)
        .eq('is_hidden', false)
        .order('sort_order'),
      supabase.from('payment_methods').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('store_settings').select('*').eq('id', 1).single(),
    ]);

    const banners = (bannersRes.data as Banner[]) || [];
    const categories = (categoriesRes.data as Category[]) || [];
    const products = (productsRes.data as Product[]) || [];
    const paymentMethods = (paymentsRes.data as PaymentMethod[]) || [];

    return {
      banners: banners.length > 0 ? banners : SEED_BANNERS,
      categories: categories.length > 0 ? categories : SEED_CATEGORIES,
      products: products.length > 0 ? products : SEED_PRODUCTS,
      paymentMethods: paymentMethods.length > 0 ? paymentMethods : SEED_PAYMENT_METHODS,
      settings: (settingsRes.data as StoreSettings) || SEED_SETTINGS,
    };
  }

  return {
    banners: readLS<Banner[]>(LS_KEYS.banners, SEED_BANNERS).filter((b) => b.is_active).sort((a, b) => a.sort_order - b.sort_order),
    categories: readLS<Category[]>(LS_KEYS.categories, SEED_CATEGORIES).filter((c) => c.is_active).sort((a, b) => a.sort_order - b.sort_order),
    products: readLS<Product[]>(LS_KEYS.products, SEED_PRODUCTS)
      .filter((p) => p.is_available && !p.is_hidden)
      .sort((a, b) => a.sort_order - b.sort_order),
    paymentMethods: readLS<PaymentMethod[]>(LS_KEYS.paymentMethods, SEED_PAYMENT_METHODS)
      .filter((m) => m.is_active)
      .sort((a, b) => a.sort_order - b.sort_order),
    settings: readLS<StoreSettings>(LS_KEYS.settings, SEED_SETTINGS),
  };
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('slug', slug)
      .eq('is_available', true)
      .eq('is_hidden', false)
      .single();
    if (data) return data as Product;
    return SEED_PRODUCTS.find((p) => p.slug === slug && p.is_available && !p.is_hidden) || null;
  }
  const all = readLS<Product[]>(LS_KEYS.products, SEED_PRODUCTS);
  return all.find((p) => p.slug === slug && p.is_available && !p.is_hidden) || null;
}

export interface CreateOrderInput {
  customer_name: string;
  customer_phone: string;
  delivery_method: 'delivery' | 'collection';
  delivery_address: string;
  neighborhood: string;
  delivery_notes: string;
  payment_method_id: string;
  items: CartItem[];
}

export async function createOrder(input: CreateOrderInput): Promise<{
  order_number: string;
  subtotal_mt: number;
  delivery_fee_mt: number;
  total_mt: number;
  payment_method_name: string;
}> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('create_order_secure', {
      p_customer_name: input.customer_name,
      p_customer_phone: input.customer_phone,
      p_delivery_method: input.delivery_method,
      p_delivery_address: input.delivery_address,
      p_neighborhood: input.neighborhood,
      p_delivery_notes: input.delivery_notes,
      p_payment_method_id: input.payment_method_id,
      p_items: input.items.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
        variation_label: i.variation_label || null,
        additional_options: i.additional_options,
      })),
    });
    if (error) throw new Error(error.message);
    const payments = readLS<PaymentMethod[]>(LS_KEYS.paymentMethods, SEED_PAYMENT_METHODS);
    const pm = payments.find((p) => p.id === input.payment_method_id);
    return {
      order_number: data.order_number,
      subtotal_mt: Number(data.subtotal_mt),
      delivery_fee_mt: Number(data.delivery_fee_mt),
      total_mt: Number(data.total_mt),
      payment_method_name: pm?.name || 'Selecionado',
    };
  }

  // Local fallback with trusted price & availability validation
  const products = readLS<Product[]>(LS_KEYS.products, SEED_PRODUCTS);
  const settings = readLS<StoreSettings>(LS_KEYS.settings, SEED_SETTINGS);
  const payments = readLS<PaymentMethod[]>(LS_KEYS.paymentMethods, SEED_PAYMENT_METHODS);
  const pm = payments.find((p) => p.id === input.payment_method_id && p.is_active);
  if (!pm) throw new Error('Método de pagamento inválido.');

  let subtotal = 0;
  const orderItems = input.items.map((item) => {
    const prod = products.find((p) => p.id === item.product_id && p.is_available && !p.is_hidden);
    if (!prod) throw new Error(`O produto "${item.name}" não está mais disponível.`);
    let unitPrice = prod.price_mt ?? 0;
    if (item.variation_label) {
      const v = prod.variations.find((vr) => vr.label === item.variation_label);
      if (v) unitPrice = v.price_mt;
    }
    const extras = item.additional_options.reduce((s, o) => s + o.price_mt, 0);
    const finalUnit = unitPrice + extras;
    const lineTotal = finalUnit * item.quantity;
    subtotal += lineTotal;
    return {
      id: crypto.randomUUID(),
      order_id: '',
      product_id: prod.id,
      product_name: prod.name,
      variation_label: item.variation_label || null,
      additional_options: item.additional_options,
      quantity: item.quantity,
      unit_price_mt: finalUnit,
      line_total_mt: lineTotal,
    };
  });

  const deliveryFee = input.delivery_method === 'delivery' && settings.delivery_enabled ? settings.delivery_fee_mt : 0;
  const total = subtotal + deliveryFee;

  const existingOrders = readLS<Order[]>(LS_KEYS.orders, []);
  const nextSeq = existingOrders.length + 1;
  const year = new Date().getFullYear();
  const orderNumber = `MB-${year}-${String(nextSeq).padStart(5, '0')}`;
  const orderId = crypto.randomUUID();

  const newOrder: Order = {
    id: orderId,
    order_number: orderNumber,
    customer_name: input.customer_name.trim(),
    customer_phone: input.customer_phone.trim(),
    delivery_method: input.delivery_method,
    delivery_address: input.delivery_address.trim(),
    neighborhood: input.neighborhood.trim(),
    delivery_notes: input.delivery_notes.trim(),
    payment_method_id: pm.id,
    payment_method_name: pm.name,
    subtotal_mt: subtotal,
    delivery_fee_mt: deliveryFee,
    total_mt: total,
    status: 'Novo pedido',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: orderItems.map((oi) => ({ ...oi, order_id: orderId })),
  };

  writeLS(LS_KEYS.orders, [newOrder, ...existingOrders]);

  return {
    order_number: orderNumber,
    subtotal_mt: subtotal,
    delivery_fee_mt: deliveryFee,
    total_mt: total,
    payment_method_name: pm.name,
  };
}

export function formatMt(value: number): string {
  return `${value.toLocaleString('pt-MZ')} MT`;
}

export function buildWhatsAppOrderUrl(params: {
  whatsappNumber: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  items: CartItem[];
  deliveryMethod: 'delivery' | 'collection';
  address: string;
  neighborhood: string;
  notes: string;
  paymentMethodName: string;
  subtotalMt: number;
  deliveryFeeMt: number;
  totalMt: number;
}): string {
  const cleanPhone = params.whatsappNumber.replace(/\D/g, '');
  const lines: string[] = [
    'Olá, Marta Bolos! Gostaria de confirmar a seguinte encomenda.',
    '',
    `PEDIDO: ${params.orderNumber}`,
    '',
    'CLIENTE:',
    `Nome: ${params.customerName}`,
    `Telefone: ${params.customerPhone}`,
    '',
    'PRODUTOS:',
  ];

  params.items.forEach((item, idx) => {
    const varText = item.variation_label ? ` (${item.variation_label})` : '';
    lines.push(`${idx + 1}. ${item.name}${varText}`);
    lines.push(`Quantidade: ${item.quantity}`);
    lines.push(`Preço unitário: ${formatMt(item.unit_price_mt)}`);
    lines.push(`Subtotal: ${formatMt(item.unit_price_mt * item.quantity)}`);
    lines.push('');
  });

  lines.push('ENTREGA:');
  lines.push(`Método: ${params.deliveryMethod === 'delivery' ? 'Entrega ao domicílio' : 'Levantamento na loja'}`);
  if (params.deliveryMethod === 'delivery') {
    lines.push(`Localização: ${params.address}${params.neighborhood ? `, ${params.neighborhood}` : ''}`);
  }
  if (params.notes) {
    lines.push(`Observações: ${params.notes}`);
  }
  lines.push('');
  lines.push('PAGAMENTO:');
  lines.push(`Método: ${params.paymentMethodName}`);
  lines.push('');
  lines.push('RESUMO:');
  lines.push(`Subtotal: ${formatMt(params.subtotalMt)}`);
  if (params.deliveryMethod === 'delivery') {
    lines.push(`Entrega: ${formatMt(params.deliveryFeeMt)}`);
  }
  lines.push(`TOTAL: ${formatMt(params.totalMt)}`);
  lines.push('');
  lines.push('Aguardo a confirmação da encomenda. Obrigado!');

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

// ============================================================================
// ADMIN HELPERS (LocalStorage fallback + Supabase)
// ============================================================================
export async function adminFetchAll() {
  if (isSupabaseConfigured && supabase) {
    const [b, c, p, pm, s, o] = await Promise.all([
      supabase.from('banners').select('*').order('sort_order'),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('products').select('*').order('sort_order'),
      supabase.from('payment_methods').select('*').order('sort_order'),
      supabase.from('store_settings').select('*').eq('id', 1).single(),
      supabase.from('orders').select('*, items:order_items(*)').order('created_at', { ascending: false }),
    ]);
    const banners = (b.data as Banner[]) || [];
    const categories = (c.data as Category[]) || [];
    const products = (p.data as Product[]) || [];
    const paymentMethods = (pm.data as PaymentMethod[]) || [];
    return {
      banners: banners.length > 0 ? banners : SEED_BANNERS,
      categories: categories.length > 0 ? categories : SEED_CATEGORIES,
      products: products.length > 0 ? products : SEED_PRODUCTS,
      paymentMethods: paymentMethods.length > 0 ? paymentMethods : SEED_PAYMENT_METHODS,
      settings: (s.data as StoreSettings) || SEED_SETTINGS,
      orders: (o.data as Order[]) || [],
    };
  }
  return {
    banners: readLS<Banner[]>(LS_KEYS.banners, SEED_BANNERS),
    categories: readLS<Category[]>(LS_KEYS.categories, SEED_CATEGORIES),
    products: readLS<Product[]>(LS_KEYS.products, SEED_PRODUCTS),
    paymentMethods: readLS<PaymentMethod[]>(LS_KEYS.paymentMethods, SEED_PAYMENT_METHODS),
    settings: readLS<StoreSettings>(LS_KEYS.settings, SEED_SETTINGS),
    orders: readLS<Order[]>(LS_KEYS.orders, []),
  };
}

export async function adminSaveProducts(products: Product[]) {
  if (!isSupabaseConfigured) writeLS(LS_KEYS.products, products);
}

export async function adminUpsertProduct(product: Product) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('products').upsert(product);
    if (error) throw new Error(error.message);
    return;
  }
  const all = readLS<Product[]>(LS_KEYS.products, SEED_PRODUCTS);
  const exists = all.some((p) => p.id === product.id);
  writeLS(LS_KEYS.products, exists ? all.map((p) => (p.id === product.id ? product : p)) : [product, ...all]);
}

export async function adminDeleteProduct(id: string) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const all = readLS<Product[]>(LS_KEYS.products, SEED_PRODUCTS);
  writeLS(LS_KEYS.products, all.filter((p) => p.id !== id));
}

export async function adminSaveCategories(categories: Category[]) {
  if (!isSupabaseConfigured) writeLS(LS_KEYS.categories, categories);
}

export async function adminUpsertCategory(category: Category) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('categories').upsert(category);
    if (error) throw new Error(error.message);
    return;
  }
  const all = readLS<Category[]>(LS_KEYS.categories, SEED_CATEGORIES);
  const exists = all.some((c) => c.id === category.id);
  writeLS(LS_KEYS.categories, exists ? all.map((c) => (c.id === category.id ? category : c)) : [...all, category]);
}

export async function adminDeleteCategory(id: string) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const all = readLS<Category[]>(LS_KEYS.categories, SEED_CATEGORIES);
  writeLS(LS_KEYS.categories, all.filter((c) => c.id !== id));
}

export async function adminSaveBanners(banners: Banner[]) {
  if (!isSupabaseConfigured) writeLS(LS_KEYS.banners, banners);
}

export async function adminUpsertBanner(banner: Banner) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('banners').upsert(banner);
    if (error) throw new Error(error.message);
    return;
  }
  const all = readLS<Banner[]>(LS_KEYS.banners, SEED_BANNERS);
  const exists = all.some((b) => b.id === banner.id);
  writeLS(LS_KEYS.banners, exists ? all.map((b) => (b.id === banner.id ? banner : b)) : [...all, banner]);
}

export async function adminDeleteBanner(id: string) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('banners').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  const all = readLS<Banner[]>(LS_KEYS.banners, SEED_BANNERS);
  writeLS(LS_KEYS.banners, all.filter((b) => b.id !== id));
}

export async function adminSavePaymentMethods(methods: PaymentMethod[]) {
  if (!isSupabaseConfigured) writeLS(LS_KEYS.paymentMethods, methods);
}

export async function adminSaveSettings(settings: StoreSettings) {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('store_settings').update(settings).eq('id', 1);
    return;
  }
  writeLS(LS_KEYS.settings, settings);
}

export async function adminUpdateOrderStatus(orderId: string, newStatus: OrderStatus) {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('orders').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', orderId);
    return;
  }
  const orders = readLS<Order[]>(LS_KEYS.orders, []);
  writeLS(
    LS_KEYS.orders,
    orders.map((o) => (o.id === orderId ? { ...o, status: newStatus, updated_at: new Date().toISOString() } : o))
  );
}
