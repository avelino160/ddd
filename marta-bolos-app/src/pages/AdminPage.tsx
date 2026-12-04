import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Package,
  Pencil,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
  Trash2,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  adminDeleteBanner,
  adminDeleteCategory,
  adminDeleteProduct,
  adminFetchAll,
  adminSavePaymentMethods,
  adminSaveSettings,
  adminUpdateOrderStatus,
  adminUpsertBanner,
  adminUpsertCategory,
  adminUpsertProduct,
  formatMt,
} from '../services/catalogService';
import { SEED_SETTINGS } from '../data/seedData';
import type {
  Banner,
  Category,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  StoreSettings,
} from '../types/database';

const ORDER_STATUSES: OrderStatus[] = [
  'Novo pedido',
  'Em confirmação',
  'Confirmado',
  'Em preparação',
  'Pronto',
  'Saiu para entrega',
  'Concluído',
  'Cancelado',
];

type Tab = 'overview' | 'products' | 'orders' | 'categories' | 'settings';

export const AdminPage: React.FC = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);

  // New product form
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdCat, setNewProdCat] = useState('');
  const [newProdNewCat, setNewProdNewCat] = useState('');
  const [newProdImage, setNewProdImage] = useState('');

  // New category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatImage, setNewCatImage] = useState('');

  // New banner form
  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('');
  const [newBannerImage, setNewBannerImage] = useState('');

  // Editing states
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

  const handleImageUpload = (file: File | undefined, onDone: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onDone(reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) setAuthenticated(true);
      });
    } else if (sessionStorage.getItem('mb_admin_demo') === '1') {
      setAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    adminFetchAll().then((data) => {
      setProducts(data.products);
      setCategories(data.categories);
      setBanners(data.banners);
      setPaymentMethods(data.paymentMethods);
      setSettings(data.settings);
      setOrders(data.orders);
      if (data.categories.length > 0 && !newProdCat) {
        setNewProdCat(data.categories[0].id);
      }
    });
  }, [authenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setAuthError('Credenciais inválidas. Verifique o email e a palavra-passe.');
        return;
      }
      setAuthenticated(true);
    } else {
      if (!email.trim() || !password.trim()) {
        setAuthError('Informe email e palavra-passe.');
        return;
      }
      sessionStorage.setItem('mb_admin_demo', '1');
      setAuthenticated(true);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      sessionStorage.removeItem('mb_admin_demo');
    }
    setAuthenticated(false);
  };

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md space-y-5 rounded-3xl bg-card p-6 shadow-md sm:p-8"
        >
          <div className="text-center">
            <h1 className="font-display text-2xl font-bold text-primary">Marta Bolos</h1>
            <p className="mt-1 text-xs text-muted-foreground">Área Administrativa</p>
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-2xl bg-accent/60 p-3 text-xs text-foreground">
              Modo local ativo. Configure <code>VITE_SUPABASE_URL</code> e{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> para autenticação Supabase em produção.
            </div>
          )}

          {authError && (
            <div className="rounded-2xl bg-red-50 p-3 text-xs text-red-700">{authError}</div>
          )}

          <div className="space-y-3">
            <input
              type="email"
              required
              placeholder="Email do administrador"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Palavra-passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-2xl border border-border bg-background py-2.5 pl-4 pr-11 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Ocultar palavra-passe' : 'Ver palavra-passe'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground hover:bg-secondary"
          >
            Entrar no Painel
          </button>

          <Link to="/" className="block text-center text-xs font-semibold text-primary hover:underline">
            Voltar à loja
          </Link>
        </form>
      </div>
    );
  }

  const toggleProductAvailability = async (id: string) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const updatedItem = { ...target, is_available: !target.is_available };
    setProducts(products.map((p) => (p.id === id ? updatedItem : p)));
    await adminUpsertProduct(updatedItem);
  };

  const deleteProduct = async (id: string) => {
    if (!confirm('Tem certeza que deseja eliminar este produto?')) return;
    setProducts(products.filter((p) => p.id !== id));
    await adminDeleteProduct(id);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    let categoryId = newProdCat;
    if (newProdCat === '__new__' && newProdNewCat.trim()) {
      const catSlug = newProdNewCat
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const createdCat: Category = {
        id: crypto.randomUUID(),
        name: newProdNewCat.trim(),
        slug: `${catSlug}-${Date.now().toString().slice(-4)}`,
        image_url: newProdImage || '/pics/cake-chocolate-BdXXhkic.jpg',
        sort_order: categories.length + 1,
        is_active: true,
        is_personalized: false,
      };
      setCategories([...categories, createdCat]);
      await adminUpsertCategory(createdCat);
      categoryId = createdCat.id;
    }

    const slug = newProdName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const imgUrl = newProdImage || '/pics/cake-chocolate-BdXXhkic.jpg';
    const priceNum = Number(newProdPrice) || 0;
    const newProd: Product = {
      id: crypto.randomUUID(),
      category_id: categoryId || categories[0]?.id || '',
      name: newProdName.trim(),
      slug: `${slug}-${Date.now().toString().slice(-4)}`,
      description: newProdDesc.trim() || 'Bolo artesanal feito na hora.',
      price_mt: priceNum,
      main_image_url: imgUrl,
      gallery_urls: [imgUrl],
      variations: [],
      additional_options: [],
      product_type: 'regular',
      is_available: true,
      is_hidden: false,
      is_featured: true,
      whatsapp_override: null,
      sort_order: products.length + 1,
    };
    setProducts([newProd, ...products]);
    await adminUpsertProduct(newProd);
    setNewProdName('');
    setNewProdPrice('');
    setNewProdDesc('');
    setNewProdNewCat('');
    setNewProdImage('');
  };

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    await adminUpdateOrderStatus(orderId, status);
  };

  const totalSales = orders
    .filter((o) => o.status !== 'Cancelado')
    .reduce((sum, o) => sum + o.total_mt, 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary px-4 py-4 text-primary-foreground shadow-sm sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold">Marta Bolos — Admin</h1>
            <p className="text-xs text-primary-foreground/75">Gestão de Catálogo &amp; Encomendas</p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-xs font-semibold hover:underline">
              Ver Loja
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-semibold hover:bg-secondary/80"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        <nav className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
            { id: 'products', label: 'Produtos', icon: Package },
            { id: 'orders', label: 'Pedidos', icon: ShoppingCart },
            { id: 'categories', label: 'Categorias & Banners', icon: Tag },
            { id: 'settings', label: 'Configurações', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as Tab)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-foreground hover:bg-accent'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-3xl bg-card p-5 shadow-xs">
                <p className="text-xs text-muted-foreground">Total de Pedidos</p>
                <p className="mt-1 font-display text-2xl font-bold text-primary">{orders.length}</p>
              </div>
              <div className="rounded-3xl bg-card p-5 shadow-xs">
                <p className="text-xs text-muted-foreground">Total em Vendas</p>
                <p className="mt-1 font-display text-2xl font-bold text-primary">{formatMt(totalSales)}</p>
              </div>
              <div className="rounded-3xl bg-card p-5 shadow-xs">
                <p className="text-xs text-muted-foreground">Produtos Disponíveis</p>
                <p className="mt-1 font-display text-2xl font-bold text-primary">
                  {products.filter((p) => p.is_available).length}
                </p>
              </div>
              <div className="rounded-3xl bg-card p-5 shadow-xs">
                <p className="text-xs text-muted-foreground">Indisponíveis</p>
                <p className="mt-1 font-display text-2xl font-bold text-secondary">
                  {products.filter((p) => !p.is_available).length}
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-card p-5 shadow-xs">
              <h2 className="font-display text-lg font-bold text-foreground mb-3">Pedidos Recentes</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum pedido registado ainda.</p>
              ) : (
                <div className="space-y-2">
                  {orders.slice(0, 5).map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border px-4 py-3 text-sm"
                    >
                      <div>
                        <span className="font-bold text-primary">{o.order_number}</span> — {o.customer_name}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold">{formatMt(o.total_mt)}</span>
                        <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold">
                          {o.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-6">
            <form onSubmit={handleAddProduct} className="rounded-3xl bg-card p-5 shadow-xs space-y-3">
              <h2 className="font-display text-lg font-bold text-foreground">Adicionar Novo Bolo</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Nome do bolo"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="rounded-2xl border border-border bg-background px-4 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  placeholder="Preço"
                  value={newProdPrice}
                  onChange={(e) => setNewProdPrice(e.target.value)}
                  className="rounded-2xl border border-border bg-background px-4 py-2 text-sm"
                />
                <select
                  value={newProdCat}
                  onChange={(e) => setNewProdCat(e.target.value)}
                  className="rounded-2xl border border-border bg-background px-4 py-2 text-sm"
                >
                  <option value="" disabled>
                    Selecionar categorias existentes
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="__new__">+ Criar categoria</option>
                </select>
              </div>
              {newProdCat === '__new__' && (
                <input
                  type="text"
                  required
                  placeholder="Nome da nova categoria"
                  value={newProdNewCat}
                  onChange={(e) => setNewProdNewCat(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2 text-sm"
                />
              )}
              <input
                type="text"
                placeholder="Descrição curta"
                value={newProdDesc}
                onChange={(e) => setNewProdDesc(e.target.value)}
                className="w-full rounded-2xl border border-border bg-background px-4 py-2 text-sm"
              />
              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer rounded-2xl border border-border bg-background px-4 py-2 text-xs font-semibold hover:bg-accent">
                  Adicionar imagem
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], setNewProdImage)}
                  />
                </label>
                {newProdImage && (
                  <img src={newProdImage} alt="Pré-visualização" className="h-12 w-12 rounded-xl object-cover" />
                )}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-secondary"
              >
                <Plus className="h-4 w-4" />
                Adicionar Produto
              </button>
            </form>

            <div className="space-y-3">
              {products.map((p) => (
                <div key={p.id} className="rounded-3xl bg-card p-4 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img src={p.main_image_url} alt={p.name} className="h-14 w-14 rounded-2xl object-cover" />
                      <div>
                        <p className="font-display font-semibold text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.price_mt != null ? formatMt(p.price_mt) : 'Personalizado'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleProductAvailability(p.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                          p.is_available
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {p.is_available ? 'DISPONÍVEL' : 'INDISPONÍVEL'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProduct(editingProduct?.id === p.id ? null : p)}
                        className="p-2 text-muted-foreground hover:text-primary"
                        aria-label="Editar produto"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(p.id)}
                        className="p-2 text-muted-foreground hover:text-red-600"
                        aria-label="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {editingProduct?.id === p.id && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setProducts(products.map((x) => (x.id === editingProduct.id ? editingProduct : x)));
                        await adminUpsertProduct(editingProduct);
                        setEditingProduct(null);
                      }}
                      className="grid grid-cols-1 gap-2.5 border-t border-border pt-3 sm:grid-cols-2"
                    >
                      <input
                        type="text"
                        required
                        value={editingProduct.name}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        placeholder="Nome do bolo"
                        className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                      <input
                        type="number"
                        value={editingProduct.price_mt ?? ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            price_mt: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        placeholder="Preço"
                        className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={editingProduct.description}
                        onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                        placeholder="Descrição"
                        className="rounded-xl border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
                      />
                      <div className="flex items-center gap-2 sm:col-span-2">
                        <label className="cursor-pointer rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-accent">
                          Alterar imagem
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleImageUpload(e.target.files?.[0], (url) =>
                                setEditingProduct({ ...editingProduct, main_image_url: url, gallery_urls: [url] })
                              )
                            }
                          />
                        </label>
                        <button
                          type="submit"
                          className="ml-auto rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-secondary"
                        >
                          Guardar
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground">
                Nenhum pedido encontrado.
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="rounded-3xl bg-card p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-display text-lg font-bold text-primary">{o.order_number}</span>
                      <p className="text-xs text-muted-foreground">
                        {o.customer_name} · {o.customer_phone} · {o.payment_method_name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground">{formatMt(o.total_mt)}</span>
                      <select
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                        className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'categories' && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-card p-5 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-bold">Categorias ({categories.length})</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newCatName.trim()) return;
                  const slug = newCatName
                    .toLowerCase()
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '');
                  const newCat: Category = {
                    id: crypto.randomUUID(),
                    name: newCatName.trim(),
                    slug: `${slug}-${Date.now().toString().slice(-4)}`,
                    image_url: newCatImage || '/pics/cake-chocolate-BdXXhkic.jpg',
                    sort_order: categories.length + 1,
                    is_active: true,
                    is_personalized: false,
                  };
                  const updated = [...categories, newCat];
                  setCategories(updated);
                  await adminUpsertCategory(newCat);
                  setNewCatName('');
                  setNewCatImage('');
                }}
                className="space-y-2.5 rounded-2xl bg-background p-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Nome da nova categoria"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm"
                />
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-accent">
                    Imagem da categoria
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0], setNewCatImage)}
                    />
                  </label>
                  {newCatImage && (
                    <img src={newCatImage} alt="" className="h-9 w-9 rounded-full object-cover" />
                  )}
                  <button
                    type="submit"
                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-secondary"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {categories.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-border p-3 text-sm space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img src={c.image_url} alt={c.name} className="h-9 w-9 shrink-0 rounded-full object-cover" />
                        <span className="truncate">{c.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            const updatedItem = { ...c, is_active: !c.is_active };
                            setCategories(categories.map((x) => (x.id === c.id ? updatedItem : x)));
                            await adminUpsertCategory(updatedItem);
                          }}
                          className="rounded-full bg-accent px-3 py-1 text-xs font-semibold"
                        >
                          {c.is_active ? 'Ativa' : 'Inativa'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategory(editingCategory?.id === c.id ? null : c)}
                          className="p-1.5 text-muted-foreground hover:text-primary"
                          aria-label="Editar categoria"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setCategories(categories.filter((x) => x.id !== c.id));
                            await adminDeleteCategory(c.id);
                          }}
                          className="p-1.5 text-muted-foreground hover:text-red-600"
                          aria-label="Remover categoria"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {editingCategory?.id === c.id && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setCategories(categories.map((x) => (x.id === editingCategory.id ? editingCategory : x)));
                          await adminUpsertCategory(editingCategory);
                          setEditingCategory(null);
                        }}
                        className="flex flex-wrap items-center gap-2 border-t border-border pt-2"
                      >
                        <input
                          type="text"
                          required
                          value={editingCategory.name}
                          onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                          className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
                        />
                        <label className="cursor-pointer rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-semibold">
                          Imagem
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleImageUpload(e.target.files?.[0], (url) =>
                                setEditingCategory({ ...editingCategory, image_url: url })
                              )
                            }
                          />
                        </label>
                        <button
                          type="submit"
                          className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                        >
                          Guardar
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-card p-5 shadow-xs space-y-4">
              <h2 className="font-display text-lg font-bold">Banners ({banners.length})</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newBannerTitle.trim()) return;
                  const newB: Banner = {
                    id: crypto.randomUUID(),
                    title: newBannerTitle.trim(),
                    subtitle: newBannerSubtitle.trim(),
                    badge_text: '',
                    cta_text: 'Ver Menu',
                    destination_url: '#destaques',
                    image_url: newBannerImage || '/pics/cake-chocolate-BdXXhkic.jpg',
                    sort_order: banners.length + 1,
                    is_active: true,
                  };
                  const updated = [...banners, newB];
                  setBanners(updated);
                  await adminUpsertBanner(newB);
                  setNewBannerTitle('');
                  setNewBannerSubtitle('');
                  setNewBannerImage('');
                }}
                className="space-y-2.5 rounded-2xl bg-background p-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Título do banner"
                  value={newBannerTitle}
                  onChange={(e) => setNewBannerTitle(e.target.value)}
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Subtítulo (opcional)"
                  value={newBannerSubtitle}
                  onChange={(e) => setNewBannerSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm"
                />
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-accent">
                    Imagem do banner
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0], setNewBannerImage)}
                    />
                  </label>
                  {newBannerImage && (
                    <img src={newBannerImage} alt="" className="h-9 w-9 rounded-xl object-cover" />
                  )}
                  <button
                    type="submit"
                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-secondary"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {banners.map((b) => (
                  <div key={b.id} className="rounded-2xl border border-border p-3 text-sm space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img src={b.image_url} alt={b.title} className="h-9 w-9 shrink-0 rounded-xl object-cover" />
                        <span className="truncate">{b.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            const updatedItem = { ...b, is_active: !b.is_active };
                            setBanners(banners.map((x) => (x.id === b.id ? updatedItem : x)));
                            await adminUpsertBanner(updatedItem);
                          }}
                          className="rounded-full bg-accent px-3 py-1 text-xs font-semibold"
                        >
                          {b.is_active ? 'Ativo' : 'Inativo'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBanner(editingBanner?.id === b.id ? null : b)}
                          className="p-1.5 text-muted-foreground hover:text-primary"
                          aria-label="Editar banner"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setBanners(banners.filter((x) => x.id !== b.id));
                            await adminDeleteBanner(b.id);
                          }}
                          className="p-1.5 text-muted-foreground hover:text-red-600"
                          aria-label="Remover banner"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {editingBanner?.id === b.id && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setBanners(banners.map((x) => (x.id === editingBanner.id ? editingBanner : x)));
                          await adminUpsertBanner(editingBanner);
                          setEditingBanner(null);
                        }}
                        className="space-y-2 border-t border-border pt-2"
                      >
                        <input
                          type="text"
                          required
                          value={editingBanner.title}
                          onChange={(e) => setEditingBanner({ ...editingBanner, title: e.target.value })}
                          placeholder="Título"
                          className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={editingBanner.subtitle}
                          onChange={(e) => setEditingBanner({ ...editingBanner, subtitle: e.target.value })}
                          placeholder="Subtítulo"
                          className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-semibold">
                            Imagem
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleImageUpload(e.target.files?.[0], (url) =>
                                  setEditingBanner({ ...editingBanner, image_url: url })
                                )
                              }
                            />
                          </label>
                          <button
                            type="submit"
                            className="ml-auto rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                          >
                            Guardar
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await adminSaveSettings(settings);
              await adminSavePaymentMethods(paymentMethods);
              alert('Configurações guardadas com sucesso!');
            }}
            className="rounded-3xl bg-card p-6 shadow-xs space-y-4 max-w-2xl"
          >
            <h2 className="font-display text-lg font-bold">Configurações Gerais &amp; WhatsApp</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold">
                <span>Nome do Negócio</span>
                <input
                  type="text"
                  value={settings.business_name}
                  onChange={(e) => setSettings({ ...settings, business_name: e.target.value })}
                  className="w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>WhatsApp Principal (com código 258)</span>
                <input
                  type="text"
                  value={settings.whatsapp_main}
                  onChange={(e) => setSettings({ ...settings, whatsapp_main: e.target.value })}
                  className="w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>WhatsApp Personalizados</span>
                <input
                  type="text"
                  value={settings.whatsapp_personalized}
                  onChange={(e) => setSettings({ ...settings, whatsapp_personalized: e.target.value })}
                  className="w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                <span>Taxa de Entrega (MT)</span>
                <input
                  type="number"
                  value={settings.delivery_fee_mt}
                  onChange={(e) => setSettings({ ...settings, delivery_fee_mt: Number(e.target.value) })}
                  className="w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm font-normal"
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-secondary"
            >
              Guardar Configurações
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
