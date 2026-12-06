import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Heart,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useSettings } from '../contexts/SettingsContext';
import { apiRequest } from '../lib/api';
import { buildWhatsAppUrl, formatPKR } from '../lib/format';
import type { Product } from '../types';

const NAV_LINKS = [
  { label: 'Shop All', to: '/shop', matchType: 'shopAll' as const, matchValue: '/shop' },
  { label: 'Men', to: '/shop?category=mens-shoes', matchType: 'category' as const, matchValue: 'mens-shoes' },
  { label: 'Women', to: '/shop?category=womens-shoes', matchType: 'category' as const, matchValue: 'womens-shoes' },
  { label: 'Kids', to: '/shop?category=kids-shoes', matchType: 'category' as const, matchValue: 'kids-shoes' },
  { label: 'Sports', to: '/shop?category=sports-shoes', matchType: 'category' as const, matchValue: 'sports-shoes' },
  { label: 'Casual', to: '/shop?category=casual-shoes', matchType: 'category' as const, matchValue: 'casual-shoes' },
  { label: 'Sandals', to: '/shop?category=sandals-slippers', matchType: 'category' as const, matchValue: 'sandals-slippers' },
  { label: 'Contact', to: '/contact', matchType: 'path' as const, matchValue: '/contact' },
];

const TRENDING_SEARCHES = ['Nike Running', 'Adidas Classic', 'Kids Sports', 'Formal Loafers', 'Sandals'];

export function Header() {
  const { itemCount, subtotal, setDrawerOpen } = useCart();
  const { ids: wishlistIds } = useWishlist();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const activeCategory = new URLSearchParams(location.search).get('category') || '';

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => searchInputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const data = await apiRequest<{ products: Product[] }>(
          `/api/products?search=${encodeURIComponent(trimmed)}`
        );
        setResults(data.products.slice(0, 6));
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(query.trim() ? `/shop?search=${encodeURIComponent(query.trim())}` : '/shop');
  };

  const isNavItemActive = (item: (typeof NAV_LINKS)[number]) => {
    if (item.matchType === 'category') {
      return location.pathname === '/shop' && activeCategory === item.matchValue;
    }
    if (item.matchType === 'shopAll') {
      return location.pathname === '/shop' && !activeCategory;
    }
    return location.pathname.startsWith(item.matchValue);
  };

  const waHref = buildWhatsAppUrl(
    settings.whatsapp_intl,
    'Assalam-o-Alaikum RJ Shoes! Mujhe shoes order karne hain.'
  );

  return (
    <>
      <header className="sticky top-0 z-40 no-print">
        {/* Whisper-Thin Top Utility Strip */}
        <div className="bg-[#0E0E11] text-zinc-200 text-[11px] font-medium border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4">
            <p className="truncate text-zinc-300">
              {settings.announcement_text}
              <span className="hidden md:inline text-[#E5C67B] ml-2">• 100% Cash on Delivery</span>
            </p>

            <div className="hidden md:flex items-center gap-4 shrink-0 text-[11px]">
              <Link to="/track-order" className="text-zinc-300 hover:text-white transition-colors">
                Track Order
              </Link>
              <span className="text-zinc-700">|</span>
              <Link to="/about" className="text-zinc-300 hover:text-white transition-colors">
                About
              </Link>
              <span className="text-zinc-700">|</span>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1 text-[#E5C67B] hover:text-white font-semibold transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </Link>
            </div>
          </div>
        </div>

        {/* Minimalist Single-Row Frosted White Glass Navbar */}
        <div
          className={`bg-white/90 backdrop-blur-xl border-b border-black/8 transition-shadow duration-200 ${
            scrolled ? 'shadow-[0_10px_30px_-12px_rgba(14,14,17,0.16)]' : ''
          }`}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-[64px] sm:h-[68px] flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Mobile Menu + Light-Theme Logo */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="lg:hidden p-1.5 sm:p-2 rounded-full text-zinc-800 hover:bg-zinc-100 transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <Link to="/" aria-label="RJ Shoes Home" className="shrink-0">
                <Logo size="sm" variant="dark" showTagline={false} />
              </Link>
            </div>

            {/* Center: Clean Uncluttered Navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 xl:gap-7 text-[13px] font-semibold tracking-wide"
            >
              {NAV_LINKS.map((item) => {
                const active = isNavItemActive(item);
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className={`relative py-2 whitespace-nowrap transition-colors ${
                      active
                        ? 'text-[#0E0E11] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#C49A3A] after:rounded-full'
                        : 'text-zinc-600 hover:text-[#0E0E11]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Search Trigger, Wishlist, Bag */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search shoes"
                className="inline-flex items-center gap-2 bg-[#F3F2EE] hover:bg-[#EAE8E1] text-zinc-700 border border-black/8 rounded-full p-2 sm:px-3.5 sm:py-2 text-xs font-medium transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4 text-zinc-700" />
                <span className="hidden xl:inline text-zinc-500 pr-2">Search shoes...</span>
              </button>

              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className="relative p-2 sm:p-2.5 text-zinc-700 hover:text-[#0E0E11] hover:bg-[#F3F2EE] rounded-full transition-colors"
              >
                <Heart className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {wishlistIds.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-[#C49A3A] text-white text-[9px] font-extrabold min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open shopping cart"
                className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#0E0E11] hover:bg-zinc-800 text-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full transition-colors cursor-pointer shadow-sm"
              >
                <ShoppingBag className="w-4 h-4 text-[#E5C67B] shrink-0" />
                <span className="hidden sm:inline text-xs font-semibold">
                  {subtotal > 0 ? formatPKR(subtotal) : 'Bag'}
                </span>
                <span className="bg-white text-[#0E0E11] text-[10px] font-extrabold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden bg-white border-t border-zinc-200 px-4 py-4 space-y-1 text-sm font-semibold text-zinc-800 max-h-[75vh] overflow-y-auto">
              <Link to="/" className="block py-2.5 px-3 rounded-xl hover:bg-[#F3F2EE]">
                Home
              </Link>
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`block py-2.5 px-3 rounded-xl ${
                    isNavItemActive(item) ? 'bg-[#F3F2EE] text-[#0E0E11] font-bold' : 'hover:bg-[#F3F2EE]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-2 mt-2 border-t border-zinc-200 space-y-1">
                <Link to="/track-order" className="block py-2.5 px-3 rounded-xl hover:bg-[#F3F2EE]">
                  Track Your Order
                </Link>
                <Link to="/about" className="block py-2.5 px-3 rounded-xl hover:bg-[#F3F2EE]">
                  About RJ Shoes
                </Link>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 py-2.5 px-3 rounded-xl text-emerald-700 hover:bg-emerald-50"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp: {settings.whatsapp_number}
                </a>
                <Link
                  to="/admin/login"
                  className="flex items-center gap-2 py-2.5 px-3 rounded-xl text-[#9B7019] hover:bg-amber-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Dashboard
                </Link>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Frosted Search Overlay Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search shoes"
          className="fixed inset-0 z-[70] flex items-start justify-center pt-16 sm:pt-24 px-4 no-print"
        >
          <div
            className="fixed inset-0 bg-[#0E0E11]/55 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-black/10 overflow-hidden">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-zinc-200">
              <Search className="w-5 h-5 text-zinc-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Nike, Adidas, Kids Sneakers, Formal Loafers, Sandals..."
                className="flex-1 text-sm sm:text-base text-[#0E0E11] placeholder:text-zinc-400 focus:outline-none bg-transparent"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-xs font-semibold text-zinc-400 hover:text-zinc-700 px-2 py-1"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-full hover:bg-zinc-100 text-zinc-500"
              >
                <X className="w-5 h-5" />
              </button>
            </form>

            <div className="p-5 max-h-[65vh] overflow-y-auto">
              {query.trim().length < 2 ? (
                <div className="space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                    Popular Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {TRENDING_SEARCHES.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-3.5 py-1.5 rounded-full bg-[#F3F2EE] hover:bg-[#0E0E11] hover:text-white text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searching ? (
                <p className="text-sm text-zinc-500 py-6 text-center">Searching collection...</p>
              ) : results.length === 0 ? (
                <p className="text-sm text-zinc-500 py-6 text-center">
                  No shoes found matching &ldquo;{query}&rdquo;.
                </p>
              ) : (
                <div className="space-y-2">
                  {results.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-4 p-2.5 rounded-2xl hover:bg-[#F3F2EE] transition-colors"
                    >
                      <div className="w-14 h-14 rounded-xl bg-[#F3F2EE] p-1.5 flex items-center justify-center shrink-0">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-full h-full object-contain mix-blend-multiply"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-[#0E0E11] truncate">{p.name}</p>
                        <p className="text-xs text-zinc-500">{p.category_name}</p>
                      </div>
                      <span className="text-sm font-extrabold text-[#0E0E11] shrink-0">
                        {formatPKR(p.price)}
                      </span>
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full mt-2 py-2.5 rounded-xl bg-[#0E0E11] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-zinc-800 cursor-pointer"
                  >
                    View all results for &ldquo;{query}&rdquo; <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
