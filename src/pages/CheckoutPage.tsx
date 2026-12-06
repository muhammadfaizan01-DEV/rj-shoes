import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Banknote, CheckCircle2, Copy, MessageCircle, ShieldCheck, Tag } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { useToast } from '../contexts/ToastContext';
import { apiRequest } from '../lib/api';
import { buildWhatsAppUrl, formatPKR } from '../lib/format';
import type { Order } from '../types';

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Karachi');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [couponInput, setCouponInput] = useState(searchParams.get('coupon') || '');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const freeThreshold = Number(settings.free_delivery_threshold || 5000);
  const karachiFee = Number(settings.delivery_fee_karachi || 200);
  const nationwideFee = Number(settings.delivery_fee_nationwide || 300);
  const deliveryFee =
    subtotal >= freeThreshold ? 0 : city.toLowerCase() === 'karachi' ? karachiFee : nationwideFee;
  const finalTotal = Math.max(0, subtotal - discountAmount + deliveryFee);

  const validateCoupon = async (codeToTest: string) => {
    if (!codeToTest.trim()) return;
    try {
      const res = await apiRequest<{
        coupon: { code: string; discount_amount: number };
      }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: codeToTest, subtotal }),
      });
      setAppliedCoupon(res.coupon.code);
      setDiscountAmount(res.coupon.discount_amount);
      showToast(`Promo code ${res.coupon.code} applied!`);
    } catch (err) {
      setAppliedCoupon('');
      setDiscountAmount(0);
      showToast(err instanceof Error ? err.message : 'Invalid coupon code', 'error');
    }
  };

  useEffect(() => {
    const initial = searchParams.get('coupon');
    if (initial && subtotal > 0) {
      void validateCoupon(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: name,
          customer_phone: phone,
          customer_email: email,
          city,
          area,
          address,
          notes,
          payment_method: 'cod',
          coupon_code: appliedCoupon,
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            size: i.size,
            color: i.color,
          })),
        }),
      });
      setCompletedOrder(res.order);
      clearCart();
      showToast(`Order ${res.order.order_number} placed successfully!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    const waConfirm = buildWhatsAppUrl(
      settings.whatsapp_intl,
      `Assalam-o-Alaikum RJ Shoes! Mera Order Confirm kar dein:\nOrder #: ${completedOrder.order_number}\nName: ${completedOrder.customer_name}\nCity: ${completedOrder.city}\nTotal: ${formatPKR(completedOrder.total_amount)}`
    );

    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl border border-zinc-200 p-8 text-center shadow-lg space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Order Confirmed</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-1">
              Shukriya, {completedOrder.customer_name}!
            </h1>
            <p className="text-sm text-zinc-600 mt-1">
              Your Cash on Delivery order has been received and is now being prepared.
            </p>
          </div>

          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-left">
              <p className="text-xs text-zinc-500">Order Number</p>
              <p className="text-xl font-extrabold text-zinc-950 font-mono">{completedOrder.order_number}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(completedOrder.order_number);
                showToast('Order number copied');
              }}
              className="inline-flex items-center gap-1.5 bg-white border border-zinc-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-zinc-100 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy ID
            </button>
          </div>

          <div className="text-sm text-left bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-1">
            <p><strong>Delivery Address:</strong> {completedOrder.address}, {completedOrder.area ? `${completedOrder.area}, ` : ''}{completedOrder.city}</p>
            <p><strong>Phone:</strong> {completedOrder.customer_phone}</p>
            <p><strong>Total Payable (COD):</strong> <span className="text-[#C81E24] font-extrabold">{formatPKR(completedOrder.total_amount)}</span></p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/track-order?orderNumber=${completedOrder.order_number}&phone=${encodeURIComponent(completedOrder.customer_phone)}`}
              className="bg-zinc-950 text-amber-300 font-bold px-6 py-3 rounded-xl text-sm"
            >
              Track Order Status →
            </Link>
            <a
              href={waConfirm}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-[#0F6F2E] text-white font-bold px-6 py-3 rounded-xl text-sm"
            >
              <MessageCircle className="w-4 h-4" /> Send Confirmation on WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-zinc-900">Your cart is empty</h1>
        <p className="text-sm text-zinc-500 mt-2">Add shoes to your cart before checking out.</p>
        <Link to="/shop" className="inline-block mt-5 bg-zinc-950 text-amber-300 font-bold px-6 py-2.5 rounded-full">
          Browse Shoes
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8 pb-24 md:pb-12">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mb-6">Checkout — Cash on Delivery</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-zinc-950">1. Customer &amp; Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Muhammad Ali"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Mobile / WhatsApp Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
                >
                  <option value="Karachi">Karachi (Same/Next Day)</option>
                  <option value="Lahore">Lahore</option>
                  <option value="Islamabad">Islamabad</option>
                  <option value="Rawalpindi">Rawalpindi</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Faisalabad">Faisalabad</option>
                  <option value="Multan">Multan</option>
                  <option value="Peshawar">Peshawar</option>
                  <option value="Quetta">Quetta</option>
                  <option value="Other">Other City</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Area / Sector</label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Gulshan, DHA, Saddar"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ali@example.com"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Complete Delivery Address *</label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House #, Street #, Block / Landmark..."
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Order Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any delivery timing preference..."
                className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-zinc-950">2. Payment Method</h2>
              <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                Cash on Delivery Only
              </span>
            </div>

            <div className="border-2 border-emerald-600 bg-emerald-50/50 rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Banknote className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sm text-zinc-950">Cash on Delivery (COD)</p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Pay cash at your doorstep when you receive your shoes. <span className="font-urdu">کیش آن ڈیلیوری</span>
                  </p>
                </div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-6 h-fit space-y-5 shadow-xs">
          <h2 className="text-lg font-extrabold text-zinc-950">Order Summary</h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.product_id}-${item.size}-${item.color}`}
                className="flex items-center gap-3 text-sm"
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-12 h-12 rounded-lg bg-zinc-50 border border-zinc-100 object-contain p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-zinc-900 truncate">{item.name}</p>
                  <p className="text-xs text-zinc-500">
                    Size {item.size} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-zinc-900">{formatPKR(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t border-zinc-100">
            <div className="relative flex-1">
              <Tag className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon (RJ10)"
                className="w-full border border-zinc-300 rounded-xl pl-9 pr-3 py-2 text-sm uppercase"
              />
            </div>
            <button
              type="button"
              onClick={() => validateCoupon(couponInput)}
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
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({appliedCoupon})</span>
                <span className="font-bold">-{formatPKR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-600">Delivery ({city})</span>
              <span className="font-bold">{deliveryFee === 0 ? 'FREE' : formatPKR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-zinc-950 border-t border-zinc-200 pt-3">
              <span>Total Payable</span>
              <span className="text-[#C81E24]">{formatPKR(finalTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#C81E24] hover:bg-[#A5161B] disabled:bg-zinc-400 text-white font-extrabold py-3.5 rounded-xl shadow-md cursor-pointer"
          >
            {submitting ? 'Placing Order...' : `Confirm Order (${formatPKR(finalTotal)})`}
          </button>

          <p className="text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            100% Original Quality &amp; 7-Day Size Exchange Guarantee
          </p>
        </div>
      </form>
    </div>
  );
}
