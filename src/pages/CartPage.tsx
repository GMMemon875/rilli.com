import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState, formatPKR, SafeImage } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';

export function CartPage() {
  const { cart, updateCartQty, settings, notify } = useStore();
  const navigate = useNavigate();

  const handleQty = async (productId: string, variantId: string | null, qty: number) => {
    try {
      await updateCartQty(productId, variantId, qty);
    } catch (err: any) {
      notify(err.message || 'Could not update cart', 'error');
    }
  };

  if (cart.items.length === 0) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          title="Your Shopping Bag is Empty"
          description="Explore handcrafted Sindhi Rilli quilts, mirrorwork Topis, Khairpur Khajoor, pure Sidr honey, and fresh Makhan."
          actionLabel="Continue Shopping"
          actionTo="/shop"
        />
      </main>
    );
  }

  const threshold = settings?.freeDeliveryThreshold || 5000;
  const hasUnavailable = cart.items.some((i) => i.unavailable);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#800B18] mb-1">
          Shopping Bag
        </p>
        <h1 className="font-display text-3xl font-bold text-[#241B19]">Review Your Items</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div
              key={`${item.productId}_${item.variantId || 'default'}`}
              className="bg-white border border-[#E9DAC9] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
            >
              <div className="w-24 h-20 rounded-lg overflow-hidden bg-[#F5E6D5]/40 shrink-0">
                <SafeImage src={item.image} alt={item.name || 'Item'} className="w-full h-full object-cover" />
              </div>

              <div className="flex-1 min-w-0">
                <Link
                  to={`/product/${item.slug || item.productId}`}
                  className="font-display text-lg font-semibold text-[#241B19] hover:text-[#800B18]"
                >
                  {item.name || 'Unavailable Product'}
                </Link>
                {item.variantLabel && (
                  <p className="text-xs text-[#6E5A54] mt-0.5">
                    Option: {item.variantLabel} · SKU {item.sku}
                  </p>
                )}
                {item.unavailable ? (
                  <p className="text-xs font-semibold text-red-700 mt-1">{item.reason}</p>
                ) : (
                  <p className="text-sm text-[#5C4B46] mt-1 tabular-nums">
                    Unit price: {formatPKR(item.unitPrice || 0)}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="inline-flex items-center border border-[#DCC7B1] rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleQty(item.productId, item.variantId, item.quantity - 1)}
                    className="p-2 hover:bg-[#F5E6D5]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-semibold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={item.unavailable || item.quantity >= (item.availableStock || 50)}
                    onClick={() => handleQty(item.productId, item.variantId, item.quantity + 1)}
                    className="p-2 hover:bg-[#F5E6D5] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-24 text-right font-bold text-[#241B19] tabular-nums">
                  {formatPKR(item.lineTotal || 0)}
                </div>

                <button
                  type="button"
                  onClick={() => handleQty(item.productId, item.variantId, 0)}
                  className="p-2 text-[#6E5A54] hover:text-[#800B18]"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          <Link to="/shop" className="inline-block text-sm font-semibold text-[#800B18] hover:underline pt-2">
            ← Continue Shopping
          </Link>
        </div>

        <aside className="lg:col-span-4 bg-white border border-[#E9DAC9] rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-[#241B19]">Bag Summary</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C4B46]">Items Subtotal</span>
              <span className="font-semibold tabular-nums">{formatPKR(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C4B46]">Delivery Threshold</span>
              <span className="text-[#6E5A54] tabular-nums">
                {cart.subtotal >= threshold ? 'Free Delivery Eligible' : `Free over ${formatPKR(threshold)}`}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F2E7DB] flex justify-between items-baseline">
            <span className="font-semibold text-[#241B19]">Estimated Subtotal</span>
            <span className="text-xl font-bold text-[#800B18] tabular-nums">{formatPKR(cart.subtotal)}</span>
          </div>

          {hasUnavailable && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              Please remove unavailable or out-of-stock items before proceeding to checkout.
            </p>
          )}

          <button
            type="button"
            disabled={hasUnavailable}
            onClick={() => navigate('/checkout')}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] disabled:opacity-45"
          >
            Proceed to Checkout <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </main>
  );
}
