import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useCart } from '../context/CartContext';
import { fetchPublicCatalog, formatMt } from '../services/catalogService';
import { SEED_SETTINGS } from '../data/seedData';
import type { Category, Product, StoreSettings } from '../types/database';

export const ExplorePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPublicCatalog().then((data) => {
      setCategories(data.categories.filter((c) => !c.is_personalized));
      setProducts(data.products.filter((p) => p.product_type === 'regular'));
      setSettings(data.settings);
    });
  }, []);

  const filtered = products.filter((p) => {
    const matchesCat = !selectedCategory || p.category_id === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <Layout settings={settings} showSearch searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-foreground">Menu</h2>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              !selectedCategory
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:bg-accent'
            }`}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:bg-accent'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground">
            Nenhum bolo encontrado.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5">
            {filtered.map((product) => (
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
                </Link>
                <div className="flex flex-1 flex-col justify-between pt-3">
                  <div>
                    <Link
                      to={`/produto/${product.slug}`}
                      className="line-clamp-1 font-display text-base font-semibold text-foreground hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {product.description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-primary">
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
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs hover:bg-secondary"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};
