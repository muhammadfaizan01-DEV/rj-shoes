import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Package, Search, Truck, XCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateTime, formatPKR } from '../lib/format';
import type { Order, OrderItem, OrderStatus } from '../types';

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ order: Order; items: OrderItem[] } | null>(null);

  const performLookup = async (ord: string, ph: string) => {
    if (!ord.trim() || !ph.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ order: Order; items: OrderItem[] }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(ord.trim())}&phone=${encodeURIComponent(ph.trim())}`
      );
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const o = searchParams.get('orderNumber');
    const p = searchParams.get('phone');
    if (o && p) {
      void performLookup(o, p);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderNumber, phone);
  };

  const currentStepIdx = result ? STEPS.findIndex((s) => s.key === result.order.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
          <Truck className="w-3.5 h-3.5" /> Live Order Status
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-3">Track Your RJ Shoes Order</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Enter your Order Number (e.g. <code className="bg-zinc-100 px-1.5 py-0.5 rounded">RJ-2026-1001</code>) and phone number.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-bold text-zinc-700 mb-1">Order Number *</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="RJ-2026-1001"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm uppercase"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-zinc-700 mb-1">Phone Number *</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03001234567"
            className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-zinc-950 hover:bg-zinc-800 text-amber-300 font-bold py-2.5 px-5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          {loading ? 'Checking...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm font-medium text-center">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-4">
            <div>
              <p className="text-xs text-zinc-500">Order Number</p>
              <h2 className="text-xl font-extrabold font-mono text-zinc-950">{result.order.order_number}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Placed on {formatDateTime(result.order.created_at)}</p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-amber-100 text-amber-900">
                {result.order.status}
              </span>
              <p className="text-base font-extrabold text-[#C81E24] mt-1">
                {formatPKR(result.order.total_amount)} ({result.order.payment_status})
              </p>
            </div>
          </div>

          {result.order.status === 'cancelled' ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-red-800 text-sm">
              <XCircle className="w-5 h-5 shrink-0" />
              <span>This order has been cancelled. Contact 03222178251 for assistance.</span>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-1 sm:gap-2">
              {STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div key={step.key} className="text-center px-0.5">
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 mx-auto rounded-full flex items-center justify-center border-2 ${
                        done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-400'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Package className="w-4 h-4" />}
                    </div>
                    <p className={`mt-1.5 text-[10px] sm:text-xs font-bold leading-tight ${done ? 'text-zinc-900' : 'text-zinc-400'}`}>
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2 border-t border-zinc-100 pt-4">
            <h3 className="text-sm font-bold text-zinc-900">Items Ordered</h3>
            {result.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm py-1.5">
                <span className="text-zinc-700">
                  {item.product_name} (Size {item.size || 'Std'}) × {item.quantity}
                </span>
                <span className="font-bold">{formatPKR(item.line_total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
