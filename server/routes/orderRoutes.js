import express from 'express';
import store from '../services/store.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from '../utils/email.js';

const router = express.Router();

// Place order (deducts stock and sends Trigger #5 email)
router.post('/', protect, async (req, res, next) => {
  try {
    const { items, shippingAddress } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty.' });
    }
    if (typeof shippingAddress !== 'string' || !shippingAddress.trim()) {
      return res.status(400).json({ message: 'Shipping address is required.' });
    }

    const order = await store.placeOrder({
      userId: req.user._id,
      items,
      shippingAddress: shippingAddress.trim(),
    });

    try {
      await sendOrderConfirmationEmail(req.user, order);
    } catch (mailErr) {
      console.error('Order confirmation email error:', mailErr);
    }

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

// Current user's order history
router.get('/my', protect, async (req, res, next) => {
  try {
    const orders = await store.listUserOrders(req.user._id);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// Admin: list all orders
router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const orders = await store.listAllOrders({ status });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// Single order detail (owner or admin)
router.get('/:id', protect, async (req, res, next) => {
  try {
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    const ownerId = String(order.user?._id || order.user);
    if (ownerId !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order.' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// Admin: update order status (restores stock if Cancelled + sends Trigger #6 email)
router.put('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (typeof status !== 'string') {
      return res.status(400).json({ message: 'Status is required.' });
    }

    const result = await store.updateOrderStatus(req.params.id, status);
    if (!result) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const { order, previousStatus } = result;
    if (previousStatus !== order.status && order.user && order.user.email) {
      try {
        await sendOrderStatusEmail(order.user, order, previousStatus);
      } catch (mailErr) {
        console.error('Order status email error:', mailErr);
      }
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
