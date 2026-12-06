import { useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { buildWhatsAppUrl } from '../lib/format';

export function WhatsAppFloat() {
  const { settings } = useSettings();
  const { pathname } = useLocation();

  // Hide on product detail, cart, and checkout pages where dedicated WhatsApp/checkout CTAs exist
  if (
    pathname.startsWith('/product/') ||
    pathname.startsWith('/cart') ||
    pathname.startsWith('/checkout')
  ) {
    return null;
  }

  const href = buildWhatsAppUrl(
    settings.whatsapp_intl,
    'Assalam-o-Alaikum RJ Shoes! Mujhe shoes ke baray mein maloomat chahiye.'
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Order on WhatsApp ${settings.whatsapp_number}`}
      className="fixed bottom-20 md:bottom-5 right-3 md:right-5 z-40 group inline-flex items-center gap-2 bg-[#0E0E11] hover:bg-[#0F6F2E] text-white border border-white/15 font-semibold px-3.5 py-2.5 rounded-full shadow-lg transition-all duration-200 hover:scale-[1.03] no-print"
    >
      <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse shrink-0" />
      <MessageCircle className="w-4 h-4 text-[#25D366] group-hover:text-white transition-colors" />
      <span className="hidden sm:inline text-xs tracking-wide">WhatsApp Order</span>
    </a>
  );
}
