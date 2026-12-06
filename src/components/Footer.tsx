import { Link } from 'react-router-dom';
import { MapPin, Phone, ShieldCheck, MessageCircle, Clock } from 'lucide-react';
import { Logo } from './Logo';
import { useSettings } from '../contexts/SettingsContext';
import { buildWhatsAppUrl } from '../lib/format';

export function Footer() {
  const { settings } = useSettings();
  const waHref = buildWhatsAppUrl(
    settings.whatsapp_intl,
    'Assalam-o-Alaikum RJ Shoes! Mujhe shoes order karne hain.'
  );

  return (
    <footer className="bg-[#0E0E11] text-zinc-300 border-t border-white/10 pb-20 md:pb-0 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <Logo size="md" variant="light" />
          <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
            Karachi&apos;s trusted destination for refined, durable, and ultra-comfortable footwear
            for Men, Women &amp; Kids — delivered nationwide with Cash on Delivery.
          </p>
          <p className="font-urdu text-[#E5C67B] text-base mt-3">خوبصورت جوتے، بہتر قیمت میں</p>
        </div>

        <div>
          <h3 className="text-white font-bold text-xs uppercase tracking-[0.18em] mb-4">Categories</h3>
          <ul className="space-y-2.5 text-sm text-zinc-400">
            <li><Link to="/shop?category=mens-shoes" className="hover:text-white transition-colors">Men&apos;s Shoes — مردوں کے جوتے</Link></li>
            <li><Link to="/shop?category=womens-shoes" className="hover:text-white transition-colors">Women&apos;s Shoes — خواتین کے جوتے</Link></li>
            <li><Link to="/shop?category=kids-shoes" className="hover:text-white transition-colors">Kids&apos; Shoes — بچوں کے جوتے</Link></li>
            <li><Link to="/shop?category=sports-shoes" className="hover:text-white transition-colors">Sports Shoes — اسپورٹس جوتے</Link></li>
            <li><Link to="/shop?category=casual-shoes" className="hover:text-white transition-colors">Casual Shoes — کیژول جوتے</Link></li>
            <li><Link to="/shop?category=sandals-slippers" className="hover:text-white transition-colors">Sandals &amp; Slippers — چپل اور سینڈل</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-bold text-xs uppercase tracking-[0.18em] mb-4">Customer Care</h3>
          <ul className="space-y-2.5 text-sm text-zinc-400">
            <li><Link to="/shop" className="hover:text-white transition-colors">Shop All Products</Link></li>
            <li><Link to="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
            <li><Link to="/cart" className="hover:text-white transition-colors">Shopping Bag</Link></li>
            <li><Link to="/wishlist" className="hover:text-white transition-colors">Saved Wishlist</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About Us &amp; Exchange Policy</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact Support</Link></li>
            <li>
              <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-[#E5C67B] hover:text-white font-semibold transition-colors">
                <ShieldCheck className="w-4 h-4" />
                Admin Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-bold text-xs uppercase tracking-[0.18em] mb-4">Concierge &amp; Store</h3>
          <ul className="space-y-3 text-sm text-zinc-400">
            <li className="flex items-start gap-2.5">
              <MessageCircle className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-zinc-500">WhatsApp Concierge (24/7)</p>
                <a href={waHref} target="_blank" rel="noreferrer" className="text-[#E5C67B] font-bold hover:underline">
                  {settings.whatsapp_number}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
              <a href={`tel:${settings.whatsapp_number}`} className="hover:text-white">
                {settings.whatsapp_number}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
              <span>{settings.store_address}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
              <span>Mon–Sun: 10:00 AM – 11:00 PM PKT</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} RJ Shoes — Fashion bhi, Aaram bhi. All rights reserved.</p>
          <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
            Cash on Delivery Only • <span className="font-urdu">کیش آن ڈیلیوری</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
