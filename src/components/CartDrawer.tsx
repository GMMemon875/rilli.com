import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatPKR, SafeImage } from './CommonUI';

export function CartDrawer() {
  const { cart, cartDrawerOpen, setCartDrawerOpen, updateCartQty, settings, notify } = useStore();
  const navigate = useNavigate();

  if (!cartDrawerOpen) return null;

  const threshold = settings?.freeDeliveryThreshold || 5000;
  const remainingForFree = Math.max(0, threshold - cart.subtotal);

  const handleQty = async (productId: string, variantId: string | null, qty: number) => {
    try {
      await updateCartQty(productId, variantId, qty);
    } catch (err: any) {
      notify(err.message || 'Could not update quantity', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#241B19]/50 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-[#FDFBF7] h-full shadow-2xl border-l border-[#E9DAC9] flex flex-col">
        <div className="px-5 py-4 border-b border-[#E9DAC9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#800B18]" />
            <h2 className="font-display text-lg font-semibold text-[#241B19]">
              Your Shopping Bag ({cart.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="p-1.5 rounded-lg hover:bg-[#F5E6D5] text-[#241B19]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 bg-[#FFF7ED] border-b border-[#E9DAC9] text-xs text-[#570812]">
          {remainingForFree === 0
            ? 'Your order qualifies for Free Nationwide Delivery across Pakistan.'
            : `Add ${formatPKR(remainingForFree)} more to unlock Free Nationwide Delivery.`}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#C99A45] mx-auto" />
              <p className="font-display text-lg text-[#241B19]">Your shopping bag is empty</p>
              <p className="text-sm text-[#6E5A54]">
                Explore authentic Sindhi Rilli, mirrorwork Topis, Khajoor, and pure foods.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-2 px-5 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div
                key={`${item.productId}_${item.variantId || 'default'}`}
                className="flex gap-3.5 bg-white border border-[#E9DAC9] rounded-xl p-3"
              >
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F5E6D5]/40 shrink-0">
                  <SafeImage src={item.image} alt={item.name || 'Product'} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${item.slug || item.productId}`}
                    onClick={() => setCartDrawerOpen(false)}
                    className="font-display text-sm font-semibold text-[#241B19] hover:text-[#800B18] line-clamp-1"
                  >
                    {item.name || 'Unavailable Product'}
                  </Link>
                  {item.variantLabel && (
                    <p className="text-xs text-[#6E5A54] mt-0.5">{item.variantLabel}</p>
                  )}
                  {item.unavailable ? (
                    <p className="text-xs text-red-700 mt-1">{item.reason}</p>
                  ) : (
                    <p className="text-sm font-semibold text-[#800B18] mt-1 tabular-nums">
                      {formatPKR(item.lineTotal || 0)}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center border border-[#DCC7B1] rounded-lg bg-[#FDFBF7]">
                      <button
                        type="button"
                        onClick={() => handleQty(item.productId, item.variantId, item.quantity - 1)}
                        className="p-1.5 hover:bg-[#F5E6D5] rounded-l-lg"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.unavailable || item.quantity >= (item.availableStock || 50)}
                        onClick={() => handleQty(item.productId, item.variantId, item.quantity + 1)}
                        className="p-1.5 hover:bg-[#F5E6D5] rounded-r-lg disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQty(item.productId, item.variantId, 0)}
                      aria-label="Remove item"
                      className="text-[#6E5A54] hover:text-[#800B18] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="p-5 border-t border-[#E9DAC9] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C4B46]">Subtotal</span>
              <span className="text-base font-bold text-[#241B19] tabular-nums">
                {formatPKR(cart.subtotal)}
              </span>
            </div>
            <p className="text-xs text-[#6E5A54]">Delivery charges & coupons calculated at checkout.</p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="px-4 py-2.5 rounded-lg border border-[#800B18] text-[#800B18] text-sm font-semibold hover:bg-[#FFF7ED]"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="px-4 py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
