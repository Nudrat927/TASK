import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, X } from 'lucide-react';
import api, { extractErrorMessage } from '../../api/client';
import { OrderStatusBadge } from '../../components/StatusLabel';
import type { Order, OrderStatus } from '../../types';

const STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      const { data } = await api.get<{ orders: Order[] }>('/orders', { params });
      setOrders(data.orders);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const { data } = await api.put<{ order: Order }>(`/orders/${orderId}/status`, {
        status: nextStatus,
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(data.order);
      }
      toast.success(
        nextStatus === 'Cancelled'
          ? 'Order cancelled, stock restored, and notification email dispatched.'
          : `Order updated to ${nextStatus} and email notification dispatched.`
      );
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update order status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Order Fulfillment</h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect itemized orders, update fulfillment statuses, and trigger automated customer emails.
        </p>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['All', ...STATUS_OPTIONS].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === tab
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 bg-slate-100 rounded" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No orders match the selected status filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3.5 px-5">Order</th>
                  <th className="py-3.5 px-5">Customer</th>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5 text-right">Total</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5">Update Status</th>
                  <th className="py-3.5 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {orders.map((order) => {
                  const customer =
                    typeof order.user === 'object' && order.user ? order.user : null;
                  return (
                    <tr key={order._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-mono font-medium text-slate-900">
                        #{order._id.slice(-8).toUpperCase()}
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900">{customer?.name || 'Customer'}</p>
                        <p className="text-xs text-slate-500">{customer?.email || ''}</p>
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-semibold tabular-nums text-slate-900">
                        ${order.totalAmount.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="py-3.5 px-5">
                        <select
                          value={order.status}
                          disabled={updatingId === order._id}
                          onChange={(e) =>
                            handleStatusChange(order._id, e.target.value as OrderStatus)
                          }
                          aria-label={`Update status for order ${order._id}`}
                          className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Order #{selectedOrder._id.slice(-8).toUpperCase()}
                </h2>
                <p className="text-xs text-slate-500">
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  <p className="font-medium text-slate-900">
                    {typeof selectedOrder.user === 'object' ? selectedOrder.user.name : 'Customer'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {typeof selectedOrder.user === 'object' ? selectedOrder.user.email : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 mb-1">Status</p>
                  <OrderStatusBadge status={selectedOrder.status} />
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">Shipping Address</p>
                <p className="text-sm text-slate-700">{selectedOrder.shippingAddress}</p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">Order Items</p>
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="px-4 py-2.5 flex items-center justify-between text-sm">
                      <div>
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {item.quantity} × ${item.price.toFixed(2)}
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">Order Total</span>
                <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                  ${selectedOrder.totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
