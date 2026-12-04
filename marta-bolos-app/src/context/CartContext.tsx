import React, { createContext, useContext, useEffect, useState } from 'react';
import type { CartItem, Product, ProductAdditionalOption } from '../types/database';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotalMt: number;
  addItem: (
    product: Product,
    quantity?: number,
    variationLabel?: string,
    unitPrice?: number,
    additionalOptions?: ProductAdditionalOption[]
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  toastMessage: string | null;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = 'marta_bolos_cart_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2600);
  };

  const addItem = (
    product: Product,
    quantity = 1,
    variationLabel?: string,
    unitPrice?: number,
    additionalOptions: ProductAdditionalOption[] = []
  ) => {
    const basePrice = unitPrice ?? product.price_mt ?? 0;
    const extrasPrice = additionalOptions.reduce((sum, opt) => sum + opt.price_mt, 0);
    const finalUnitPrice = basePrice + extrasPrice;
    const optionsKey = additionalOptions.map((o) => o.label).sort().join('|');
    const key = `${product.id}__${variationLabel || 'default'}__${optionsKey}`;

    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [
        ...prev,
        {
          key,
          product_id: product.id,
          name: product.name,
          slug: product.slug,
          image_url: product.main_image_url,
          unit_price_mt: finalUnitPrice,
          quantity,
          variation_label: variationLabel,
          additional_options: additionalOptions,
          whatsapp_override: product.whatsapp_override,
        },
      ];
    });
    showToast(`${product.name} adicionado ao carrinho!`);
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(key);
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalMt = items.reduce((sum, i) => sum + i.unit_price_mt * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, totalItems, subtotalMt, addItem, updateQuantity, removeItem, clearCart, toastMessage }}
    >
      {children}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-lg md:bottom-6">
          {toastMessage}
        </div>
      )}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
