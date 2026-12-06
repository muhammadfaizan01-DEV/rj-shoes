import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Headphones,
  MessageCircle,
  Quote,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { buildWhatsAppUrl, formatPKR } from '../lib/format';
import { useSettings } from '../contexts/SettingsContext';
import { useCart } from '../contexts/CartContext';
import { ProductCard } from '../components/ProductCard';
import { CategoryCardSkeleton, ProductCardSkeleton } from '../components/BrandLoader';
import type { Category, Product } from '../types';

const HERO_SLUGS_ORDER = [
  'adidas-classic-shoes',
  'kids-sports-shoes',
  'nike-running-shoes',
  'neon-pro-sports-runner',
  'girls-shoes',
  'formal-shoes',
];

const SLIDE_ACCENTS: Record<string, { watermark: string; glow: string }> = {
  'adidas-classic-shoes': { watermark: 'CLASSIC', glow: 'rgba(14,14,17,0.06)' },
  'kids-sports-shoes': { watermark: 'KIDS PRO', glow: 'rgba(37,99,235,0.12)' },
  'nike-running-shoes': { watermark: 'AIR RUN', glow: 'rgba(196,154,58,0.14)' },
  'neon-pro-sports-runner': { watermark: 'NEON RUN', glow: 'rgba(132,204,22,0.16)' },
  'girls-shoes': { watermark: 'PASTEL', glow: 'rgba(244,114,182,0.15)' },
  'formal-shoes': { watermark: 'FORMAL', glow: 'rgba(154,91,37,0.14)' },
};

const TESTIMONIALS = [
  {
    name: 'Bilal Ahmed',
    city: 'Gulshan-e-Iqbal, Karachi',
    quote: 'Nike Running shoes ki cushioning aur quality zabardast hai. Same-day COD delivery mil gayi!',
    product: 'Nike Running Shoes',
  },
  {
    name: 'Sadia Kamran',
    city: 'Clifton, Karachi',
    quote: 'Kids shoes bilkul picture jaise nikle, stitching mazboot hai aur price bhi market se behtar.',
    product: 'Kids Sports Shoes',
  },
  {
    name: 'Faisal Siddiqui',
    city: 'DHA Phase 6, Karachi',
    quote: 'Formal leather loafers office wear ke liye classy hain. Size exchange aur WhatsApp support fast hai.',
    product: 'Formal Shoes',
  },
];

export function HomePage() {
  const { settings } = useSettings();
  const { openQuickAdd } = useCart();

  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [allCatalog, setAllCatalog] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catRes, featRes, allRes] = await Promise.all([
          apiRequest<{ categories: Category[] }>('/api/categories'),
          apiRequest<{ products: Product[] }>('/api/products?featured=true'),
          apiRequest<{ products: Product[] }>('/api/products?sort=newest'),
        ]);
        if (!active) return;
        setCategories(catRes.categories);
        setFeatured(featRes.products.slice(0, 5));
        setAllCatalog(allRes.products);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Build colorful multi-pair hero slides
  const heroSlides = useMemo(() => {
    const bySlug = new Map(allCatalog.map((p) => [p.slug, p]));
    const picked: Product[] = [];
    for (const slug of HERO_SLUGS_ORDER) {
      const found = bySlug.get(slug);
      if (found) picked.push(found);
    }
    for (const p of allCatalog) {
      if (picked.length >= 5) break;
      if (!picked.some((x) => x.id === p.id)) picked.push(p);
    }
    return picked.slice(0, 5);
  }, [allCatalog]);

  const activeSlide = heroSlides[heroIdx] || heroSlides[0];

  useEffect(() => {
    if (heroSlides.length < 2 || heroPaused) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % heroSlides.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [heroSlides.length, heroPaused]);

  const prevSlide = () => {
    if (heroSlides.length === 0) return;
    setHeroIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const nextSlide = () => {
    if (heroSlides.length === 0) return;
    setHeroIdx((prev) => (prev + 1) % heroSlides.length);
  };

  const activeAccent = activeSlide
    ? SLIDE_ACCENTS[activeSlide.slug] || {
        watermark: activeSlide.name.split(' ').slice(0, 2).join(' ').toUpperCase(),
        glow: 'rgba(196,154,58,0.14)',
      }
    : { watermark: 'RJ SHOES', glow: 'rgba(196,154,58,0.14)' };

  const latestArrivals = allCatalog.slice(0, 5);

  const waHref = buildWhatsAppUrl(
    settings.whatsapp_intl,
    'Assalam-o-Alaikum RJ Shoes! Mujhe shoes online order karne hain.'
  );

  return (
    <div className="space-y-10 sm:space-y-16 pb-14 sm:pb-16">
      {/* Nike Air Max–Inspired Studio Multi-Color Auto-Sliding Hero */}
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative bg-gradient-to-br from-[#F4F5F7] via-[#ECEEF2] to-[#E1E4EA] border-b border-black/8 overflow-hidden"
      >
        {/* Dynamic Ambient Color Glow per Active Shoe */}
        <div
          aria-hidden="true"
          className="absolute right-[10%] top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-3xl transition-colors duration-700 pointer-events-none"
          style={{ backgroundColor: activeAccent.glow }}
        />

        {/* Giant Studio Watermark Typography */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 -translate-y-[58%] flex justify-center lg:justify-end lg:pr-12 pointer-events-none select-none overflow-hidden"
        >
          <span
            key={activeAccent.watermark}
            className="text-[76px] sm:text-[130px] lg:text-[175px] font-black uppercase tracking-[-0.06em] leading-none text-black/[0.045] whitespace-nowrap"
          >
            {activeAccent.watermark}
          </span>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-5 sm:pt-12 sm:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
            {/* Left Dynamic Typography Column */}
            <div className="lg:col-span-5 space-y-4 sm:space-y-5 z-10">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-600">
                <span className="w-6 h-[1.5px] bg-[#C49A3A]" />
                <span>{activeSlide?.category_name || 'New Collection'} • 100% COD</span>
              </div>

              <h1 className="text-[36px] sm:text-5xl lg:text-[56px] font-black uppercase tracking-[-0.04em] leading-[0.98] text-[#0E0E11]">
                {activeSlide ? activeSlide.name : 'RJ SHOES'}
              </h1>

              <div className="space-y-0.5">
                <p className="text-base sm:text-lg font-medium text-zinc-700">
                  {settings.tagline || 'Fashion bhi, Aaram bhi.'}
                </p>
                <p className="text-sm text-zinc-500 italic">
                  {settings.hero_subtitle || 'Har Kadam Mein Style...'}{' '}
                  <span className="font-urdu text-base text-[#8D6818] not-italic ml-1">
                    خوبصورت جوتے، بہتر قیمت میں
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={activeSlide ? `/product/${activeSlide.slug}` : '/shop'}
                  className="group inline-flex items-center gap-2.5 bg-[#0E0E11] hover:bg-zinc-800 text-white text-xs sm:text-sm font-bold uppercase tracking-wider px-6 py-3.5 rounded-xl shadow-lg shadow-black/15 transition-all"
                >
                  <span>Shop Now</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>

                {activeSlide && (
                  <button
                    type="button"
                    onClick={() => openQuickAdd(activeSlide)}
                    className="inline-flex items-center gap-2 bg-white/85 hover:bg-white text-[#0E0E11] border border-black/12 text-xs sm:text-sm font-bold px-5 py-3.5 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#9B7019]" />
                    <span>Add to Box • {formatPKR(activeSlide.price)}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Center / Right Floating Angled Shoe Stage */}
            <div className="lg:col-span-7 relative flex flex-col items-center justify-center min-h-[205px] sm:min-h-[320px] lg:min-h-[360px]">
              {activeSlide ? (
                <Link
                  to={`/product/${activeSlide.slug}`}
                  className="relative w-full flex items-center justify-center group"
                >
                  <div
                    aria-hidden="true"
                    className="absolute bottom-2 w-3/5 h-6 rounded-full bg-black/20 blur-xl"
                  />
                  <img
                    key={activeSlide.id}
                    src={activeSlide.image_url}
                    alt={activeSlide.name}
                    fetchPriority="high"
                    className="relative z-10 max-h-[230px] sm:max-h-[310px] lg:max-h-[340px] w-auto object-contain mix-blend-multiply brightness-[1.03] contrast-[1.04] animate-rj-shoe-enter drop-shadow-xl"
                  />
                </Link>
              ) : (
                <div className="w-72 h-56 rounded-3xl rj-shimmer" />
              )}

              {/* Pagination Dots */}
              {heroSlides.length > 1 && (
                <div className="mt-5 flex items-center gap-2 z-10">
                  {heroSlides.map((slide, idx) => {
                    const active = idx === heroIdx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setHeroIdx(idx)}
                        aria-label={`Show ${slide.name}`}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          active ? 'w-7 bg-[#0E0E11]' : 'w-2 bg-black/25 hover:bg-black/45'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Multi-Color Shoe Switcher Strip (< [Cards] >) */}
          {heroSlides.length > 0 && (
            <div className="mt-6 sm:mt-8 flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous shoe slide"
                className="hidden sm:flex w-10 h-10 rounded-full bg-white/80 hover:bg-white border border-black/10 items-center justify-center text-[#0E0E11] shadow-xs transition-all shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="flex-1 flex overflow-x-auto lg:grid lg:grid-cols-5 gap-3 py-1 px-0.5">
                {heroSlides.map((slide, idx) => {
                  const active = idx === heroIdx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      className={`group flex items-center gap-3 min-w-[205px] lg:min-w-0 text-left rounded-2xl p-2.5 sm:p-3 border transition-all cursor-pointer shrink-0 lg:shrink ${
                        active
                          ? 'bg-white border-black/15 shadow-lg -translate-y-0.5'
                          : 'bg-white/55 hover:bg-white/85 border-black/5'
                      }`}
                    >
                      <div className="w-14 h-12 rounded-xl bg-[#F3F2EE] p-1 flex items-center justify-center shrink-0">
                        <img
                          src={slide.image_url}
                          alt={slide.name}
                          className="w-full h-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.04]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#0E0E11] truncate">{slide.name}</p>
                        <p className="text-xs font-extrabold text-zinc-600 mt-0.5 whitespace-nowrap">
                          {formatPKR(slide.price)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next shoe slide"
                className="hidden sm:flex w-10 h-10 rounded-full bg-white/80 hover:bg-white border border-black/10 items-center justify-center text-[#0E0E11] shadow-xs transition-all shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Seamless Editorial Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9B7019]">
              Browse Categories
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E0E11] tracking-tight mt-1">
              Shop by Category <span className="font-urdu text-lg text-zinc-500 font-normal ml-2">کیٹیگری منتخب کریں</span>
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs sm:text-sm font-bold text-[#0E0E11] hover:text-[#9B7019] inline-flex items-center gap-1 border-b border-black/20 pb-0.5"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {loading
            ? [1, 2, 3, 4, 5, 6].map((n) => <CategoryCardSkeleton key={n} />)
            : categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  className="group flex flex-col"
                >
                  <div className="w-full aspect-[4/3.4] rounded-2xl bg-[#F3F2EE] border border-black/5 group-hover:bg-[#ECE9E1] group-hover:border-black/12 flex items-center justify-center p-4 overflow-hidden transition-all duration-300">
                    <img
                      src={cat.image_url || '/images/mens-black-oxford.jpg'}
                      alt={cat.name}
                      className="w-full h-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.04] group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="pt-2.5 flex items-start justify-between gap-1">
                    <div>
                      <h3 className="text-sm font-bold text-[#0E0E11] group-hover:text-[#9B7019] transition-colors">
                        {cat.name}
                      </h3>
                      {cat.urdu_name && (
                        <p className="font-urdu text-xs text-zinc-500 -mt-0.5">{cat.urdu_name}</p>
                      )}
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-zinc-300 group-hover:text-[#0E0E11] transition-colors shrink-0 mt-0.5" />
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* Popular Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9B7019]">
              Most Requested
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E0E11] tracking-tight mt-1">
              Popular Collection <span className="font-urdu text-lg text-zinc-500 font-normal ml-2">ہمارے مقبول جوتے</span>
            </h2>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-2 bg-[#0E0E11] hover:bg-zinc-800 text-white px-5 py-2.5 rounded-full text-xs font-bold transition-colors"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <ProductCardSkeleton key={n} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Architectural Lifestyle Lookbook Feature */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl overflow-hidden bg-[#0E0E11] min-h-[260px] sm:min-h-[300px] flex items-center">
          <img
            src="/images/hero-banner.jpg"
            alt="RJ Shoes Lifestyle Footwear Collection"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E0E11] via-[#0E0E11]/85 to-transparent" />
          <div className="relative z-10 p-7 sm:p-10 lg:p-12 max-w-xl space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E5C67B]">
              Crafted for Everyday Motion
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Designed for Karachi Streets. Built for All-Day Comfort.
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300">
              From breathable mesh runners to hand-finished leather loafers — inspect your pair on delivery before you pay.
            </p>
            <div className="pt-2">
              <Link
                to="/shop?category=sports-shoes"
                className="inline-flex items-center gap-2 bg-white hover:bg-[#FAF9F7] text-[#0E0E11] font-bold px-5 py-2.5 rounded-full text-xs transition-colors"
              >
                Shop Sports &amp; Casual <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Minimalist 4-Column Architectural Service Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-3xl border border-black/8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/8">
          <div className="p-5 sm:p-6 flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#F3F2EE] text-[#0E0E11] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0E0E11]">Fast Karachi Delivery</p>
              <p className="font-urdu text-xs text-zinc-500">کراچی میں فوری ڈیلیوری</p>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#F3F2EE] text-[#0E0E11] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0E0E11]">100% Original Quality</p>
              <p className="font-urdu text-xs text-zinc-500">معیار کی مکمل ضمانت</p>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#F3F2EE] text-[#0E0E11] flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0E0E11]">Cash on Delivery Only</p>
              <p className="font-urdu text-xs text-zinc-500">کیش آن ڈیلیوری</p>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#F3F2EE] text-[#0E0E11] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0E0E11]">24/7 WhatsApp Care</p>
              <p className="font-urdu text-xs text-zinc-500">سپورٹ 24/7</p>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Arrivals */}
      {latestArrivals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between mb-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9B7019]">
                Just Landed
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E0E11] tracking-tight mt-1">
                Latest Arrivals
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs sm:text-sm font-bold text-[#0E0E11] hover:text-[#9B7019] inline-flex items-center gap-1 border-b border-black/20 pb-0.5"
            >
              Browse All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {latestArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Refined Obsidian WhatsApp Concierge Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#0E0E11] text-white px-6 sm:px-10 py-8 border border-[#C49A3A]/30 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
          <div
            aria-hidden="true"
            className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#C49A3A]/12 blur-3xl pointer-events-none"
          />

          <div className="relative flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-[#0F6F2E] border border-emerald-400/30 flex items-center justify-center shrink-0">
              <MessageCircle className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E5C67B] flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-pulse" />
                <span>WhatsApp Order Concierge •</span>
                <span className="font-urdu normal-case tracking-normal">واٹس ایپ پر آرڈر کریں</span>
              </p>
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="text-2xl sm:text-3xl font-extrabold text-white tracking-wide hover:text-[#E5C67B] transition-colors"
              >
                {settings.whatsapp_number}
              </a>
            </div>
          </div>

          <div className="relative text-center lg:text-left">
            <p className="font-urdu text-xl sm:text-2xl text-[#E5C67B]">خوبصورت جوتے، بہتر قیمت میں</p>
            <p className="text-xs text-zinc-400">Instant size guidance &amp; express Karachi dispatch</p>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="relative inline-flex items-center gap-2 bg-white hover:bg-[#FAF9F7] text-[#0E0E11] font-bold px-7 py-3.5 rounded-full text-sm transition-transform hover:scale-[1.02] shrink-0"
          >
            <span>Chat on WhatsApp</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Verified Customer Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9B7019]">
              Verified Reviews
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0E0E11] tracking-tight mt-1">
              Trusted Across Karachi
            </h2>
          </div>
          <p className="text-xs font-semibold text-zinc-500">4.9 / 5 Average Customer Rating</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="bg-white border border-black/8 rounded-2xl p-6 flex flex-col justify-between space-y-5 rj-card-elevated"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="w-3.5 h-3.5 fill-[#C49A3A] text-[#C49A3A]" />
                    ))}
                  </div>
                  <Quote className="w-4 h-4 text-zinc-300" />
                </div>
                <p className="text-sm text-zinc-700 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              </div>
              <div className="pt-4 border-t border-black/6 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[#0E0E11]">{t.name}</p>
                  <p className="text-zinc-500">{t.city}</p>
                </div>
                <span className="text-[11px] font-semibold text-zinc-700 bg-[#F3F2EE] px-2.5 py-1 rounded-full">
                  {t.product}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
