import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, Truck, X, MessageCircle } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { buildWhatsAppUrl, formatPKR } from '../lib/format';

export function CartDrawer() {
  const { items, subtotal, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();
  const { settings } = useSettings();

  if (!drawerOpen) return null;

  const freeThreshold = Number(settings.free_delivery_threshold || 5000);
  const remaining = Math.max(0, freeThreshold - subtotal);
  const progress = Math.min(100, (subtotal / freeThreshold) * 100);

  const waMessage =
    `Assalam-o-Alaikum RJ Shoes! Main yeh items order karna chahta/chahti hoon:\n` +
    items
      .map(
        (i, idx) =>
          `${idx + 1}. ${i.name} (Size: ${i.size}) x${i.quantity} = ${formatPKR(i.price * i.quantity)}`
      )
      .join('\n') +
    `\nSubtotal: ${formatPKR(subtotal)}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={() => setDrawerOpen(false)}
      />
      <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="bg-[#0A0A0C] text-white px-5 py-4 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base">Your Cart</h2>
            <span className="text-xs bg-amber-400 text-black font-extrabold px-2 py-0.5 rounded-full">
              {items.reduce((s, i) => s + i.quantity, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
            className="text-zinc-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-amber-50 px-5 py-3 border-b border-amber-200/70">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
            <Truck className="w-4 h-4 text-amber-600 shrink-0" />
            {remaining > 0 ? (
              <span>Add <strong>{formatPKR(remaining)}</strong> more for <strong>FREE Delivery</strong>!</span>
            ) : (
              <span className="text-emerald-700 font-bold">Congratulations! You unlocked FREE Delivery!</span>
            )}
          </div>
          <div className="mt-2 h-1.5 bg-amber-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-emerald-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
              <p className="font-bold text-zinc-800">Your cart is empty</p>
              <p className="text-sm text-zinc-500 mt-1">Explore our latest footwear collection.</p>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="inline-block mt-5 bg-zinc-950 text-amber-300 font-bold text-sm px-6 py-2.5 rounded-full hover:bg-zinc-800"
              >
                Shop Shoes →
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.product_id}-${item.size}-${item.color}`}
                className="flex gap-3.5 pb-4 border-b border-zinc-100 last:border-b-0"
              >
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setDrawerOpen(false)}
                  className="w-20 h-20 rounded-xl bg-zinc-50 border border-zinc-200 p-1.5 shrink-0 flex items-center justify-center"
                >
                  <img src={item.image_url} alt={item.name} className="w-full h-full object-contain" />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="font-bold text-sm text-zinc-900 hover:text-amber-700 line-clamp-1"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.product_id, item.size, item.color)}
                      aria-label="Remove item"
                      className="text-zinc-400 hover:text-red-600 p-0.5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Size: <strong className="text-zinc-700">{item.size}</strong>
                    {item.color ? ` • ${item.color}` : ''}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product_id, item.size, item.color, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-1.5 hover:bg-zinc-100 text-zinc-600"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product_id, item.size, item.color, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-1.5 hover:bg-zinc-100 text-zinc-600"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-extrabold text-sm text-[#C81E24]">
                      {formatPKR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-zinc-200 p-5 bg-zinc-50 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-600 font-medium">Subtotal</span>
              <span className="text-lg font-extrabold text-zinc-950">{formatPKR(subtotal)}</span>
            </div>
            <p className="text-xs text-zinc-500">
              Apply coupon codes (like <strong className="text-zinc-700">RJ10</strong>) &amp; calculate delivery at checkout.
            </p>
            <div className="grid grid-cols-1 gap-2">
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="w-full text-center bg-[#C81E24] hover:bg-[#A5161B] text-white font-bold py-3 rounded-xl shadow-md transition-colors text-sm"
              >
                Proceed to Checkout (COD) →
              </Link>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/cart"
                  onClick={() => setDrawerOpen(false)}
                  className="text-center border border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 font-semibold py-2.5 rounded-xl text-xs"
                >
                  View Full Cart
                </Link>
                <a
                  href={buildWhatsAppUrl(settings.whatsapp_intl, waMessage)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 bg-[#0F6F2E] hover:bg-[#0B5724] text-white font-semibold py-2.5 rounded-xl text-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Order
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
