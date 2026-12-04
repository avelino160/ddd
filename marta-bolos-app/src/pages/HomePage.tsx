import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, Plus } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useCart } from '../context/CartContext';
import { fetchPublicCatalog, formatMt } from '../services/catalogService';
import { SEED_SETTINGS } from '../data/seedData';
import type { Banner, Category, Product, StoreSettings } from '../types/database';

export const HomePage: React.FC = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [activeBanner, setActiveBanner] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPublicCatalog()
      .then((data) => {
        setBanners(data.banners);
        setCategories(data.categories);
        setProducts(data.products);
        setSettings(data.settings);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveBanner((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const regularProducts = products.filter((p) => p.product_type === 'regular');
  const personalizedProducts = products.filter((p) => p.product_type === 'personalized');

  const filteredProducts = regularProducts.filter((p) => {
    const matchesCat = !selectedCategory || p.category_id === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const currentBanner = banners[activeBanner];

  const getWhatsAppPersonalizedUrl = (productName: string, override?: string | null) => {
    const phone = (override || settings.whatsapp_personalized || settings.whatsapp_main).replace(/\D/g, '');
    const msg = `${settings.whatsapp_default_message}\n\nReferência: ${productName}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <Layout settings={settings} showSearch searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      {loading ? (
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-3xl bg-accent/60" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 animate-pulse rounded-3xl bg-card" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {currentBanner && (
            <section aria-label="Ofertas especiais" className="space-y-3">
              <div className="flex items-center justify-center">
                <h2 className="font-display text-xl font-semibold text-foreground sm:text-2xl text-center">
                  Ofertas Especiais
                </h2>
              </div>
              <div className="relative overflow-hidden rounded-3xl bg-accent/65 p-5 shadow-sm transition-all sm:p-7">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:gap-8">
                  <div className="min-w-0 space-y-2.5">
                    {currentBanner.badge_text && (
                      <span className="inline-block rounded-full bg-card px-3 py-1 text-xs font-medium text-primary shadow-xs">
                        {currentBanner.badge_text}
                      </span>
                    )}
                    <h3 className="font-display text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                      {currentBanner.title}
                    </h3>
                    <p className="line-clamp-2 text-sm text-muted-foreground sm:text-base">
                      {currentBanner.subtitle}
                    </p>
                    {currentBanner.cta_text && (
                      <div className="pt-1">
                        <a
                          href={currentBanner.destination_url || '#destaques'}
                          className="inline-flex items-center rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-transform hover:scale-[1.02] hover:bg-secondary sm:text-sm"
                        >
                          {currentBanner.cta_text}
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-card shadow-md sm:h-40 sm:w-40">
                    <img
                      src={currentBanner.image_url}
                      alt={currentBanner.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
              {banners.length > 1 && (
                <div className="flex justify-center gap-2">
                  {banners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setActiveBanner(idx)}
                      aria-label={`Ver banner ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeBanner ? 'w-6 bg-primary' : 'w-2 bg-primary/25 hover:bg-primary/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          <section aria-label="Categorias" className="space-y-3">
            <div className="relative flex items-center justify-center">
              <h2 className="font-display text-xl font-semibold text-foreground sm:text-2xl text-center">
                Categorias
              </h2>
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="absolute right-0 text-xs font-semibold text-primary hover:underline"
                >
                  Limpar filtro
                </button>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-4 pb-2">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      if (cat.is_personalized) {
                        document.getElementById('personalizados')?.scrollIntoView({ behavior: 'smooth' });
                      } else {
                        setSelectedCategory(isSelected ? null : cat.id);
                      }
                    }}
                    className="group flex shrink-0 flex-col items-center gap-2 text-center"
                  >
                    <div
                      className={`h-16 w-16 overflow-hidden rounded-full border-2 p-0.5 transition-all sm:h-20 sm:w-20 ${
                        isSelected ? 'border-primary scale-105' : 'border-transparent group-hover:border-primary/40'
                      }`}
                    >
                      <img
                        src={cat.image_url}
                        alt={cat.name}
                        loading="lazy"
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>
                    <span
                      className={`max-w-[84px] truncate text-xs font-medium sm:text-sm ${
                        isSelected ? 'text-primary font-bold' : 'text-foreground'
                      }`}
                    >
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section id="destaques" aria-label="Produtos em Destaque" className="space-y-4">
            <div className="relative flex items-center justify-center">
              <h2 className="font-display text-xl font-semibold text-foreground sm:text-2xl text-center">
                Produtos em Destaque
              </h2>
              <Link to="/explorar" className="absolute right-0 text-xs font-semibold text-primary hover:underline sm:text-sm">
                Ver todos
              </Link>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-xs">
                Nenhum bolo encontrado para a sua pesquisa.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5">
                {filteredProducts.map((product) => (
                  <article
                    key={product.id}
                    className="group flex flex-col overflow-hidden rounded-3xl bg-card p-2.5 shadow-xs transition-shadow hover:shadow-md sm:p-3.5"
                  >
                    <Link
                      to={`/produto/${product.slug}`}
                      className="relative aspect-square w-full overflow-hidden rounded-2xl bg-muted"
                    >
                      <img
                        src={product.main_image_url}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-card/90 px-2.5 py-0.5 text-[10px] font-semibold text-primary backdrop-blur-xs">
                        Disponível
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between pt-3">
                      <div>
                        <Link
                          to={`/produto/${product.slug}`}
                          className="line-clamp-1 font-display text-base font-semibold text-foreground hover:text-primary sm:text-lg"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {product.description}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-primary sm:text-base">
                          {product.price_mt != null ? formatMt(product.price_mt) : 'Sob consulta'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            addItem(
                              product,
                              1,
                              product.variations[0]?.label,
                              product.variations[0]?.price_mt ?? product.price_mt ?? 0
                            );
                            navigate('/carrinho');
                          }}
                          aria-label={`Adicionar ${product.name} ao carrinho`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs transition-transform hover:scale-105 hover:bg-secondary"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section
            id="personalizados"
            aria-label="Bolos Personalizados"
            className="space-y-4 rounded-3xl bg-accent/55 p-5 sm:p-7"
          >
            <div className="space-y-1 text-center">
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                BOLOS PERSONALIZADOS
              </h2>
              <p className="mx-auto max-w-xl text-sm text-muted-foreground">
                Casamentos, aniversários e eventos especiais. Fale connosco no WhatsApp para definir tamanho, decoração e orçamento.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-4">
              {personalizedProducts.map((cake) => (
                <article
                  key={cake.id}
                  className="flex w-full max-w-md flex-col overflow-hidden rounded-3xl bg-card shadow-xs"
                >
                  <div className="aspect-square w-full shrink-0">
                    <img
                      src={cake.main_image_url}
                      alt={cake.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4 text-center">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-foreground">{cake.name}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{cake.description}</p>
                    </div>
                    <div className="mt-4">
                      <a
                        href={getWhatsAppPersonalizedUrl(cake.name, cake.whatsapp_override)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-secondary sm:text-sm"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Falar com o vendedor
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </Layout>
  );
};
