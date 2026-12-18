import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useCart } from '../context/CartContext';
import ProductImage from '../components/ProductImage';
import { StockStatusLabel } from '../components/StatusLabel';
import type { Product } from '../types';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { addToCart, setDrawerOpen } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get<{ product: Product }>(`/products/${id}`);
        if (active) {
          setProduct(data.product);
          setQty(1);
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Unable to load product details.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-slate-200 rounded-xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-28 bg-slate-200 rounded" />
            <div className="h-8 w-3/4 bg-slate-200 rounded" />
            <div className="h-6 w-24 bg-slate-200 rounded" />
            <div className="h-24 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-xl font-bold text-slate-900">Product unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'Product could not be found.'}</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  const categoryName =
    typeof product.category === 'object' && product.category
      ? product.category.name
      : 'Hardware';
  const outOfStock = product.quantity <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Catalog</span>
      </Link>

      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Sticky Left Image */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-white">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Contiguous Right Purchase Module */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono uppercase">SKU {product._id.slice(-6)}</span>
          </div>

          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            {product.name}
          </h1>

          <div className="mt-4 flex items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
              ${product.price.toFixed(2)}
            </span>
            <StockStatusLabel quantity={product.quantity} />
          </div>

          <p className="mt-5 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>

          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Quantity</span>
              <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                <button
                  type="button"
                  disabled={outOfStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-mono tabular-nums font-semibold">
                  {outOfStock ? 0 : qty}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || qty >= product.quantity}
                  onClick={() => setQty((q) => Math.min(product.quantity, q + 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                addToCart(product, qty);
                setDrawerOpen(true);
              }}
              className="w-full py-3 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{outOfStock ? 'Currently Out of Stock' : 'Add to Cart'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
