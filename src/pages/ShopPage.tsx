import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, ArrowRight, Plus, Check } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useCart } from '../context/CartContext';
import ProductImage from '../components/ProductImage';
import { StockStatusLabel } from '../components/StatusLabel';
import type { Category, Product } from '../types';

export default function ShopPage() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const { addToCart, syncProductStock } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const { data } = await api.get<{ categories: Category[] }>('/categories');
        if (active) setCategories(data.categories);
      } catch {
        // handled with products error if offline
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params: Record<string, string> = {};
        if (search.trim()) params.search = search.trim();
        if (selectedCategory !== 'all') params.category = selectedCategory;
        if (stockFilter !== 'all') params.stockStatus = stockFilter;

        const { data } = await api.get<{ products: Product[] }>('/products', { params });
        if (active) {
          setProducts(data.products);
          if (!search.trim() && selectedCategory === 'all' && stockFilter === 'all') {
            syncProductStock(data.products);
          }
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Unable to load inventory catalog.'));
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, selectedCategory, stockFilter, syncProductStock]);

  const handleQuickAdd = (product: Product) => {
    addToCart(product, 1);
    setJustAddedId(product._id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product._id ? null : curr));
    }, 900);
  };

  return (
    <div>
      {isHome && (
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-blue-700 tracking-wide mb-3">
                  Precision Equipment &amp; Fulfillment
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  Engineered hardware stocked for immediate dispatch.
                </h1>
                <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                  Browse live warehouse inventory across machined workstation hardware, calibrated
                  metrology instruments, and architectural lighting—backed by real-time stock
                  reservation and automated order tracking.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#catalog"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Browse Catalog</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <Link
                    to="/orders"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    Track Orders
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-64 sm:h-80 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src="/src/assets/images/hero_workspace_equipment_1797570595816.jpg"
                    alt="Kestrel Supply hardware showroom and workstation inventory"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 4-column fulfillment KPI strip below hero split */}
            <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-slate-500">Live Stock Sync</p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900 tabular-nums">
                  Real-Time
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Same-Day Dispatch Cutoff</p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900 font-mono tabular-nums">
                  16:00 CST
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Active Product Lines</p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900 font-mono tabular-nums">
                  {products.length} SKUs
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Automated Notifications</p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900">
                  SMTP Verified
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Catalog Section */}
      <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              {isHome ? 'Featured Inventory' : 'Product Catalog'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Live warehouse stock levels updated automatically upon order confirmation.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              aria-label="Filter by stock status"
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              <option value="all">All Stock Levels</option>
              <option value="in_stock">In Stock Only</option>
              <option value="low_stock">Low Stock (1–10)</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Filter Bar */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => setSelectedCategory(cat._id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat._id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-8 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-10 bg-white rounded-xl border border-slate-200 p-12 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              No matching inventory found
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Try clearing your search query or switching category filters.
            </p>
            {(search || selectedCategory !== 'all' || stockFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('all');
                  setStockFilter('all');
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
              const categoryName =
                typeof product.category === 'object' && product.category
                  ? product.category.name
                  : 'Hardware';
              const isOut = product.quantity <= 0;
              const isAdded = justAddedId === product._id;

              return (
                <article
                  key={product._id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <Link
                    to={`/product/${product._id}`}
                    className="block aspect-[4/3] bg-slate-100 overflow-hidden border-b border-slate-100"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">{categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <StockStatusLabel quantity={product.quantity} />
                    </div>

                    <Link
                      to={`/product/${product._id}`}
                      className="mt-2 font-display text-base font-semibold text-slate-900 hover:text-blue-700 transition-colors line-clamp-1"
                    >
                      {product.name}
                    </Link>

                    <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">
                      {product.description}
                    </p>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="font-mono text-base font-semibold tabular-nums text-slate-900">
                        ${product.price.toFixed(2)}
                      </span>

                      <button
                        type="button"
                        disabled={isOut}
                        onClick={() => handleQuickAdd(product)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isOut
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : isAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-blue-700 hover:bg-blue-800 text-white'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>{isOut ? 'Out of Stock' : 'Add to Cart'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
