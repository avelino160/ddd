import React, { useEffect, useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Layout } from '../components/Layout';
import { SEED_SETTINGS } from '../data/seedData';
import { fetchPublicCatalog } from '../services/catalogService';
import type { StoreSettings } from '../types/database';

export const ContactPage: React.FC = () => {
  const [settings, setSettings] = useState<StoreSettings>(SEED_SETTINGS);

  useEffect(() => {
    fetchPublicCatalog().then((d) => setSettings(d.settings));
  }, []);

  const waUrl = `https://wa.me/${settings.whatsapp_main.replace(/\D/g, '')}`;

  return (
    <Layout settings={settings}>
      <div className="mx-auto max-w-2xl space-y-6">
        <h2 className="font-display text-2xl font-bold text-foreground">Contacto &amp; Horários</h2>

        <div className="space-y-4 rounded-3xl bg-card p-6 shadow-xs">
          <p className="text-sm text-muted-foreground">{settings.description}</p>

          <div className="space-y-3 pt-2 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Localização</p>
                <p className="text-muted-foreground">{settings.store_location}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Horário de Funcionamento</p>
                <p className="text-muted-foreground">{settings.opening_hours}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">Telefone</p>
                <p className="text-muted-foreground">{settings.phone}</p>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:bg-secondary"
            >
              <MessageCircle className="h-4 w-4" />
              Falar connosco no WhatsApp
            </a>
          </div>
        </div>
      </div>
    </Layout>
  );
};
