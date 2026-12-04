import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Home, MapPin, Phone, Search, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import type { StoreSettings } from '../types/database';

interface LayoutProps {
  children: React.ReactNode;
  settings: StoreSettings;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  showSearch?: boolean;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  settings,
  searchQuery = '',
  onSearchChange,
  showSearch = false,
}) => {
  const { totalItems } = useCart();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-12">
      <header className="rounded-b-[2rem] bg-primary px-4 pb-6 pt-5 text-primary-foreground shadow-md sm:px-6">
        <div className="mx-auto max-w-5xl space-y-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <Link to="/" className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs text-primary-foreground/80">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{settings.store_location || 'Matola, Tsalala'}</span>
              </p>
              <h1 className="truncate font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {settings.business_name || 'Marta Bolos'}
              </h1>
            </Link>

            <div className="flex items-center gap-2">
              <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
                <Link
                  to="/"
                  className={isActive('/') ? 'underline font-semibold' : 'text-primary-foreground/85 hover:text-primary-foreground'}
                >
                  Início
                </Link>
                <Link
                  to="/explorar"
                  className={isActive('/explorar') ? 'underline font-semibold' : 'text-primary-foreground/85 hover:text-primary-foreground'}
                >
                  Menu
                </Link>
                <Link
                  to="/contacto"
                  className={isActive('/contacto') ? 'underline font-semibold' : 'text-primary-foreground/85 hover:text-primary-foreground'}
                >
                  Contacto
                </Link>
              </nav>

              <Link
                to="/carrinho"
                aria-label="Abrir carrinho"
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary-foreground transition-colors hover:bg-secondary/80"
              >
                <ShoppingBag className="h-5 w-5" />
                {totalItems > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-card px-1 text-[11px] font-bold text-primary shadow-sm">
                    {totalItems}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {showSearch && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Procurar bolos, chocolate, red velvet..."
                aria-label="Procurar bolos"
                className="w-full rounded-2xl bg-card py-3 pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground shadow-xs outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 pt-6 sm:px-6">{children}</main>

      <footer className="mx-auto mt-10 max-w-5xl border-t border-border px-4 py-6 text-center text-xs text-muted-foreground sm:px-6 space-y-1.5">
        <p className="font-medium text-foreground">
          {settings.phone || '+258 84 000 0000'} · {settings.store_location || 'Matola, Tsalala'}
        </p>
        <p>© {new Date().getFullYear()} {settings.business_name || 'Marta Bolos'}. Todos os direitos reservados.</p>
        <p className="pt-1">
          <a
            href="https://menova.mz"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold tracking-wider text-muted-foreground hover:text-foreground transition-colors"
          >
            CRIADO POR MENOVA.MZ
          </a>
        </p>
      </footer>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-accent/95 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-2">
          <Link
            to="/"
            className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-medium transition-colors ${
              isActive('/') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Início</span>
          </Link>
          <Link
            to="/explorar"
            className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-medium transition-colors ${
              isActive('/explorar') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span>Menu</span>
          </Link>
          <Link
            to="/carrinho"
            className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-medium transition-colors ${
              isActive('/carrinho') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <span className="relative">
              <ShoppingBag className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {totalItems}
                </span>
              )}
            </span>
            <span>Carrinho</span>
          </Link>
          <Link
            to="/contacto"
            className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-medium transition-colors ${
              isActive('/contacto') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Phone className="h-5 w-5" />
            <span>Contacto</span>
          </Link>
        </div>
      </nav>
    </div>
  );
};
