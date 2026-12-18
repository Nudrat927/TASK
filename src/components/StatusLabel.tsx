import { CheckCircle2, Clock, Loader2, Truck, XCircle, AlertTriangle } from 'lucide-react';
import type { OrderStatus } from '../types';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config: Record<OrderStatus, { icon: typeof Clock; textClass: string }> = {
    Pending: { icon: Clock, textClass: 'text-amber-700' },
    Processing: { icon: Loader2, textClass: 'text-blue-700' },
    Shipped: { icon: Truck, textClass: 'text-indigo-700' },
    Delivered: { icon: CheckCircle2, textClass: 'text-emerald-700' },
    Cancelled: { icon: XCircle, textClass: 'text-rose-700' },
  };
  const { icon: Icon, textClass } = config[status] || config.Pending;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${textClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function StockStatusLabel({ quantity }: { quantity: number }) {
  if (quantity <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Out of stock</span>
      </span>
    );
  }
  if (quantity <= 10) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap tabular-nums">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>Low stock · {quantity} left</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap tabular-nums">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>In stock · {quantity} units</span>
    </span>
  );
}
