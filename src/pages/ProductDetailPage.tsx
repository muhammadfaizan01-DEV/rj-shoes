import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { buildWhatsAppUrl, calcDiscountPercent, formatDateTime, formatPKR, getColorHex } from '../lib/format';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useSettings } from '../contexts/SettingsContext';
import { useToast } from '../contexts/ToastContext';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { ProductCard } from '../components/ProductCard';
import { PageLoader } from '../components/BrandLoader';
import { ShoeboxSvg } from '../components/QuickAddModal';
import type { Product, Review } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedImage, setSelectedImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [droppingMobile, setDroppingMobile] = useState(false);

  // Review form
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('Karachi');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    apiRequest<{ product: Product; reviews: Review[]; related: Product[] }>(`/api/products/${slug}`)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setReviews(res.reviews);
        setRelated(res.related);
        setSelectedImage(res.product.image_url);
        setSelectedSize(res.product.sizes[0] || '8');
        setSelectedColor(res.product.colors[0] || 'Default');
        setQuantity(1);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <PageLoader label="Loading Shoe Details..." />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-zinc-900">Product Not Found</h1>
        <p className="text-zinc-500 mt-2">This shoe may have been removed or is unavailable.</p>
        <Link to="/shop" className="inline-block mt-5 bg-zinc-950 text-amber-300 font-bold px-6 py-2.5 rounded-full">
          Back to Shop
        </Link>
      </div>
    );
  }

  const discount = calcDiscountPercent(product.price, product.compare_at_price);
  const saved = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const gallery = product.gallery.length > 0 ? product.gallery : [product.image_url];

  const handleAddToCart = () => {
    if (outOfStock) return;
    addToCart(product, { size: selectedSize, color: selectedColor, quantity });
    showToast(`Added ${quantity}x ${product.name} (Size ${selectedSize}) to cart`);
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addToCart(product, { size: selectedSize, color: selectedColor, quantity, openDrawer: false });
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    setRevSubmitting(true);
    try {
      const res = await apiRequest<{ reviews: Review[]; rating: number; review_count: number }>(
        `/api/products/${product.slug}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            customer_name: revName,
            city: revCity,
            rating: revRating,
            comment: revComment,
          }),
        }
      );
      setReviews(res.reviews);
      setProduct({ ...product, rating: res.rating, review_count: res.review_count });
      setRevName('');
      setRevComment('');
      showToast('Shukriya! Your review has been published.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to post review', 'error');
    } finally {
      setRevSubmitting(false);
    }
  };

  const waOrderUrl = buildWhatsAppUrl(
    settings.whatsapp_intl,
    `Assalam-o-Alaikum RJ Shoes! Main yeh shoe order karna chahta/chahti hoon:\nProduct: ${product.name}\nSize: ${selectedSize}\nColor: ${selectedColor}\nQuantity: ${quantity}\nPrice: ${formatPKR(product.price * quantity)}`
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-zinc-500 flex items-center gap-2">
        <Link to="/" className="hover:text-zinc-900">Home</Link>
        <span>/</span>
        <Link to={`/shop?category=${product.category_slug}`} className="hover:text-zinc-900">
          {product.category_name}
        </Link>
        <span>/</span>
        <span className="text-zinc-900 font-semibold truncate">{product.name}</span>
      </nav>

      {/* Mobile App-Style Interactive Shoebox Stage (< lg) */}
      <div className="lg:hidden bg-white rounded-[32px] border border-black/8 shadow-sm overflow-hidden">
        <div className="px-5 pt-5 pb-2 text-center">
          <h1 className="text-xl font-extrabold text-[#0E0E11]">{product.name}</h1>
          <p className="text-xs text-zinc-400 font-medium">
            {product.category_name}
            {product.urdu_name ? ` • ${product.urdu_name}` : ''}
          </p>
        </div>

        <div className="px-4 py-3 grid grid-cols-[50px_1fr_50px] items-center gap-2 min-h-[250px]">
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-bold text-zinc-500">Size</span>
            {(product.sizes.length > 0 ? product.sizes.slice(0, 5) : ['7', '8', '9', '10']).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`w-10 h-9 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  selectedSize === size
                    ? 'bg-[#0E0E11] text-white border-[#0E0E11] shadow'
                    : 'bg-white text-zinc-700 border-zinc-200'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          <div className="relative h-52 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center font-display font-bold text-[92px] text-zinc-900/[0.045] select-none pointer-events-none"
            >
              RJ
            </span>
            <img
              src={selectedImage || product.image_url}
              alt={product.name}
              className={`relative z-10 max-h-44 w-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.04] transition-all duration-400 ${
                droppingMobile ? 'translate-y-24 scale-[0.45] opacity-0 rotate-0' : '-rotate-[18deg]'
              }`}
            />
          </div>

          <div className="flex flex-col items-center justify-between h-full py-1">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-bold text-zinc-500">Fav</span>
              <button
                type="button"
                onClick={() => {
                  const now = toggleWishlist(product.id);
                  showToast(now ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
                }}
                aria-label="Save to wishlist"
                className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                  saved ? 'bg-red-50 border-red-200 text-red-600' : 'bg-white border-zinc-200 text-zinc-700'
                }`}
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-red-600' : ''}`} />
              </button>
            </div>

            <div className="flex flex-col items-center gap-1.5 mt-3">
              {(product.colors.length > 0 ? product.colors.slice(0, 3) : ['Black']).map((color) => (
                <button
                  key={color}
                  type="button"
                  title={color}
                  onClick={() => setSelectedColor(color)}
                  className={`w-10 h-9 rounded-xl border flex items-center justify-center bg-white ${
                    selectedColor === color ? 'border-[#0E0E11] ring-1 ring-[#0E0E11]' : 'border-zinc-200'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-sm border border-black/15"
                    style={{ backgroundColor: getColorHex(color) }}
                  />
                </button>
              ))}
              <span className="text-[11px] font-bold text-zinc-500">Color</span>
            </div>
          </div>
        </div>

        <div className="px-5 pt-2 pb-0 grid grid-cols-[1fr_auto_1fr] items-end gap-2 bg-gradient-to-b from-white to-[#FAF9F7]">
          <div className="pb-5">
            <p className="text-xl font-extrabold text-[#0E0E11] leading-none">{formatPKR(product.price)}</p>
            <p className="text-[11px] text-zinc-400 mt-1">Price</p>
            <button
              type="button"
              onClick={() => setSizeGuideOpen(true)}
              className="mt-2 text-[11px] font-bold text-[#9B7019] underline"
            >
              Size Guide
            </button>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[11px] font-semibold text-zinc-500 mb-2">
              {outOfStock ? 'Sold Out' : 'Tap to drop'}
            </span>
            <button
              type="button"
              disabled={outOfStock || droppingMobile}
              onClick={() => {
                if (outOfStock || droppingMobile) return;
                setDroppingMobile(true);
                setTimeout(() => {
                  handleAddToCart();
                  setDroppingMobile(false);
                }, 400);
              }}
              aria-label="Drop shoe into bag"
              className="relative z-20 -mb-6 w-14 h-24 rounded-full bg-[#0E0E11] text-white shadow-xl flex flex-col items-center justify-between py-3 cursor-pointer"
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
              <ShoeboxSvg active={droppingMobile} />
            </div>
          </div>

          <div className="pb-5 flex justify-end">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="bg-[#0E0E11] text-white text-[11px] font-bold px-3.5 py-2.5 rounded-xl"
            >
              Buy COD →
            </button>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-100 space-y-2 text-xs text-zinc-600">
          <p className="leading-relaxed">{product.description}</p>
          <a
            href={waOrderUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full mt-2 bg-[#0F6F2E] text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" /> Order via WhatsApp
          </a>
        </div>
      </div>

      {/* Desktop Studio Product Section (lg+) */}
      <div className="hidden lg:grid grid-cols-2 gap-10 bg-white rounded-3xl border border-black/8 p-8 shadow-sm">
        {/* Gallery */}
        <div className="space-y-4">
          <div className="relative bg-[#F3F2EE] rounded-2xl border border-black/5 aspect-[4/3] flex items-center justify-center p-8 overflow-hidden">
            {discount > 0 && (
              <span className="absolute top-4 left-4 bg-[#0E0E11] text-white text-xs font-extrabold px-3 py-1 rounded-full shadow">
                Save {discount}%
              </span>
            )}
            <img
              src={selectedImage || product.image_url}
              alt={product.name}
              className="w-full h-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.04]"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {gallery.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-xl border p-1.5 bg-[#F3F2EE] shrink-0 ${
                    selectedImage === img ? 'border-[#C49A3A] ring-2 ring-[#C49A3A]/50' : 'border-zinc-200'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-contain mix-blend-multiply" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9B7019] bg-amber-50 px-3 py-1 rounded-full">
              {product.category_name}
            </span>
            <span className="text-xs text-zinc-400 font-mono">SKU: {product.sku}</span>
          </div>

          <h1 className="mt-3 text-3xl font-extrabold text-[#0E0E11]">{product.name}</h1>
          {product.urdu_name && (
            <p className="font-urdu text-base text-zinc-500">{product.urdu_name}</p>
          )}

          <div className="mt-3 flex items-center gap-3">
            <div className="flex items-center gap-1 text-[#C49A3A]">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(product.rating) ? 'fill-[#C49A3A] text-[#C49A3A]' : 'text-zinc-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-semibold text-zinc-700">
              {product.rating.toFixed(1)} ({product.review_count} reviews)
            </span>
            <span className="text-zinc-300">|</span>
            {outOfStock ? (
              <span className="text-xs font-bold text-red-600">Out of Stock</span>
            ) : (
              <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> In Stock ({product.stock} pairs)
              </span>
            )}
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-[#0E0E11]">{formatPKR(product.price)}</span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <>
                <span className="text-lg text-zinc-400 line-through">
                  {formatPKR(product.compare_at_price)}
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  You Save {formatPKR(product.compare_at_price - product.price)}
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm text-zinc-600 leading-relaxed">{product.description}</p>

          {product.sizes.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-zinc-900">
                  Select Size: <span className="text-[#9B7019]">{selectedSize}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-zinc-600 hover:text-[#0E0E11] underline cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5" /> Size Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[44px] px-3.5 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                      selectedSize === size
                        ? 'bg-[#0E0E11] text-white border-[#0E0E11] shadow'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:border-[#C49A3A]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.colors.length > 0 && (
            <div className="mt-5">
              <span className="text-sm font-bold text-zinc-900 block mb-2">
                Color: <span className="text-zinc-600 font-medium">{selectedColor}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      selectedColor === color
                        ? 'bg-[#F3F2EE] border-[#0E0E11] text-[#0E0E11]'
                        : 'bg-white border-zinc-300 text-zinc-600'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-black/15"
                      style={{ backgroundColor: getColorHex(color) }}
                    />
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center border border-zinc-300 rounded-xl bg-zinc-50">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-3 hover:bg-zinc-200 rounded-l-xl"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 font-bold text-sm">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                aria-label="Increase quantity"
                className="p-3 hover:bg-zinc-200 rounded-r-xl"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="flex-1 min-w-[160px] bg-[#0E0E11] hover:bg-zinc-800 disabled:bg-zinc-300 text-white font-bold py-3.5 px-5 rounded-xl flex items-center justify-center gap-2 shadow cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#E5C67B]" />
              <span>Add to Bag</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const now = toggleWishlist(product.id);
                showToast(now ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
              }}
              aria-label="Save to wishlist"
              className={`p-3.5 rounded-xl border cursor-pointer ${
                saved
                  ? 'bg-red-50 border-red-300 text-red-600'
                  : 'bg-white border-zinc-300 text-zinc-600 hover:border-zinc-500'
              }`}
            >
              <Heart className={`w-5 h-5 ${saved ? 'fill-red-600' : ''}`} />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="w-full bg-[#C49A3A] hover:bg-[#B0882E] disabled:bg-zinc-300 text-[#0E0E11] font-extrabold py-3.5 rounded-xl shadow-sm cursor-pointer"
            >
              Buy Now — Cash on Delivery →
            </button>
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full bg-[#0F6F2E] hover:bg-[#0B5724] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              Order via WhatsApp
            </a>
          </div>

          <div className="mt-6 pt-5 border-t border-zinc-200 grid grid-cols-2 gap-3 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#9B7019] shrink-0" />
              <span>Same/Next-Day Delivery in Karachi</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>7-Day Easy Size Exchange</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-6 space-y-5">
          <h2 className="text-xl font-extrabold text-zinc-950">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-zinc-500">No reviews yet. Be the first to share your feedback!</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="pb-4 border-b border-zinc-100 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-zinc-900">{rev.customer_name}</p>
                      <p className="text-xs text-zinc-400">{rev.city} • {formatDateTime(rev.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${n <= rev.rating ? 'fill-amber-400' : 'text-zinc-200'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-zinc-700">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4 h-fit"
        >
          <h3 className="text-lg font-extrabold text-zinc-950">Write a Review</h3>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Your Name *</label>
            <input
              type="text"
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="e.g. Bilal Ahmed"
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">City</label>
              <input
                type="text"
                value={revCity}
                onChange={(e) => setRevCity(e.target.value)}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Rating</label>
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
              >
                <option value={5}>5 Stars ★★★★★</option>
                <option value={4}>4 Stars ★★★★</option>
                <option value={3}>3 Stars ★★★</option>
                <option value={2}>2 Stars ★★</option>
                <option value={1}>1 Star ★</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Review *</label>
            <textarea
              required
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share your experience with quality & comfort..."
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={revSubmitting}
            className="w-full bg-zinc-950 hover:bg-zinc-800 text-amber-300 font-bold py-2.5 rounded-xl text-sm cursor-pointer"
          >
            {revSubmitting ? 'Submitting...' : 'Post Review'}
          </button>
        </form>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="text-xl font-extrabold text-zinc-950 mb-4">You May Also Like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </div>
  );
}
