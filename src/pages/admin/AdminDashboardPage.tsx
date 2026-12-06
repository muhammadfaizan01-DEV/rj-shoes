import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  FolderTree,
  Mail,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatDateTime, formatPKR } from '../../lib/format';
import { useToast } from '../../contexts/ToastContext';
import { PageLoader } from '../../components/BrandLoader';
import type { AnalyticsData, OrderStatus } from '../../types';

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 border-amber-300 text-amber-900',
  confirmed: 'bg-blue-50 border-blue-300 text-blue-900',
  packed: 'bg-indigo-50 border-indigo-300 text-indigo-900',
  shipped: 'bg-purple-50 border-purple-300 text-purple-900',
  delivered: 'bg-emerald-50 border-emerald-300 text-emerald-900',
  cancelled: 'bg-red-50 border-red-300 text-red-800',
};

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    try {
      const res = await apiRequest<AnalyticsData>('/api/admin/analytics');
      setData(res);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleQuickStatus = async (orderId: number, status: OrderStatus) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      showToast(`Order status updated to ${status}`);
      void loadAnalytics();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  if (loading) {
    return <PageLoader label="Loading Store Analytics..." />;
  }

  if (!data) {
    return <div className="text-sm text-red-600">Unable to load dashboard analytics.</div>;
  }

  const { kpis } = data;

  return (
    <div className="space-y-6">
      {/* User-Friendly 1-Tap Quick Actions */}
      <section aria-label="Quick admin actions" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          to="/admin/products?add=1"
          className="bg-[#0E0E11] hover:bg-zinc-800 text-white rounded-2xl p-4 flex items-center gap-3 shadow-sm transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-[#C49A3A] text-[#0E0E11] flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold truncate">Add New Shoe</p>
            <p className="text-[11px] text-zinc-400 truncate">Naya product dalein</p>
          </div>
        </Link>

        <Link
          to="/admin/orders?status=pending"
          className="bg-white hover:bg-amber-50/50 border border-black/8 rounded-2xl p-4 flex items-center gap-3 shadow-xs transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-red-50 text-[#C81E24] flex items-center justify-center shrink-0 font-extrabold text-sm">
            {kpis.pendingOrders}
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-[#0E0E11] truncate">Pending Orders</p>
            <p className="text-[11px] text-zinc-500 truncate">Confirm &amp; dispatch</p>
          </div>
        </Link>

        <Link
          to="/admin/categories"
          className="bg-white hover:bg-zinc-50 border border-black/8 rounded-2xl p-4 flex items-center gap-3 shadow-xs transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-[#F3F2EE] text-[#0E0E11] flex items-center justify-center shrink-0">
            <FolderTree className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-[#0E0E11] truncate">Categories</p>
            <p className="text-[11px] text-zinc-500 truncate">Manage sections</p>
          </div>
        </Link>

        <Link
          to="/admin/settings"
          className="bg-white hover:bg-zinc-50 border border-black/8 rounded-2xl p-4 flex items-center gap-3 shadow-xs transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-[#F3F2EE] text-[#0E0E11] flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold text-[#0E0E11] truncate">Store Settings</p>
            <p className="text-[11px] text-zinc-500 truncate">WhatsApp &amp; fees</p>
          </div>
        </Link>
      </section>

      {/* Tight 2x2 Mobile / 4-col Desktop KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-zinc-200 border-t-4 border-t-emerald-500 p-4 sm:p-5 rj-card-elevated">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase">Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-zinc-950 mt-2 truncate">
            {formatPKR(kpis.totalRevenue)}
          </p>
          <p className="text-[11px] text-emerald-700 mt-1 font-medium truncate">Active sales</p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 border-t-4 border-t-[#C81E24] p-4 sm:p-5 rj-card-elevated">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase">Orders</span>
            <div className="w-8 h-8 rounded-xl bg-red-50 text-[#C81E24] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-zinc-950 mt-2">{kpis.totalOrders}</p>
          <p className="text-[11px] text-amber-700 mt-1 font-semibold truncate">
            {kpis.pendingOrders} pending • {kpis.deliveredOrders} done
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 border-t-4 border-t-amber-400 p-4 sm:p-5 rj-card-elevated">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase">Products</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-zinc-950 mt-2">{kpis.totalProducts}</p>
          <p className="text-[11px] text-zinc-500 mt-1 truncate">
            {kpis.lowStockCount} low stock
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 border-t-4 border-t-blue-500 p-4 sm:p-5 rj-card-elevated">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-zinc-500 uppercase">Inbox</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-zinc-950 mt-2">{kpis.unreadMessages}</p>
          <Link to="/admin/messages" className="text-[11px] text-blue-700 font-semibold hover:underline mt-1 inline-block">
            Open Inbox →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders: Mobile Cards + Desktop Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-zinc-950">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-bold text-[#C81E24] hover:underline">
              View All →
            </Link>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {data.recentOrders.map((ord) => (
              <div key={ord.id} className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono font-extrabold text-xs text-zinc-950">{ord.order_number}</p>
                    <p className="text-[11px] text-zinc-500">{formatDateTime(ord.created_at)}</p>
                  </div>
                  <span className="font-extrabold text-sm text-[#C81E24]">{formatPKR(ord.total_amount)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-zinc-800 truncate">
                    {ord.customer_name} • {ord.city}
                  </span>
                </div>
                <select
                  value={ord.status}
                  onChange={(e) => handleQuickStatus(ord.id, e.target.value as OrderStatus)}
                  className={`w-full border rounded-xl px-3 py-2 text-xs font-bold capitalize ${
                    STATUS_BADGE[ord.status] || 'bg-white border-zinc-300'
                  }`}
                >
                  <option value="pending">pending</option>
                  <option value="confirmed">confirmed</option>
                  <option value="packed">packed</option>
                  <option value="shipped">shipped</option>
                  <option value="delivered">delivered</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500 text-xs">
                  <th className="py-2 pr-3">Order #</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.recentOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-xs">
                      {ord.order_number}
                      <span className="block text-[10px] font-sans font-normal text-zinc-400">
                        {formatDateTime(ord.created_at)}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-zinc-900">{ord.customer_name}</p>
                      <p className="text-xs text-zinc-500">{ord.city}</p>
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-[#C81E24]">{formatPKR(ord.total_amount)}</td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={ord.status}
                        onChange={(e) => handleQuickStatus(ord.id, e.target.value as OrderStatus)}
                        className={`border rounded-lg px-2.5 py-1 text-xs font-bold capitalize cursor-pointer ${
                          STATUS_BADGE[ord.status] || 'bg-zinc-50 border-zinc-300'
                        }`}
                      >
                        <option value="pending">pending</option>
                        <option value="confirmed">confirmed</option>
                        <option value="packed">packed</option>
                        <option value="shipped">shipped</option>
                        <option value="delivered">delivered</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Top Products & Low Stock */}
        <div className="space-y-4 sm:space-y-6">
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs">
            <h3 className="font-extrabold text-zinc-950 flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-emerald-600" /> Top Selling Shoes
            </h3>
            {data.topProducts.length === 0 ? (
              <p className="text-xs text-zinc-500">No sales data yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.topProducts.map((tp) => (
                  <div key={tp.product_name} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-800 truncate pr-2">{tp.product_name}</span>
                    <span className="shrink-0 font-bold text-zinc-900">
                      {tp.units_sold} sold ({formatPKR(tp.revenue)})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs">
            <h3 className="font-extrabold text-zinc-950 flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Low Stock Alerts (≤ 5)
            </h3>
            {data.lowStockItems.length === 0 ? (
              <p className="text-xs text-emerald-700 font-medium">All products are well stocked!</p>
            ) : (
              <div className="space-y-2">
                {data.lowStockItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs bg-amber-50 p-2 rounded-lg">
                    <span className="font-semibold text-zinc-900 truncate">{item.name}</span>
                    <span className="font-extrabold text-red-600">{item.stock} left</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
