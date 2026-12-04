-- ============================================================================
-- MARTA BOLOS — SUPABASE POSTGRESQL SCHEMA, RLS, STORAGE & RPC
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ADMIN USERS (No public signup; created via controlled setup)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Helper function to check admin authorization
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE id = auth.uid() AND is_active = true
  );
$$;

-- 2. CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_personalized BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. PRODUCTS
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  price_mt NUMERIC(10, 2),
  main_image_url TEXT NOT NULL DEFAULT '',
  gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  variations JSONB NOT NULL DEFAULT '[]'::jsonb,
  additional_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  product_type TEXT NOT NULL DEFAULT 'regular' CHECK (product_type IN ('regular', 'personalized')),
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  whatsapp_override TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. BANNERS
CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  badge_text TEXT NOT NULL DEFAULT '',
  cta_text TEXT NOT NULL DEFAULT '',
  destination_url TEXT NOT NULL DEFAULT '#destaques',
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. PAYMENT METHODS
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. STORE SETTINGS
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'Marta Bolos',
  logo_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp_main TEXT NOT NULL DEFAULT '258840000000',
  whatsapp_personalized TEXT NOT NULL DEFAULT '258840000000',
  whatsapp_default_message TEXT NOT NULL DEFAULT 'Olá! Gostaria de fazer uma encomenda de um bolo personalizado. Podem ajudar-me com os detalhes, tamanho, decoração e orçamento?',
  delivery_enabled BOOLEAN NOT NULL DEFAULT true,
  collection_enabled BOOLEAN NOT NULL DEFAULT true,
  delivery_fee_mt NUMERIC(10, 2) NOT NULL DEFAULT 150,
  delivery_instructions TEXT NOT NULL DEFAULT '',
  collection_instructions TEXT NOT NULL DEFAULT '',
  opening_hours TEXT NOT NULL DEFAULT '',
  store_location TEXT NOT NULL DEFAULT 'Matola, Tsalala',
  instagram_url TEXT NOT NULL DEFAULT '',
  facebook_url TEXT NOT NULL DEFAULT '',
  footer_text TEXT NOT NULL DEFAULT 'Marta Bolos — Confeitaria Artesanal em Moçambique.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. ORDERS & ORDER ITEMS
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1;

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  delivery_method TEXT NOT NULL CHECK (delivery_method IN ('delivery', 'collection')),
  delivery_address TEXT NOT NULL DEFAULT '',
  neighborhood TEXT NOT NULL DEFAULT '',
  delivery_notes TEXT NOT NULL DEFAULT '',
  payment_method_id UUID REFERENCES public.payment_methods(id) ON DELETE SET NULL,
  payment_method_name TEXT NOT NULL,
  subtotal_mt NUMERIC(10, 2) NOT NULL,
  delivery_fee_mt NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_mt NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Novo pedido' CHECK (
    status IN (
      'Novo pedido', 'Em confirmação', 'Confirmado',
      'Em preparação', 'Pronto', 'Saiu para entrega',
      'Concluído', 'Cancelado'
    )
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variation_label TEXT,
  additional_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_mt NUMERIC(10, 2) NOT NULL,
  line_total_mt NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_available ON public.products(is_available, is_hidden);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read policies (published catalog only)
CREATE POLICY "Public read active categories" ON public.categories FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Public read available products" ON public.products FOR SELECT USING ((is_available = true AND is_hidden = false) OR public.is_admin());
CREATE POLICY "Public read product images" ON public.product_images FOR SELECT USING (true);
CREATE POLICY "Public read active banners" ON public.banners FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Public read active payment methods" ON public.payment_methods FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Public read store settings" ON public.store_settings FOR SELECT USING (true);

-- Admin full access policies
CREATE POLICY "Admin manage categories" ON public.categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manage products" ON public.products FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manage product images" ON public.product_images FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manage banners" ON public.banners FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manage payment methods" ON public.payment_methods FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin manage store settings" ON public.store_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin read admin_users" ON public.admin_users FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin read/update orders" ON public.orders FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin update orders" ON public.orders FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin read order_items" ON public.order_items FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin manage order_status_history" ON public.order_status_history FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admin read audit logs" ON public.admin_audit_logs FOR SELECT USING (public.is_admin());

-- ============================================================================
-- SECURE ORDER CREATION RPC (Server-side price & availability validation)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_order_secure(
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_delivery_method TEXT,
  p_delivery_address TEXT,
  p_neighborhood TEXT,
  p_delivery_notes TEXT,
  p_payment_method_id UUID,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order_id UUID;
  v_order_number TEXT;
  v_seq BIGINT;
  v_subtotal NUMERIC(10, 2) := 0;
  v_delivery_fee NUMERIC(10, 2) := 0;
  v_total NUMERIC(10, 2) := 0;
  v_payment_name TEXT;
  v_settings RECORD;
  v_item JSONB;
  v_product RECORD;
  v_unit_price NUMERIC(10, 2);
  v_line_total NUMERIC(10, 2);
  v_qty INTEGER;
  v_var_label TEXT;
BEGIN
  IF trim(coalesce(p_customer_name, '')) = '' OR trim(coalesce(p_customer_phone, '')) = '' THEN
    RAISE EXCEPTION 'Nome e telefone são obrigatórios.';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'O carrinho está vazio.';
  END IF;

  SELECT * INTO v_settings FROM public.store_settings WHERE id = 1;
  SELECT name INTO v_payment_name FROM public.payment_methods WHERE id = p_payment_method_id AND is_active = true;
  IF v_payment_name IS NULL THEN
    RAISE EXCEPTION 'Método de pagamento inválido ou indisponível.';
  END IF;

  IF p_delivery_method = 'delivery' THEN
    IF NOT v_settings.delivery_enabled THEN
      RAISE EXCEPTION 'Entrega ao domicílio não está disponível.';
    END IF;
    v_delivery_fee := coalesce(v_settings.delivery_fee_mt, 0);
  ELSIF p_delivery_method = 'collection' THEN
    IF NOT v_settings.collection_enabled THEN
      RAISE EXCEPTION 'Levantamento na loja não está disponível.';
    END IF;
    v_delivery_fee := 0;
  ELSE
    RAISE EXCEPTION 'Método de entrega inválido.';
  END IF;

  v_seq := nextval('public.order_number_seq');
  v_order_number := 'MB-' || to_char(now(), 'YYYY') || '-' || lpad(v_seq::text, 5, '0');

  INSERT INTO public.orders (
    order_number, customer_name, customer_phone, delivery_method,
    delivery_address, neighborhood, delivery_notes,
    payment_method_id, payment_method_name,
    subtotal_mt, delivery_fee_mt, total_mt, status
  ) VALUES (
    v_order_number, trim(p_customer_name), trim(p_customer_phone), p_delivery_method,
    coalesce(p_delivery_address, ''), coalesce(p_neighborhood, ''), coalesce(p_delivery_notes, ''),
    p_payment_method_id, v_payment_name,
    0, v_delivery_fee, 0, 'Novo pedido'
  ) RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Quantidade inválida.';
    END IF;

    SELECT * INTO v_product FROM public.products
    WHERE id = (v_item->>'product_id')::uuid AND is_available = true AND is_hidden = false AND product_type = 'regular';

    IF v_product IS NULL THEN
      RAISE EXCEPTION 'Um dos produtos selecionados não está mais disponível.';
    END IF;

    v_unit_price := coalesce(v_product.price_mt, 0);
    v_var_label := v_item->>'variation_label';

    IF v_var_label IS NOT NULL AND v_var_label <> '' THEN
      SELECT (elem->>'price_mt')::numeric INTO v_unit_price
      FROM jsonb_array_elements(v_product.variations) elem
      WHERE elem->>'label' = v_var_label
      LIMIT 1;
      IF v_unit_price IS NULL THEN
        v_unit_price := coalesce(v_product.price_mt, 0);
      END IF;
    END IF;

    v_line_total := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, variation_label,
      additional_options, quantity, unit_price_mt, line_total_mt
    ) VALUES (
      v_order_id, v_product.id, v_product.name, v_var_label,
      coalesce(v_item->'additional_options', '[]'::jsonb), v_qty, v_unit_price, v_line_total
    );
  END LOOP;

  v_total := v_subtotal + v_delivery_fee;

  UPDATE public.orders
  SET subtotal_mt = v_subtotal, total_mt = v_total
  WHERE id = v_order_id;

  INSERT INTO public.order_status_history (order_id, old_status, new_status, note)
  VALUES (v_order_id, NULL, 'Novo pedido', 'Pedido criado pelo cliente');

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal_mt', v_subtotal,
    'delivery_fee_mt', v_delivery_fee,
    'total_mt', v_total
  );
END;
$$;
