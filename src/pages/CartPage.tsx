import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Tag, Trash2, ArrowRight } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { useToast } from '../contexts/ToastContext';
import { apiRequest } from '../lib/api';
import { formatPKR } from '../lib/format';

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedCode, setAppliedCode] = useState('');

  const freeThreshold = Number(settings.free_delivery_threshold || 5000);
  const karachiFee = Number(settings.delivery_fee_karachi || 200);
  const estDelivery = subtotal >= freeThreshold ? 0 : karachiFee;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await apiRequest<{
        valid: boolean;
        coupon: { code: string; discount_amount: number };
      }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode, subtotal }),
      });
      setDiscount(res.coupon.discount_amount);
      setAppliedCode(res.coupon.code);
      showToast(`Coupon ${res.coupon.code} applied! Saved ${formatPKR(res.coupon.discount_amount)}`);
    } catch (err) {
      setDiscount(0);
      setAppliedCode('');
      showToast(err instanceof Error ? err.message : 'Invalid coupon', 'error');
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <ShoppingBag className="w-16 h-16 text-zinc-300 mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold text-zinc-900">Your Shopping Cart is Empty</h1>
        <p className="text-sm text-zinc-500 mt-2">
          Browse our Men&apos;s, Women&apos;s, Kids&apos;, Sports, and Casual footwear collections.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 mt-6 bg-zinc-950 text-amber-300 font-bold px-7 py-3 rounded-full hover:bg-zinc-800"
        >
          Start Shopping <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8 pb-24 md:pb-12">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mb-5 sm:mb-6">Shopping Bag</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2 space-y-3 sm:space-y-4">
          {items.map((item) => (
            <div
              key={`${item.product_id}-${item.size}-${item.color}`}
              className="bg-white rounded-2xl border border-zinc-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4 shadow-xs"
            >
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                <Link
                  to={`/product/${item.slug}`}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#F3F2EE] border border-black/5 p-2 shrink-0 flex items-center justify-center"
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.slug}`} className="font-bold text-sm sm:text-base text-zinc-900 hover:text-[#9B7019] line-clamp-1">
                    {item.name}
                  </Link>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Size: <strong>{item.size}</strong> • {item.color}
                  </p>
                  <p className="text-sm font-extrabold text-[#0E0E11] mt-1">{formatPKR(item.price)}</p>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                <div className="inline-flex items-center border border-zinc-200 rounded-xl">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.product_id, item.size, item.color, item.quantity - 1)}
                    className="p-2 hover:bg-zinc-100"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.product_id, item.size, item.color, item.quantity + 1)}
                    className="p-2 hover:bg-zinc-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-zinc-900 min-w-[84px] text-right">
                    {formatPKR(item.price * item.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.product_id, item.size, item.color)}
                    aria-label="Remove item"
                    className="text-zinc-400 hover:text-red-600 p-1.5"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-6 h-fit space-y-5 shadow-xs">
          <h2 className="text-lg font-extrabold text-zinc-950">Order Summary</h2>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Promo code (RJ10)"
                className="w-full border border-zinc-300 rounded-xl pl-9 pr-3 py-2 text-sm uppercase"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="bg-zinc-950 text-amber-300 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer"
            >
              Apply
            </button>
          </div>

          <div className="space-y-2 text-sm border-t border-zinc-100 pt-4">
            <div className="flex justify-between">
              <span className="text-zinc-600">Subtotal</span>
              <span className="font-bold">{formatPKR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({appliedCode})</span>
                <span className="font-bold">-{formatPKR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-600">Karachi Delivery</span>
              <span className="font-bold">{estDelivery === 0 ? 'FREE' : formatPKR(estDelivery)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-zinc-950 border-t border-zinc-200 pt-3">
              <span>Estimated Total</span>
              <span className="text-[#C81E24]">{formatPKR(Math.max(0, subtotal - discount + estDelivery))}</span>
            </div>
          </div>

          <Link
            to={appliedCode ? `/checkout?coupon=${appliedCode}` : '/checkout'}
            className="w-full block text-center bg-[#C81E24] hover:bg-[#A5161B] text-white font-extrabold py-3.5 rounded-xl shadow-md"
          >
            Proceed to Checkout →
          </Link>
        </div>
      </div>
    </div>
  );
}
