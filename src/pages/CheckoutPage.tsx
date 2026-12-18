import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, ArrowRight, ShoppingBag } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductImage from '../components/ProductImage';
import type { Order } from '../types';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user?.address && !shippingAddress) {
      setShippingAddress(user.address);
    }
    if (user?.phone && !phone) {
      setPhone(user.phone);
    }
  }, [user, shippingAddress, phone]);

  if (placedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-4 stroke-[1.75]" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Order #{placedOrder._id.slice(-8).toUpperCase()} Confirmed
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Stock has been reserved and an itemized confirmation email has been dispatched to{' '}
            <span className="font-medium text-slate-900">{user?.email}</span>.
          </p>

          <div className="mt-6 text-left border-t border-slate-200 pt-5 space-y-2 text-sm">
            {placedOrder.items.map((line, idx) => (
              <div key={idx} className="flex justify-between">
                <span className="text-slate-700">
                  {line.name} × {line.quantity}
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  ${(line.price * line.quantity).toFixed(2)}
                </span>
              </div>
            ))}
            <div className="pt-3 border-t border-slate-200 flex justify-between font-bold text-slate-900">
              <span>Total Paid</span>
              <span className="font-mono tabular-nums">
                ${placedOrder.totalAmount.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/orders"
              className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>View Order History</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/shop"
              className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-xl border border-slate-200 p-8">
          <h1 className="font-display text-xl font-bold text-slate-900">Sign in to complete your order</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your cart items remain saved while you sign in to confirm your shipping details.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/login?redirect=/checkout"
              className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-xl border border-slate-200 p-8">
          <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3 stroke-[1.5]" />
          <h1 className="font-display text-xl font-bold text-slate-900">Your cart is empty</h1>
          <p className="mt-2 text-sm text-slate-600">
            Browse the catalog and add products before checking out.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold cursor-pointer"
          >
            Explore Catalog
          </button>
        </div>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingAddress.trim()) {
      toast.error('Please enter a complete shipping address.');
      return;
    }
    setSubmitting(true);
    try {
      const formattedAddress = phone.trim()
        ? `${shippingAddress.trim()} (Contact: ${phone.trim()})`
        : shippingAddress.trim();

      const { data } = await api.post<{ order: Order }>('/orders', {
        shippingAddress: formattedAddress,
        items: items.map((i) => ({
          productId: i.product._id,
          quantity: i.quantity,
        })),
      });
      clearCart();
      setPlacedOrder(data.order);
      toast.success('Order placed successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to place order.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-2xl font-bold text-slate-900 mb-8">Checkout</h1>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handlePlaceOrder}
          className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900 pb-3 border-b border-slate-200">
            Shipping Details
          </h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Recipient Name
            </label>
            <input
              type="text"
              value={user.name}
              disabled
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-600"
            />
          </div>

          <div>
            <label htmlFor="checkout-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
              Delivery Contact Phone
            </label>
            <input
              id="checkout-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="checkout-address"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Full Shipping Address *
            </label>
            <textarea
              id="checkout-address"
              rows={3}
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Street address, suite/unit, city, state, postal code"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Confirming Order & Reserving Stock...' : `Place Order · $${subtotal.toFixed(2)}`}
          </button>
        </form>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 pb-3 border-b border-slate-200">
            Order Summary
          </h2>

          <div className="space-y-3">
            {items.map(({ product, quantity }) => (
              <div key={product._id} className="flex items-center gap-3">
                <ProductImage
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-14 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{product.name}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {quantity} × ${product.price.toFixed(2)}
                  </p>
                </div>
                <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                  ${(product.price * quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span className="font-medium text-emerald-700">Complimentary</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
              <span>Total Amount</span>
              <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
