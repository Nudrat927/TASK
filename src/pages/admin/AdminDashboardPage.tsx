import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { extractErrorMessage } from '../../api/client';
import { OrderStatusBadge } from '../../components/StatusLabel';
import type { AdminStats, Order } from '../../types';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [statsRes, ordersRes] = await Promise.all([
          api.get<{ stats: AdminStats }>('/admin/stats'),
          api.get<{ orders: Order[] }>('/orders'),
        ]);
        if (active) {
          setStats(statsRes.data.stats);
          setRecentOrders(ordersRes.data.orders.slice(0, 6));
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Unable to load dashboard analytics.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>
        <div className="h-80 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  const statCards = [
    { label: 'Total Registered Users', value: stats.totalUsers, sub: 'Verified & pending accounts' },
    {
      label: 'Total Available Products',
      value: stats.totalProducts,
      sub: `${stats.totalUnitsInStock} total units in stock`,
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      sub: `$${stats.totalRevenue.toFixed(2)} gross revenue`,
    },
    {
      label: 'Pending Orders',
      value: stats.pendingOrders,
      sub: `${stats.processingOrders} processing · ${stats.shippedOrders} shipped`,
    },
    { label: 'Completed Orders', value: stats.completedOrders, sub: 'Delivered to customers' },
    { label: 'Cancelled Orders', value: stats.cancelledOrders, sub: 'Stock restored automatically' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Operations Overview</h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time inventory counts, order pipeline metrics, and 7-day sales revenue.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-2 text-right">
          <span className="text-xs text-slate-500 block">Active Revenue</span>
          <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
            ${stats.totalRevenue.toFixed(2)}
          </span>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-slate-500">{card.label}</span>
            <span className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
              {card.value}
            </span>
            <span className="mt-2 text-xs text-slate-500">{card.sub}</span>
          </div>
        ))}
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Sales Revenue (Last 7 Days)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Excludes cancelled orders; figures update immediately on order placement.
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.revenueSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `$${val}`}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value: unknown) => [`$${Number(value).toFixed(2)}`, 'Revenue']}
              />
              <Bar dataKey="revenue" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">Recent Orders</h2>
          <Link
            to="/admin/orders"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Manage All Orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No customer orders have been placed yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Order</th>
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentOrders.map((order) => {
                  const customerName =
                    typeof order.user === 'object' && order.user ? order.user.name : 'Customer';
                  return (
                    <tr key={order._id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-5 font-mono font-medium text-slate-900">
                        #{order._id.slice(-8).toUpperCase()}
                      </td>
                      <td className="py-3 px-5 text-slate-700">{customerName}</td>
                      <td className="py-3 px-5 text-slate-500 tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-5">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="py-3 px-5 text-right font-mono font-semibold tabular-nums text-slate-900">
                        ${order.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
