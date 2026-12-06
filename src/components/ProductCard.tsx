import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../types';
import { calcDiscountPercent, formatPKR } from '../lib/format';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useToast } from '../contexts/ToastContext';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, openQuickAdd } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { showToast } = useToast();

  const discount = calcDiscountPercent(product.price, product.compare_at_price);
  const saved = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;
  const quickSizes = product.sizes.slice(0, 5);

  const handleQuickSizeAdd = (chosenSize: string) => {
    if (outOfStock) return;
    addToCart(product, { size: chosenSize, color: product.colors[0] || 'Default' });
    showToast(`Added "${product.name}" (Size ${chosenSize}) to bag`);
  };

  const handleOpenBox = () => {
    if (outOfStock) return;
    openQuickAdd(product);
  };

  const handleWish = () => {
    const nowSaved = toggleWishlist(product.id);
    showToast(nowSaved ? `Saved "${product.name}" to wishlist` : 'Removed from wishlist', 'info');
  };

  return (
    <article className="group flex flex-col">
      {/* Seamless Warm-Stone Studio Image Container */}
      <div className="relative rounded-2xl bg-[#F3F2EE] border border-black/5 aspect-[4/3.6] p-5 flex items-center justify-center overflow-hidden transition-colors duration-300 group-hover:bg-[#ECEAE3]">
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
          {discount > 0 && (
            <span className="bg-[#0E0E11] text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide">
              -{discount}%
            </span>
          )}
          {product.badge && (
            <span className="bg-white/85 backdrop-blur-sm text-[#0E0E11] border border-black/8 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
              {product.badge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleWish}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all border cursor-pointer ${
            saved
              ? 'bg-white border-red-200 text-red-600 shadow-sm'
              : 'bg-white/80 backdrop-blur-sm border-black/8 text-zinc-500 hover:text-[#0E0E11] hover:bg-white'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-red-600' : ''}`} />
        </button>

        <Link to={`/product/${product.slug}`} className="w-full h-full flex items-center justify-center">
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.04] group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        </Link>

        {/* Desktop Quick-Size Hover Bar */}
        {!outOfStock && quickSizes.length > 0 && (
          <div className="hidden lg:flex absolute inset-x-3 bottom-3 z-10 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200 bg-white/92 backdrop-blur-md border border-black/8 rounded-xl px-2.5 py-2 items-center justify-between gap-1.5 shadow-lg">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 pl-1">
              Quick Add:
            </span>
            <div className="flex items-center gap-1">
              {quickSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => handleQuickSizeAdd(size)}
                  className="min-w-[26px] h-6 px-1.5 rounded-md bg-[#F3F2EE] hover:bg-[#0E0E11] hover:text-white text-[11px] font-bold text-[#0E0E11] transition-colors cursor-pointer"
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        {outOfStock && (
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-[#0E0E11] text-white text-[11px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Editorial Product Details */}
      <div className="pt-3.5 flex flex-col flex-1 text-left">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400 truncate">
            {product.category_name}
          </span>
          <div className="flex items-center gap-1 text-[11px] shrink-0">
            <Star className="w-3 h-3 fill-[#C49A3A] text-[#C49A3A]" />
            <span className="font-bold text-zinc-700">{product.rating.toFixed(1)}</span>
          </div>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="mt-1 font-bold text-[#0E0E11] hover:text-[#9B7019] transition-colors line-clamp-1 text-sm sm:text-[15px]"
        >
          {product.name}
        </Link>

        {product.urdu_name && (
          <p className="font-urdu text-xs text-zinc-500 -mt-0.5">{product.urdu_name}</p>
        )}

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-base font-extrabold text-[#0E0E11]">{formatPKR(product.price)}</span>
          {product.compare_at_price && product.compare_at_price > product.price && (
            <span className="text-xs text-zinc-400 line-through">
              {formatPKR(product.compare_at_price)}
            </span>
          )}
        </div>

        <div className="mt-auto pt-3">
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleOpenBox}
            className="w-full bg-white hover:bg-[#0E0E11] text-[#0E0E11] hover:text-white border border-black/15 hover:border-[#0E0E11] disabled:bg-zinc-200 disabled:text-zinc-400 rounded-full py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Add to Bag</span>
            <span className="font-urdu text-[11px] opacity-75 hidden sm:inline">کارٹ میں شامل</span>
          </button>
        </div>
      </div>
    </article>
  );
}
