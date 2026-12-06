import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatPKR } from '../../lib/format';
import { useToast } from '../../contexts/ToastContext';
import type { Coupon } from '../../types';

export function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrder, setMinOrder] = useState('1500');

  const loadCoupons = useCallback(async () => {
    try {
      const res = await apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons');
      setCoupons(res.coupons);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code,
          discount_type: discountType,
          discount_value: Number(discountValue),
          min_order_amount: Number(minOrder) || 0,
        }),
      });
      showToast(`Coupon ${code.toUpperCase()} created`);
      setCode('');
      void loadCoupons();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create coupon', 'error');
    }
  };

  const toggleActive = async (c: Coupon) => {
    await apiRequest(`/api/admin/coupons/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: !c.is_active }),
    });
    void loadCoupons();
  };

  const removeCoupon = async (id: number) => {
    await apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    showToast('Coupon deleted');
    void loadCoupons();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-zinc-950">Promo Coupons</h2>
        <p className="text-xs text-zinc-500">Create and toggle discount codes for checkout</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 h-fit">
          <h3 className="font-extrabold text-zinc-950 flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-600" /> Create Coupon
          </h3>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Coupon Code *</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="EID20"
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm uppercase font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm bg-white"
              >
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (PKR)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">Value *</label>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">Minimum Order (PKR)</label>
            <input
              type="number"
              min={0}
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-zinc-950 text-amber-300 font-bold py-2.5 rounded-xl text-xs cursor-pointer"
          >
            Create Coupon
          </button>
        </form>

        {/* Mobile Coupon Cards (< md) */}
        <div className="md:hidden space-y-3">
          {coupons.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-extrabold text-base text-zinc-950">{c.code}</span>
                <span className="font-extrabold text-sm text-[#C81E24]">
                  {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `${formatPKR(c.discount_value)} OFF`}
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                Min Order: <strong>{formatPKR(c.min_order_amount)}</strong> • Used: <strong>{c.usage_count}×</strong>
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => toggleActive(c)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-600'
                  }`}
                >
                  {c.is_active ? 'Active ✓' : 'Disabled'}
                </button>
                <button
                  type="button"
                  onClick={() => removeCoupon(c.id)}
                  className="text-red-600 hover:bg-red-50 px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block lg:col-span-2 bg-white rounded-2xl border border-zinc-200 overflow-hidden h-fit">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Discount</th>
                <th className="py-3 px-4">Min Order</th>
                <th className="py-3 px-4">Used</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-mono font-extrabold text-zinc-950">{c.code}</td>
                  <td className="py-3 px-4 font-bold text-[#C81E24]">
                    {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `${formatPKR(c.discount_value)} OFF`}
                  </td>
                  <td className="py-3 px-4">{formatPKR(c.min_order_amount)}</td>
                  <td className="py-3 px-4">{c.usage_count}×</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      {c.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => removeCoupon(c.id)}
                      className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
