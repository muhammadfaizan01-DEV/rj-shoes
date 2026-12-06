import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Heart, MessageCircle, ShoppingBag } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useSettings } from '../contexts/SettingsContext';
import { useToast } from '../contexts/ToastContext';
import { buildWhatsAppUrl, formatPKR, getColorHex } from '../lib/format';

export function ShoeboxSvg({ active }: { active?: boolean }) {
  return (
    <svg
      viewBox="0 0 180 96"
      aria-hidden="true"
      className={`w-36 sm:w-40 h-auto transition-transform duration-300 ${
        active ? 'scale-105' : ''
      }`}
    >
      <defs>
        <linearGradient id="rjBoxBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="rjBoxInside" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#78350F" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="rjBoxFlap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Back Open Lid Flap */}
      <polygon points="22,22 158,22 148,4 32,4" fill="url(#rjBoxFlap)" stroke="#B45309" strokeWidth="1" />
      {/* Inner Dark Cavity */}
      <polygon points="22,22 158,22 146,38 34,38" fill="url(#rjBoxInside)" />
      {/* Side Inner Walls */}
      <polygon points="22,22 34,38 34,88 22,74" fill="#B45309" />
      <polygon points="158,22 146,38 146,88 158,74" fill="#B45309" />
      {/* Front Box Face */}
      <rect x="34" y="38" width="112" height="52" rx="3" fill="url(#rjBoxBody)" />
      <rect x="34" y="38" width="112" height="8" fill="#FBBF24" opacity="0.55" />
      {/* Left & Right Open Side Flaps */}
      <polygon points="22,22 34,38 14,42 8,28" fill="#FBBF24" opacity="0.92" />
      <polygon points="158,22 146,38 166,42 172,28" fill="#FBBF24" opacity="0.92" />

      {/* Center RJ Brand Mark on Box */}
      <text
        x="90"
        y="71"
        textAnchor="middle"
        fill="#111115"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontWeight="700"
        fontSize="20"
        letterSpacing="1.5"
        opacity="0.88"
      >
        RJ SHOES
      </text>
    </svg>
  );
}

export function QuickAddModal() {
  const { quickAddProduct, closeQuickAdd, addToCart, itemCount, setDrawerOpen } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [dropping, setDropping] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const startYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!quickAddProduct) return;
    setSelectedSize(quickAddProduct.sizes[0] || '8');
    setSelectedColor(quickAddProduct.colors[0] || 'Default');
    setDropping(false);
    setDragOffset(0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickAdd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickAddProduct, closeQuickAdd]);

  if (!quickAddProduct) return null;

  const product = quickAddProduct;
  const saved = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const displaySizes = product.sizes.length > 0 ? product.sizes.slice(0, 5) : ['7', '8', '9', '10'];
  const displayColors =
    product.colors.length > 0 ? product.colors.slice(0, 3) : ['Black', 'White'];

  const triggerAddIntoBox = () => {
    if (outOfStock || dropping) return;
    setDropping(true);
    setDragOffset(24);
    setTimeout(() => {
      addToCart(product, {
        size: selectedSize || displaySizes[0],
        color: selectedColor || displayColors[0],
        quantity: 1,
        openDrawer: false,
      });
      showToast(`Added "${product.name}" (Size ${selectedSize}) into your bag!`);
      closeQuickAdd();
      setDrawerOpen(true);
    }, 430);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    startYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (startYRef.current === null || dropping) return;
    const delta = Math.max(0, Math.min(36, e.clientY - startYRef.current));
    setDragOffset(delta);
  };

  const handlePointerUp = () => {
    if (startYRef.current === null) return;
    const swiped = dragOffset >= 20;
    startYRef.current = null;
    if (swiped) {
      triggerAddIntoBox();
    } else {
      setDragOffset(0);
      triggerAddIntoBox();
    }
  };

  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_intl,
    `Assalam-o-Alaikum RJ Shoes! Mujhe "${product.name}" (Size: ${selectedSize}, Color: ${selectedColor}) order karna hai. Price: ${formatPKR(product.price)}`
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Quick Add ${product.name}`}
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4 no-print"
    >
      <div
        className="fixed inset-0 bg-[#0E0E11]/60 backdrop-blur-sm"
        onClick={closeQuickAdd}
      />

      {/* Reference-2 Mobile-First Luxury Card */}
      <div className="relative z-10 w-full max-w-[395px] bg-white rounded-[32px] shadow-2xl border border-black/8 overflow-hidden flex flex-col">
        {/* Top Navigation Row */}
        <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={closeQuickAdd}
            aria-label="Close quick add"
            className="w-10 h-10 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center justify-center text-zinc-800 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="text-center min-w-0 px-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0E0E11] truncate">
              {product.name}
            </h2>
            <p className="text-xs text-zinc-400 font-medium truncate">
              {product.category_name}
              {product.urdu_name ? ` • ${product.urdu_name}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              closeQuickAdd();
              setDrawerOpen(true);
            }}
            aria-label="Open bag"
            className="relative w-10 h-10 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 flex items-center justify-center text-zinc-800 transition-colors cursor-pointer shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="absolute -top-1.5 -right-1.5 bg-[#0E0E11] text-white text-[10px] font-extrabold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
              {itemCount}
            </span>
          </button>
        </div>

        {/* Middle 3-Column Interactive Stage */}
        <div className="px-5 py-3 grid grid-cols-[52px_1fr_52px] items-center gap-2 min-h-[255px]">
          {/* Left Vertical Size Rail */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-bold text-zinc-500">Size</span>
            {displaySizes.map((size) => {
              const active = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`w-11 h-9 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0E0E11] text-white border-[#0E0E11] shadow-md scale-105'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          {/* Center Angled Floating Shoe over Watermark */}
          <div className="relative h-56 flex items-center justify-center overflow-visible">
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center font-display font-bold text-[100px] tracking-tighter text-zinc-900/[0.045] select-none pointer-events-none"
            >
              RJ
            </span>
            <div
              aria-hidden="true"
              className={`absolute bottom-5 w-3/4 h-4 rounded-full bg-black/15 blur-lg transition-opacity duration-300 ${
                dropping ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <img
              src={product.image_url}
              alt={product.name}
              className={`relative z-10 max-h-48 w-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.04] transition-all duration-400 ease-in ${
                dropping
                  ? 'translate-y-28 scale-[0.42] opacity-0 rotate-0'
                  : '-rotate-[18deg]'
              }`}
            />
          </div>

          {/* Right Vertical Fav + Color Rail */}
          <div className="flex flex-col items-center justify-between h-full py-1">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-bold text-zinc-500">Fav</span>
              <button
                type="button"
                onClick={() => {
                  const nowSaved = toggleWishlist(product.id);
                  showToast(nowSaved ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
                }}
                aria-label="Toggle wishlist"
                className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  saved
                    ? 'bg-red-50 border-red-200 text-red-600'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-red-600' : ''}`} />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 mt-4">
              {displayColors.map((color) => {
                const active = selectedColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    title={color}
                    aria-label={`Color ${color}`}
                    onClick={() => setSelectedColor(color)}
                    className={`w-10 h-9 rounded-xl border flex items-center justify-center bg-white transition-all cursor-pointer ${
                      active ? 'border-[#0E0E11] ring-1 ring-[#0E0E11]' : 'border-zinc-200'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-sm border border-black/15"
                      style={{ backgroundColor: getColorHex(color) }}
                    />
                  </button>
                );
              })}
              <span className="text-[11px] font-bold text-zinc-500">Color</span>
            </div>
          </div>
        </div>

        {/* Bottom Interactive Shoebox Dock */}
        <div className="px-5 pt-2 pb-0 grid grid-cols-[1fr_auto_1fr] items-end gap-2 bg-gradient-to-b from-white to-[#FAF9F7]">
          {/* Left: Price + Details */}
          <div className="pb-5">
            <p className="text-xl sm:text-2xl font-extrabold text-[#0E0E11] leading-none">
              {formatPKR(product.price)}
            </p>
            <p className="text-[11px] font-medium text-zinc-400 mt-1">Price</p>
            <Link
              to={`/product/${product.slug}`}
              onClick={closeQuickAdd}
              className="inline-block mt-2 text-[11px] font-bold text-[#9B7019] hover:underline"
            >
              Full Details →
            </Link>
          </div>

          {/* Center: Swipe Down Bag Pill + Open RJ Shoebox */}
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-semibold text-zinc-500 mb-2">
              {outOfStock ? 'Sold Out' : 'Swipe or tap'}
            </span>

            <button
              type="button"
              disabled={outOfStock || dropping}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              aria-label="Swipe down or tap to add to bag"
              style={{ transform: `translateY(${dragOffset}px)` }}
              className="relative z-20 -mb-6 w-14 h-24 rounded-full bg-[#0E0E11] hover:bg-zinc-800 disabled:bg-zinc-400 text-white shadow-xl flex flex-col items-center justify-between py-3 transition-transform cursor-pointer touch-none select-none"
            >
              <span className="w-9 h-9 rounded-full bg-white/12 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-white" />
              </span>
              <span className="flex flex-col items-center -space-y-1.5 pb-0.5">
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 animate-rj-chevron-1" />
                <ChevronDown className="w-3.5 h-3.5 text-zinc-200 animate-rj-chevron-2" />
                <ChevronDown className="w-3.5 h-3.5 text-white animate-rj-chevron-3" />
              </span>
            </button>

            <div className="relative z-10 pointer-events-none">
              <ShoeboxSvg active={dropping} />
            </div>
          </div>

          {/* Right: Quick WhatsApp Concierge */}
          <div className="pb-5 flex justify-end">
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              title="Order via WhatsApp"
              className="inline-flex flex-col items-center gap-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-800"
            >
              <span className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
