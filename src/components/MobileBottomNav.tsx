import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Phone, ShoppingBag, Truck } from 'lucide-react';
import { useCart } from '../contexts/CartContext';

export function MobileBottomNav() {
  const location = useLocation();
  const { itemCount, setDrawerOpen } = useCart();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-black/8 shadow-[0_-6px_24px_rgba(14,14,17,0.08)] no-print"
    >
      <div className="grid grid-cols-5 h-16">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isActive('/') ? 'text-[#0E0E11]' : 'text-zinc-500'
          }`}
        >
          <Home className={`w-5 h-5 ${isActive('/') ? 'text-[#C49A3A]' : ''}`} />
          <span>Home</span>
        </Link>

        <Link
          to="/shop"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isActive('/shop') ? 'text-[#0E0E11]' : 'text-zinc-500'
          }`}
        >
          <LayoutGrid className={`w-5 h-5 ${isActive('/shop') ? 'text-[#C49A3A]' : ''}`} />
          <span>Shop</span>
        </Link>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-[#0E0E11] relative"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1.5 -right-2.5 bg-[#0E0E11] text-white text-[10px] font-extrabold min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center">
              {itemCount}
            </span>
          </div>
          <span>Bag</span>
        </button>

        <Link
          to="/track-order"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isActive('/track-order') ? 'text-[#0E0E11]' : 'text-zinc-500'
          }`}
        >
          <Truck className={`w-5 h-5 ${isActive('/track-order') ? 'text-[#C49A3A]' : ''}`} />
          <span>Track</span>
        </Link>

        <Link
          to="/contact"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
            isActive('/contact') ? 'text-[#0E0E11]' : 'text-zinc-500'
          }`}
        >
          <Phone className={`w-5 h-5 ${isActive('/contact') ? 'text-[#C49A3A]' : ''}`} />
          <span>Contact</span>
        </Link>
      </div>
    </nav>
  );
}
