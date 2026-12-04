import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useCart } from '../context/CartContext';
import { SEED_SETTINGS } from '../data/seedData';
import { fetchProductBySlug, fetchPublicCatalog, formatMt } from '../services/catalogService';
import type { Product, ProductAdditionalOption, StoreSettings } from '../types/database';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [selectedVariationIdx, setSelectedVariationIdx] = useState(0);
  const [selectedExtras, setSelectedExtras] = useState<ProductAdditionalOption[]>([]);
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      slug ? fetchProductBySlug(slug) : Promise.resolve(null),
      fetchPublicCatalog(),
    ])
      .then(([prod, cat]) => {
        setProduct(prod);
        setSettings(cat.settings);
        if (prod) {
          setActiveImage(prod.main_image_url);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <Layout settings={settings}>
        <div className="h-96 animate-pulse rounded-3xl bg-card" />
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout settings={settings}>
        <div className="rounded-3xl bg-card p-8 text-center space-y-4">
          <p className="text-muted-foreground">Bolo não encontrado ou indisponível no momento.</p>
          <Link to="/" className="inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground">
            Voltar ao Menu
          </Link>
        </div>
      </Layout>
    );
  }

  const gallery = product.gallery_urls.length > 0 ? product.gallery_urls : [product.main_image_url];
  const currentVariation = product.variations[selectedVariationIdx];
  const basePrice = currentVariation ? currentVariation.price_mt : product.price_mt ?? 0;
  const extrasTotal = selectedExtras.reduce((s, o) => s + o.price_mt, 0);
  const unitPrice = basePrice + extrasTotal;

  const toggleExtra = (opt: ProductAdditionalOption) => {
    setSelectedExtras((prev) =>
      prev.some((e) => e.label === opt.label)
        ? prev.filter((e) => e.label !== opt.label)
        : [...prev, opt]
    );
  };

  return (
    <Layout settings={settings}>
      <div className="space-y-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Voltar ao menu
        </Link>

        <div className="grid grid-cols-1 gap-6 rounded-3xl bg-card p-4 shadow-xs sm:p-6 md:grid-cols-2">
          <div className="space-y-3">
            <div className="aspect-square overflow-hidden rounded-2xl bg-muted">
              <img src={activeImage} alt={product.name} className="h-full w-full object-cover" />
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${
                      activeImage === img ? 'border-primary' : 'border-transparent'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div>
                <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
                  Disponível
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
                  {product.name}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">{product.description}</p>
              </div>

              <p className="text-2xl font-bold text-primary">{formatMt(unitPrice)}</p>

              {product.variations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Tamanho / Variação
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variations.map((v, idx) => (
                      <button
                        key={v.label}
                        type="button"
                        onClick={() => setSelectedVariationIdx(idx)}
                        className={`rounded-2xl border px-4 py-2 text-xs font-semibold transition-colors ${
                          selectedVariationIdx === idx
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-foreground hover:bg-accent'
                        }`}
                      >
                        {v.label} — {formatMt(v.price_mt)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.additional_options.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Opções Adicionais
                  </p>
                  <div className="space-y-2">
                    {product.additional_options.map((opt) => {
                      const checked = selectedExtras.some((e) => e.label === opt.label);
                      return (
                        <label
                          key={opt.label}
                          className="flex cursor-pointer items-center justify-between rounded-2xl border border-border px-4 py-2.5 text-sm hover:bg-background"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleExtra(opt)}
                              className="accent-primary"
                            />
                            <span>{opt.label}</span>
                          </span>
                          <span className="font-semibold text-primary">+{formatMt(opt.price_mt)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center rounded-full border border-border bg-background px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-foreground hover:text-primary"
                  aria-label="Diminuir quantidade"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="p-2 text-foreground hover:text-primary"
                  aria-label="Aumentar quantidade"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  addItem(
                    product,
                    quantity,
                    currentVariation?.label,
                    basePrice,
                    selectedExtras
                  );
                  navigate('/carrinho');
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-secondary"
              >
                <ShoppingBag className="h-4 w-4" />
                Adicionar ({formatMt(unitPrice * quantity)})
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};
