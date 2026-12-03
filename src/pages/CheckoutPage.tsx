import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, formatPKR, SafeImage } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import type { Address, Order, PaymentMethod } from '../types';

interface PricingPreview {
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
}

interface PaymentSession {
  sessionId: string;
  provider: string;
  mode: 'sandbox' | 'live';
  signature: string;
  amount: number;
}

const PAKISTAN_PROVINCES = [
  'Sindh',
  'Punjab',
  'Islamabad Capital Territory',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Gilgit-Baltistan',
  'Azad Jammu & Kashmir',
];

export function CheckoutPage() {
  const { user, cart, settings, updateCartQty, refreshCart, notify } = useStore();
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [province, setProvince] = useState('Sindh');
  const [city, setCity] = useState('Karachi');
  const [streetAddress, setStreetAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [bankTransferRef, setBankTransferRef] = useState('');
  const [bankReceiptUrl, setBankReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [preview, setPreview] = useState<PricingPreview | null>(null);
  const [placing, setPlacing] = useState(false);

  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [verifyingSandbox, setVerifyingSandbox] = useState(false);

  const idempotencyKey = useMemo(
    () => `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  useEffect(() => {
    document.title = 'Checkout | Rilli.com — Sindhi Heritage Store';
    if (user) {
      setFullName((v) => v || user.name);
      setPhone((v) => v || user.phone);
      setEmail((v) => v || user.email);
      api
        .get<{ addresses: Address[] }>('/api/addresses')
        .then((res) => {
          setSavedAddresses(res.addresses);
          const def = res.addresses.find((a) => a.isDefault) || res.addresses[0];
          if (def) {
            setFullName(def.fullName);
            setPhone(def.phone);
            setProvince(def.province);
            setCity(def.city);
            setStreetAddress(def.streetAddress);
            setPostalCode(def.postalCode);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!cart.items.length || placedOrder) return;
    const payload = {
      items: cart.items
        .filter((i) => !i.unavailable)
        .map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      city: city || 'Karachi',
      couponCode: appliedCoupon,
    };
    if (!payload.items.length) return;

    api
      .post<PricingPreview>('/api/orders/preview', payload)
      .then((res) => setPreview(res))
      .catch(() => {});
  }, [cart.items, city, appliedCoupon, placedOrder]);

  const handleQty = async (productId: string, variantId: string | null, qty: number) => {
    try {
      await updateCartQty(productId, variantId, qty);
    } catch (err: any) {
      notify(err.message || 'Could not update cart', 'error');
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    try {
      const res = await api.post<{ valid: boolean; code: string; discountAmount: number }>(
        '/api/coupons/validate',
        { code: couponInput.trim(), subtotal: cart.subtotal }
      );
      setAppliedCoupon(res.code);
      notify(`Coupon ${res.code} applied (-${formatPKR(res.discountAmount)})`, 'success');
    } catch (err: any) {
      setAppliedCoupon(null);
      notify(err.message || 'Invalid coupon', 'error');
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await api.post<{ url: string }>('/api/uploads/image', form);
      setBankReceiptUrl(res.url);
      notify('Payment receipt uploaded', 'success');
    } catch (err: any) {
      notify(err.message || 'Receipt upload failed', 'error');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (placing) return;
    if (!fullName.trim() || phone.trim().length < 7 || !email.includes('@') || !city.trim() || streetAddress.trim().length < 5) {
      notify('Please complete all required shipping address fields', 'error');
      return;
    }
    if (paymentMethod === 'bank_transfer' && !bankTransferRef.trim()) {
      notify('Please enter your bank transfer reference number', 'error');
      return;
    }

    setPlacing(true);
    try {
      const res = await api.post<{ order: Order; paymentSession: PaymentSession | null }>('/api/orders', {
        idempotencyKey,
        items: cart.items
          .filter((i) => !i.unavailable)
          .map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          province,
          city: city.trim(),
          streetAddress: streetAddress.trim(),
          postalCode: postalCode.trim(),
        },
        orderNotes: orderNotes.trim(),
        couponCode: appliedCoupon,
        paymentMethod,
        bankTransferRef: bankTransferRef.trim(),
        bankReceiptUrl,
      });

      setPlacedOrder(res.order);
      setPaymentSession(res.paymentSession);
      await refreshCart();
      notify(`Order ${res.order.orderNumber} placed successfully`, 'success');
    } catch (err: any) {
      notify(err.message || 'Could not place order', 'error');
    } finally {
      setPlacing(false);
    }
  };

  const handleSandboxOutcome = async (outcome: 'paid' | 'failed') => {
    if (!placedOrder || !paymentSession) return;
    setVerifyingSandbox(true);
    try {
      const res = await api.post<{ order: Order }>('/api/payments/verify-sandbox', {
        orderId: placedOrder.id,
        sessionId: paymentSession.sessionId,
        signature: paymentSession.signature,
        outcome,
      });
      setPlacedOrder(res.order);
      setPaymentSession(null);
      notify(
        outcome === 'paid'
          ? 'Sandbox payment verified and order confirmed!'
          : 'Sandbox payment marked as failed.',
        outcome === 'paid' ? 'success' : 'error'
      );
    } catch (err: any) {
      notify(err.message || 'Payment verification error', 'error');
    } finally {
      setVerifyingSandbox(false);
    }
  };

  if (cart.items.length === 0 && !placedOrder) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          title="Your Cart is Empty"
          description="Add authentic Sindhi heritage items to your cart before checking out."
          actionLabel="Explore Storefront"
          actionTo="/shop"
        />
      </main>
    );
  }

  if (placedOrder) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#EAD8C3] rounded-2xl p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <h1 className="font-display text-3xl font-bold text-[#241B19]">Order Placed Successfully!</h1>
            <p className="text-sm text-[#5C4B46] mt-2">
              Your order <strong className="font-mono text-[#800B18]">{placedOrder.orderNumber}</strong> has been placed.
            </p>
            <p className="text-xs text-[#6E5A54] mt-1">
              Order Status: <strong>{placedOrder.orderStatus}</strong> · Payment Status:{' '}
              <strong>{placedOrder.paymentStatus}</strong>
            </p>
          </div>

          {paymentSession && placedOrder.paymentStatus !== 'Paid' && (
            <div className="bg-[#FFF7ED] border border-[#C99A45] rounded-xl p-5 text-left space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#570812]">
                  {paymentSession.provider} — {paymentSession.mode === 'sandbox' ? 'Sandbox Verification' : 'Live Checkout'}
                </h2>
                <span className="font-mono text-xs text-[#6E5A54]">{paymentSession.sessionId}</span>
              </div>
              <p className="text-xs text-[#4A3B37]">
                Amount due: <strong className="tabular-nums">{formatPKR(paymentSession.amount)}</strong>. Test signed gateway verification below:
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={verifyingSandbox}
                  onClick={() => handleSandboxOutcome('paid')}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                >
                  Simulate Verified Success
                </button>
                <button
                  type="button"
                  disabled={verifyingSandbox}
                  onClick={() => handleSandboxOutcome('failed')}
                  className="px-4 py-2 rounded-lg border border-red-700 text-red-700 text-xs font-semibold hover:bg-red-50"
                >
                  Simulate Payment Failure
                </button>
              </div>
            </div>
          )}

          <div className="border-t border-[#F2E7DB] pt-5 text-left space-y-2 text-sm">
            {placedOrder.items.map((item, i) => (
              <div key={i} className="flex justify-between text-[#4A3B37]">
                <span>
                  {item.productName} {item.variantLabel ? `(${item.variantLabel})` : ''} × {item.quantity}
                </span>
                <span className="font-medium tabular-nums">{formatPKR(item.lineTotal)}</span>
              </div>
            ))}
            <div className="pt-2 border-t border-[#F2E7DB] flex justify-between font-bold text-[#241B19]">
              <span>Total Paid / Payable</span>
              <span className="text-[#800B18] tabular-nums">{formatPKR(placedOrder.totalAmount)}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to={`/track-order?order=${placedOrder.orderNumber}`}
              className="px-6 py-2.5 rounded-lg bg-[#800B18] text-white text-sm font-semibold hover:bg-[#570812]"
            >
              Track Your Order
            </Link>
            <Link
              to="/shop"
              className="px-6 py-2.5 rounded-lg border border-[#DECBB6] text-sm font-semibold text-[#241B19] hover:bg-[#FFF7ED]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Your Cart + Coupon + Order Summary (matching UI Showcase) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#EAD8C3] rounded-2xl p-5 sm:p-6 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#570812]">Your Cart</h1>

            <div className="space-y-3">
              {cart.items.map((item) => (
                <div
                  key={`${item.productId}_${item.variantId || 'default'}`}
                  className="flex items-center gap-3 p-3 rounded-xl border border-[#F0E2D2] bg-[#FFFDF9]"
                >
                  <div className="w-16 h-14 rounded-lg overflow-hidden bg-[#FAF2E8] shrink-0">
                    <SafeImage src={item.image} alt={item.name || ''} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-sm font-bold text-[#241B19] truncate">{item.name}</p>
                    <p className="text-xs text-[#6E5A54] tabular-nums">
                      {item.variantLabel ? `${item.variantLabel} · ` : ''}
                      {formatPKR(item.unitPrice || 0)}
                    </p>
                  </div>
                  <div className="inline-flex items-center border border-[#DECBB6] rounded-lg bg-white">
                    <button
                      type="button"
                      onClick={() => handleQty(item.productId, item.variantId, item.quantity - 1)}
                      className="p-1.5 hover:bg-[#F5E6D5]"
                      aria-label="Decrease"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-2 text-xs font-bold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={item.unavailable || item.quantity >= (item.availableStock || 50)}
                      onClick={() => handleQty(item.productId, item.variantId, item.quantity + 1)}
                      className="p-1.5 hover:bg-[#F5E6D5] disabled:opacity-40"
                      aria-label="Increase"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-xs font-bold text-[#241B19] tabular-nums w-16 text-right">
                    {formatPKR(item.lineTotal || 0)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQty(item.productId, item.variantId, 0)}
                    className="text-[#8C7A74] hover:text-[#800B18]"
                    aria-label="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#F2E7DB] space-y-2">
              <p className="text-xs font-semibold text-[#241B19]">Have a coupon?</p>
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter coupon code (try SINDH10)"
                  className="flex-1 px-3 py-2 rounded-lg border border-[#DECBB6] text-xs uppercase"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#800B18] text-white text-xs font-semibold hover:bg-[#570812]"
                >
                  Apply
                </button>
              </form>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-emerald-700">
                  <span>Coupon <strong>{appliedCoupon}</strong> active</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                    }}
                    className="underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#EAD8C3] space-y-2 text-sm">
              <h2 className="font-display text-base font-bold text-[#241B19]">Order Summary</h2>
              <div className="flex justify-between text-xs text-[#5C4B46]">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums">{formatPKR(preview?.subtotal ?? cart.subtotal)}</span>
              </div>
              {preview && preview.discountAmount > 0 && (
                <div className="flex justify-between text-xs text-emerald-700">
                  <span>Coupon Discount</span>
                  <span className="font-semibold tabular-nums">-{formatPKR(preview.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-[#5C4B46]">
                <span>Delivery Charges ({city || 'Standard'})</span>
                <span className="font-semibold tabular-nums">
                  {preview ? (preview.deliveryFee === 0 ? 'Free' : formatPKR(preview.deliveryFee)) : '...'}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-[#F2E7DB]">
                <span className="font-bold text-[#241B19]">Total</span>
                <span className="text-xl font-bold text-[#800B18] tabular-nums">
                  {formatPKR(preview?.totalAmount ?? cart.subtotal)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Checkout Form */}
        <form
          onSubmit={handlePlaceOrder}
          className="lg:col-span-7 bg-white border border-[#EAD8C3] rounded-2xl p-6 sm:p-7 space-y-6"
        >
          <h2 className="font-display text-2xl font-bold text-[#570812]">Checkout</h2>

          {/* Section 1: Shipping Address */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#800B18] text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h3 className="font-display text-lg font-bold text-[#241B19]">Shipping Address</h3>
            </div>

            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.fullName);
                      setPhone(addr.phone);
                      setProvince(addr.province);
                      setCity(addr.city);
                      setStreetAddress(addr.streetAddress);
                      setPostalCode(addr.postalCode);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#DECBB6] bg-[#FFF7ED] text-xs font-medium hover:border-[#800B18]"
                  >
                    Use {addr.label} ({addr.city})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ghulam Mustafa"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Email Address *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Province *</label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6] bg-white"
                >
                  {PAKISTAN_PROVINCES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">City *</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Karachi"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Postal Code</label>
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="71000"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Complete Address *</label>
                <input
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="House No. 123, Clifton Block 5, Karachi"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Order Notes (Optional)</label>
                <input
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Preferred courier timing or gift instructions"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DECBB6]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Payment Method */}
          <div className="space-y-3 pt-2 border-t border-[#F2E7DB]">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#800B18] text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h3 className="font-display text-lg font-bold text-[#241B19]">Payment Method</h3>
            </div>

            <div className="space-y-2.5 text-sm">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer ${
                  paymentMethod === 'cod' ? 'border-[#800B18] bg-[#FFF7ED]' : 'border-[#DECBB6]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1"
                />
                <div>
                  <span className="font-semibold text-[#241B19] inline-flex items-center gap-1.5">
                    <Banknote className="w-4 h-4 text-[#800B18]" /> Cash on Delivery (COD)
                  </span>
                  <p className="text-xs text-[#6E5A54]">Pay in cash upon parcel arrival anywhere in Pakistan.</p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer ${
                  paymentMethod === 'bank_transfer' ? 'border-[#800B18] bg-[#FFF7ED]' : 'border-[#DECBB6]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'bank_transfer'}
                  onChange={() => setPaymentMethod('bank_transfer')}
                  className="mt-1"
                />
                <div className="flex-1 space-y-2">
                  <span className="font-semibold text-[#241B19] inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#800B18]" /> Bank Transfer (IBFT / Raast)
                  </span>
                  {paymentMethod === 'bank_transfer' && settings?.bankDetails && (
                    <div className="bg-white border border-[#EAD8C3] rounded-lg p-3 text-xs space-y-1.5">
                      <p>
                        <strong>{settings.bankDetails.bankName}</strong> · {settings.bankDetails.accountTitle}
                      </p>
                      <p className="font-mono">
                        A/C: {settings.bankDetails.accountNumber} · IBAN: {settings.bankDetails.iban}
                      </p>
                      <input
                        type="text"
                        value={bankTransferRef}
                        onChange={(e) => setBankTransferRef(e.target.value)}
                        placeholder="Enter Bank / IBFT Reference *"
                        className="w-full px-3 py-1.5 rounded border border-[#DECBB6]"
                      />
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#DECBB6] cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#800B18]" />
                        <span>{uploadingReceipt ? 'Uploading...' : bankReceiptUrl ? 'Receipt Attached' : 'Upload Receipt (Optional)'}</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleReceiptUpload} />
                      </label>
                    </div>
                  )}
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer ${
                  paymentMethod === 'safepay_sandbox' ? 'border-[#800B18] bg-[#FFF7ED]' : 'border-[#DECBB6]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'safepay_sandbox'}
                  onChange={() => setPaymentMethod('safepay_sandbox')}
                  className="mt-1"
                />
                <div>
                  <span className="font-semibold text-[#241B19] inline-flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#800B18]" /> Online Payment (Safepay Gateway — Sandbox)
                  </span>
                  <p className="text-xs text-[#6E5A54]">Signed online checkout session in sandbox test mode.</p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer ${
                  paymentMethod === 'payfast_sandbox' ? 'border-[#800B18] bg-[#FFF7ED]' : 'border-[#DECBB6]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'payfast_sandbox'}
                  onChange={() => setPaymentMethod('payfast_sandbox')}
                  className="mt-1"
                />
                <div>
                  <span className="font-semibold text-[#241B19] inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#800B18]" /> Online Payment (PayFast Pakistan — Sandbox)
                  </span>
                </div>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={placing}
            className="w-full py-3.5 rounded-lg bg-[#800B18] text-white text-sm font-semibold hover:bg-[#570812] disabled:opacity-50 transition-colors"
          >
            {placing ? 'Placing Order...' : `Place Order · ${formatPKR(preview?.totalAmount ?? cart.subtotal)}`}
          </button>
        </form>
      </div>
    </main>
  );
}
