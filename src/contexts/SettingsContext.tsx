import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { StoreSettings } from '../types';

const DEFAULT_SETTINGS: StoreSettings = {
  store_name: 'RJ Shoes',
  tagline: 'Fashion bhi, Aaram bhi',
  hero_subtitle: 'Har Kadam Mein Style...',
  whatsapp_number: '03222178251',
  whatsapp_intl: '923222178251',
  delivery_fee_karachi: '200',
  delivery_fee_nationwide: '300',
  free_delivery_threshold: '5000',
  announcement_text: 'Free Delivery in Karachi on orders above Rs. 5,000 • Use code RJ10 for 10% OFF!',
  store_address: 'Saddar & Tariq Road Footwear Market, Karachi, Pakistan',
};

interface SettingsContextValue {
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  refreshSettings: async () => {},
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiRequest<{ settings: StoreSettings }>('/api/settings');
      setSettings((prev) => ({ ...prev, ...data.settings }));
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
