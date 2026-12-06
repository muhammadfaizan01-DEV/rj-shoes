import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Eye, MessageCircle, Phone, Printer, Search, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { buildWhatsAppUrl, formatDateTime, formatPKR } from '../../lib/format';
import { useToast } from '../../contexts/ToastContext';
import { PageLoader } from '../../components/BrandLoader';
import type { Order, OrderStatus } from '../../types';

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 border-amber-300 text-amber-900',
  confirmed: 'bg-blue-50 border-blue-300 text-blue-900',
  packed: 'bg-indigo-50 border-indigo-300 text-indigo-900',
  shipped: 'bg-purple-50 border-purple-300 text-purple-900',
  delivered: 'bg-emerald-50 border-emerald-300 text-emerald-900',
  cancelled: 'bg-red-50 border-red-300 text-red-800',
};

const NEXT_STEP: Partial<
  Record<OrderStatus, { label: string; status: OrderStatus; payment_status?: 'paid' }>
> = {
  pending: { label: 'Confirm Order', status: 'confirmed' },
  confirmed: { label: 'Mark Packed', status: 'packed' },
  packed: { label: 'Mark Shipped', status: 'shipped' },
  shipped: { label: 'Mark Delivered', status: 'delivered', payment_status: 'paid' },
};

const STATUS_LIST: Array<'all' | OrderStatus> = [
  'all',
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = (searchParams.get('status') as 'all' | OrderStatus) || 'all';

  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>(
    STATUS_LIST.includes(initialStatus) ? initialStatus : 'all'
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest<{ orders: Order[] }>(`/api/admin/orders?${params.toString()}`);
      setOrders(res.orders);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (selectedOrder && !d.open) d.showModal();
    else if (!selectedOrder && d.open) d.close();
  }, [selectedOrder]);

  const handleFilterChange = (st: 'all' | OrderStatus) => {
    setStatusFilter(st);
    const next = new URLSearchParams(searchParams);
    if (st === 'all') next.delete('status');
    else next.set('status', st);
    setSearchParams(next, { replace: true });
  };

  const updateOrder = async (
    orderId: number,
    updates: { status?: OrderStatus; payment_status?: 'unpaid' | 'paid' }
  ) => {
    try {
      const res = await apiRequest<{ order: Order }>(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      showToast('Order updated');
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(res.order);
      }
      void loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const toWhatsAppIntl = (phone: string) =>
    phone.startsWith('0') ? `92${phone.slice(1)}` : phone;

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-950">Orders ({orders.length})</h2>
        <p className="text-xs text-zinc-500">1-tap confirm, pack, ship, call, WhatsApp, or print COD invoices</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex overflow-x-auto pb-1 gap-1.5">
          {STATUS_LIST.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => handleFilterChange(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0E0E11] text-[#E5C67B]'
                  : 'bg-white border border-zinc-200 text-zinc-600 hover:border-amber-400'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, customer, phone..."
            className="w-full bg-white border border-zinc-300 rounded-xl pl-9 pr-3 py-2 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-zinc-200">
          <PageLoader label="Loading Orders..." />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-10 text-center text-sm text-zinc-500">
          No orders match this filter.
        </div>
      ) : (
        <>
          {/* Mobile Order Cards (< md) */}
          <div className="md:hidden space-y-3">
            {orders.map((ord) => {
              const nextAction = NEXT_STEP[ord.status];
              const itemSummary =
                ord.items && ord.items.length > 0
                  ? `${ord.items[0].product_name}${ord.items.length > 1 ? ` +${ord.items.length - 1} more` : ''}`
                  : 'Shoes Order';

              return (
                <div
                  key={ord.id}
                  className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono font-extrabold text-sm text-zinc-950">{ord.order_number}</p>
                      <p className="text-[11px] text-zinc-400">{formatDateTime(ord.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-base text-[#C81E24]">{formatPKR(ord.total_amount)}</p>
                      <button
                        type="button"
                        onClick={() =>
                          updateOrder(ord.id, {
                            payment_status: ord.payment_status === 'paid' ? 'unpaid' : 'paid',
                          })
                        }
                        className={`mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase cursor-pointer ${
                          ord.payment_status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        COD • {ord.payment_status}
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#F7F6F3] rounded-xl p-3 text-xs space-y-0.5">
                    <p className="font-bold text-zinc-900">
                      {ord.customer_name} • <span className="text-zinc-600">{ord.city}</span>
                    </p>
                    <p className="text-zinc-500 truncate">{itemSummary}</p>
                  </div>

                  {/* 1-Tap Next Action */}
                  {nextAction && (
                    <button
                      type="button"
                      onClick={() =>
                        updateOrder(ord.id, {
                          status: nextAction.status,
                          ...(nextAction.payment_status ? { payment_status: nextAction.payment_status } : {}),
                        })
                      }
                      className="w-full bg-[#0E0E11] hover:bg-zinc-800 text-[#E5C67B] font-extrabold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      {nextAction.label}
                    </button>
                  )}

                  {/* Quick Controls Row */}
                  <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center pt-1">
                    <select
                      value={ord.status}
                      onChange={(e) => updateOrder(ord.id, { status: e.target.value as OrderStatus })}
                      className={`border rounded-xl px-2.5 py-2 text-xs font-bold capitalize ${
                        STATUS_COLORS[ord.status] || 'bg-white border-zinc-300'
                      }`}
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="packed">packed</option>
                      <option value="shipped">shipped</option>
                      <option value="delivered">delivered</option>
                      <option value="cancelled">cancelled</option>
                    </select>

                    <a
                      href={`tel:${ord.customer_phone}`}
                      aria-label={`Call ${ord.customer_name}`}
                      className="p-2 rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                    >
                      <Phone className="w-4 h-4" />
                    </a>

                    <a
                      href={buildWhatsAppUrl(
                        toWhatsAppIntl(ord.customer_phone),
                        `Assalam-o-Alaikum ${ord.customer_name}! Aapka RJ Shoes order (${ord.order_number}) ka status ab "${ord.status}" hai. Total: ${formatPKR(ord.total_amount)}.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`WhatsApp ${ord.customer_name}`}
                      className="p-2 rounded-xl bg-[#0F6F2E] text-white"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(ord)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-zinc-950 text-amber-300 text-xs font-bold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 text-xs">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-zinc-50/60">
                      <td className="py-3 px-4 font-mono font-bold text-xs">
                        {ord.order_number}
                        <span className="block text-[10px] font-sans font-normal text-zinc-400">
                          {formatDateTime(ord.created_at)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-zinc-900">{ord.customer_name}</p>
                        <p className="text-xs text-zinc-500">{ord.customer_phone}</p>
                      </td>
                      <td className="py-3 px-4 text-zinc-700">{ord.city}</td>
                      <td className="py-3 px-4 font-extrabold text-[#C81E24]">{formatPKR(ord.total_amount)}</td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.status}
                          onChange={(e) => updateOrder(ord.id, { status: e.target.value as OrderStatus })}
                          className={`border rounded-lg px-2.5 py-1 text-xs font-bold capitalize cursor-pointer ${
                            STATUS_COLORS[ord.status] || 'bg-white border-zinc-300'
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
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateOrder(ord.id, {
                              payment_status: ord.payment_status === 'paid' ? 'unpaid' : 'paid',
                            })
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase cursor-pointer ${
                            ord.payment_status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {ord.payment_status}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-950 text-amber-300 text-xs font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Order Detail Dialog */}
      <dialog
        ref={dialogRef}
        onClose={() => setSelectedOrder(null)}
        className="m-auto w-[95vw] max-w-2xl rounded-2xl p-0 bg-white shadow-2xl border border-zinc-200 overflow-hidden"
      >
        {selectedOrder && (
          <div>
            <div className="bg-[#0A0A0C] text-white px-5 py-4 flex items-center justify-between no-print">
              <div>
                <h3 className="font-extrabold font-mono">{selectedOrder.order_number}</h3>
                <p className="text-xs text-zinc-400">{formatDateTime(selectedOrder.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order invoice"
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-sm max-h-[82vh] overflow-y-auto">
              <div className="flex flex-wrap justify-between gap-4 border-b border-zinc-200 pb-4">
                <div>
                  <p className="font-extrabold text-lg text-zinc-950">RJ Shoes Invoice</p>
                  <p className="text-xs text-zinc-500">Order #{selectedOrder.order_number}</p>
                </div>
                <div className="text-left sm:text-right text-xs space-y-1">
                  <p><strong>Status:</strong> <span className="uppercase font-bold">{selectedOrder.status}</span></p>
                  <p><strong>Payment:</strong> <span className="uppercase font-bold">{selectedOrder.payment_method} ({selectedOrder.payment_status})</span></p>
                </div>
              </div>

              <div className="bg-zinc-50 rounded-xl p-4 text-xs space-y-1">
                <p><strong>Customer:</strong> {selectedOrder.customer_name}</p>
                <p><strong>Phone:</strong> {selectedOrder.customer_phone}</p>
                <p><strong>Address:</strong> {selectedOrder.address}, {selectedOrder.area ? `${selectedOrder.area}, ` : ''}{selectedOrder.city}</p>
                {selectedOrder.notes && <p><strong>Notes:</strong> {selectedOrder.notes}</p>}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-500">
                      <th className="py-2 pr-3">Item</th>
                      <th className="py-2 pr-3">Size / Color</th>
                      <th className="py-2 pr-3 text-right">Qty</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {selectedOrder.items?.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 pr-3 font-semibold">{item.product_name}</td>
                        <td className="py-2 pr-3 text-zinc-500">{item.size} {item.color ? `• ${item.color}` : ''}</td>
                        <td className="py-2 pr-3 text-right">{item.quantity}</td>
                        <td className="py-2 text-right font-bold whitespace-nowrap">{formatPKR(item.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-zinc-200 pt-3 space-y-1 text-xs text-right">
                <p>Subtotal: <strong>{formatPKR(selectedOrder.subtotal)}</strong></p>
                {selectedOrder.discount_amount > 0 && (
                  <p className="text-emerald-700">
                    Discount ({selectedOrder.coupon_code}): <strong>-{formatPKR(selectedOrder.discount_amount)}</strong>
                  </p>
                )}
                <p>Delivery Fee: <strong>{formatPKR(selectedOrder.delivery_fee)}</strong></p>
                <p className="text-base font-extrabold text-[#C81E24] pt-1">
                  Grand Total: {formatPKR(selectedOrder.total_amount)}
                </p>
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-3 border-t border-zinc-200 no-print">
                <a
                  href={buildWhatsAppUrl(
                    toWhatsAppIntl(selectedOrder.customer_phone),
                    `Assalam-o-Alaikum ${selectedOrder.customer_name}! Aapka RJ Shoes order (${selectedOrder.order_number}) ka status ab "${selectedOrder.status}" hai. Total: ${formatPKR(selectedOrder.total_amount)}.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 bg-[#0F6F2E] text-white font-bold px-4 py-2 rounded-xl text-xs"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Customer
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 bg-zinc-950 text-amber-300 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print Invoice
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
