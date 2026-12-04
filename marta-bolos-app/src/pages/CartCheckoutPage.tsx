import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useCart } from '../context/CartContext';
import { SEED_SETTINGS } from '../data/seedData';
import {
  buildWhatsAppOrderUrl,
  createOrder,
  fetchPublicCatalog,
  formatMt,
} from '../services/catalogService';
import type { PaymentMethod, StoreSettings } from '../types/database';

export const CartCheckoutPage: React.FC = () => {
  const { items, subtotalMt, updateQuantity, removeItem, clearCart } = useCart();
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'delivery' | 'collection'>('delivery');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    whatsappUrl: string;
    totalMt: number;
  } | null>(null);

  useEffect(() => {
    fetchPublicCatalog().then((data) => {
      setSettings(data.settings);
      setPaymentMethods(data.paymentMethods);
      if (data.paymentMethods.length > 0) {
        setPaymentMethodId(data.paymentMethods[0].id);
      }
      if (!data.settings.delivery_enabled && data.settings.collection_enabled) {
        setDeliveryMethod('collection');
      }
    });
  }, []);

  const deliveryFee =
    deliveryMethod === 'delivery' && settings.delivery_enabled ? settings.delivery_fee_mt : 0;
  const totalMt = subtotalMt + deliveryFee;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Por favor, preencha o seu nome completo e número de telefone.');
      return;
    }
    if (deliveryMethod === 'delivery' && !address.trim()) {
      setError('Por favor, informe o endereço ou localização para entrega.');
      return;
    }
    if (!paymentMethodId) {
      setError('Por favor, selecione um método de pagamento.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createOrder({
        customer_name: customerName,
        customer_phone: customerPhone,
        delivery_method: deliveryMethod,
        delivery_address: address,
        neighborhood,
        delivery_notes: notes,
        payment_method_id: paymentMethodId,
        items,
      });

      const overridePhone = items.find((i) => i.whatsapp_override)?.whatsapp_override;
      const whatsappUrl = buildWhatsAppOrderUrl({
        whatsappNumber: overridePhone || settings.whatsapp_main,
        orderNumber: result.order_number,
        customerName,
        customerPhone,
        items,
        deliveryMethod,
        address,
        neighborhood,
        notes,
        paymentMethodName: result.payment_method_name,
        subtotalMt: result.subtotal_mt,
        deliveryFeeMt: result.delivery_fee_mt,
        totalMt: result.total_mt,
      });

      clearCart();
      setConfirmedOrder({
        orderNumber: result.order_number,
        whatsappUrl,
        totalMt: result.total_mt,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao finalizar a encomenda.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <Layout settings={settings}>
        <div className="mx-auto max-w-lg rounded-3xl bg-card p-6 text-center shadow-sm sm:p-8 space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-foreground">Encomenda Registada!</h2>
            <p className="text-sm text-muted-foreground">
              Número do pedido: <strong className="text-primary">{confirmedOrder.orderNumber}</strong>
            </p>
            <p className="text-sm text-muted-foreground">
              Total: <strong className="text-foreground">{formatMt(confirmedOrder.totalMt)}</strong>
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Clique no botão abaixo para enviar os detalhes do pedido pelo WhatsApp e aguardar a confirmação da nossa equipa.
          </p>
          <a
            href={confirmedOrder.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-secondary"
          >
            <MessageCircle className="h-5 w-5" />
            Continuar no WhatsApp
          </a>
          <Link to="/" className="block text-xs font-semibold text-primary hover:underline">
            Voltar ao Menu Digital
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout settings={settings}>
      <div className="space-y-6">
        <h2 className="font-display text-2xl font-bold text-foreground">O Seu Carrinho</h2>

        {items.length === 0 ? (
          <div className="rounded-3xl bg-card p-10 text-center shadow-xs space-y-4">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">O seu carrinho está vazio.</p>
            <Link
              to="/"
              className="inline-block rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-secondary"
            >
              Explorar Bolos
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3.5 rounded-3xl bg-card p-3.5 shadow-xs"
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/produto/${item.slug}`}
                      className="line-clamp-1 font-display text-base font-semibold text-foreground hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    {item.variation_label && (
                      <p className="text-xs text-muted-foreground">Tamanho: {item.variation_label}</p>
                    )}
                    {item.additional_options && item.additional_options.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Extras: {item.additional_options.map((o) => o.label).join(', ')}
                      </p>
                    )}
                    <p className="mt-1 text-sm font-bold text-primary">
                      {formatMt(item.unit_price_mt * item.quantity)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label="Remover item"
                      className="text-muted-foreground hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <div className="flex items-center rounded-full border border-border bg-background px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="p-1"
                        aria-label="Diminuir"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="p-1"
                        aria-label="Aumentar"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCheckout}
              className="space-y-5 rounded-3xl bg-card p-5 shadow-xs lg:col-span-5"
            >
              <h3 className="font-display text-xl font-bold text-foreground">Finalizar Encomenda</h3>

              {error && (
                <div className="rounded-2xl bg-red-50 p-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Dados do Cliente
                </p>
                <input
                  type="text"
                  required
                  placeholder="Nome completo *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
                <input
                  type="tel"
                  required
                  placeholder="Número de telefone (ex: 84 000 0000) *"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Entrega ou Levantamento
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {settings.delivery_enabled && (
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('delivery')}
                      className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold ${
                        deliveryMethod === 'delivery'
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-foreground'
                      }`}
                    >
                      Entrega ({formatMt(settings.delivery_fee_mt)})
                    </button>
                  )}
                  {settings.collection_enabled && (
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('collection')}
                      className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold ${
                        deliveryMethod === 'collection'
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-foreground'
                      }`}
                    >
                      Levantamento (Grátis)
                    </button>
                  )}
                </div>

                {deliveryMethod === 'delivery' ? (
                  <>
                    <input
                      type="text"
                      required
                      placeholder="Endereço / Localização *"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                    <input
                      type="text"
                      placeholder="Bairro ou zona"
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </>
                ) : settings.collection_instructions ? (
                  <div className="rounded-2xl bg-accent/50 p-3 text-xs text-foreground">
                    {settings.collection_instructions}
                  </div>
                ) : null}

                <textarea
                  rows={2}
                  placeholder="Instruções adicionais (opcional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Método de Pagamento
                </p>
                <div className="space-y-2">
                  {paymentMethods.map((pm) => (
                    <label
                      key={pm.id}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-2.5 text-sm ${
                        paymentMethodId === pm.id ? 'border-primary bg-accent/40' : 'border-border'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethodId === pm.id}
                          onChange={() => setPaymentMethodId(pm.id)}
                          className="accent-primary"
                        />
                        <span className="font-medium">{pm.name}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 border-t border-border pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatMt(subtotalMt)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Entrega</span>
                  <span>{deliveryMethod === 'delivery' ? formatMt(deliveryFee) : 'Grátis'}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-foreground pt-1">
                  <span>TOTAL</span>
                  <span className="text-primary">{formatMt(totalMt)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-secondary disabled:opacity-50"
              >
                {submitting ? 'A processar...' : 'FINALIZAR ENCOMENDA'}
              </button>
            </form>
          </div>
        )}
      </div>
    </Layout>
  );
};
