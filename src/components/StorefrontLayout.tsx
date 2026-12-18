import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, X, Plus, Minus, Trash2, ArrowRight, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ProductImage from './ProductImage';

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    totalItems,
    subtotal,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1 border-b-2 ${
      isActive
        ? 'text-slate-900 border-blue-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Zone 1 Brand Wordmark | Zone 2 Concise Nav Links | Zone 3 Primary Cart Action */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Kestrel Supply
          </Link>

          <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
            <NavLink to="/shop" className={navLinkClass}>
              Catalog
            </NavLink>
            {user && (
              <NavLink to="/orders" className={navLinkClass}>
                Orders
              </NavLink>
            )}
            {user && (
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin Console
              </NavLink>
            )}
            {!user ? (
              <NavLink to="/login" className={navLinkClass}>
                Sign In
              </NavLink>
            ) : (
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="whitespace-nowrap shrink-0 text-sm font-medium text-slate-600 hover:text-slate-900 py-1 cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Cart</span>
              <span className="font-mono tabular-nums text-xs bg-blue-600 text-white px-1.5 py-0.5 rounded">
                {totalItems}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Toggle menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-2">
            <Link
              to="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-sm font-medium text-slate-700"
            >
              Catalog
            </Link>
            {user && (
              <>
                <Link
                  to="/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-sm font-medium text-slate-700"
                >
                  Orders
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-sm font-medium text-slate-700"
                >
                  Profile
                </Link>
              </>
            )}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-blue-700"
              >
                Admin Console
              </Link>
            )}
            {!user ? (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-slate-700"
              >
                Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                  navigate('/');
                }}
                className="py-2 text-left text-sm font-medium text-rose-700"
              >
                Sign Out
              </button>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <span>&copy; {new Date().getFullYear()} Kestrel Supply. Precision Inventory &amp; Fulfillment.</span>
          <div className="flex items-center gap-6">
            <Link to="/shop" className="hover:text-slate-900 transition-colors">
              Catalog
            </Link>
            <Link to="/orders" className="hover:text-slate-900 transition-colors">
              Order History
            </Link>
            <Link to="/admin" className="hover:text-slate-900 transition-colors">
              Admin Console
            </Link>
          </div>
        </div>
      </footer>

      {/* Slide-Over Cart Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Shopping Cart
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {totalItems} {totalItems === 1 ? 'unit' : 'units'} reserved in cart
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3 stroke-[1.5]" />
                  <p className="text-sm font-medium text-slate-900">Your cart is empty</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Add items from the catalog to begin an order.
                  </p>
                </div>
              ) : (
                items.map(({ product, quantity }) => (
                  <div
                    key={product._id}
                    className="flex gap-4 pb-4 border-b border-slate-100 last:border-b-0"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-20 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${product._id}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-medium text-slate-900 hover:text-blue-700 truncate"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product._id)}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          aria-label={`Remove ${product.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        ${product.price.toFixed(2)} each · {product.quantity} available
                      </p>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, quantity - 1)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-mono tabular-nums font-medium">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, quantity + 1)}
                            disabled={quantity >= product.quantity}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                          ${(product.price * quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Subtotal</span>
                  <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigate('/checkout');
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
