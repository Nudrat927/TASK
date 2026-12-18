import express from 'express';
import store from '../services/store.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { upload, uploadProductImage, deleteProductImage } from '../utils/upload.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search = '', category = '', stockStatus = '' } = req.query;
    const products = await store.listProducts({
      search: typeof search === 'string' ? search : '',
      category: typeof category === 'string' ? category : '',
      stockStatus: typeof stockStatus === 'string' ? stockStatus : '',
    });
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await store.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.post('/', protect, adminOnly, upload.single('image'), async (req, res, next) => {
  try {
    const { name, description, price, quantity, category, imageUrl = '' } = req.body || {};
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof description !== 'string' ||
      !description.trim() ||
      !category
    ) {
      return res.status(400).json({
        message: 'Product name, description, price, stock quantity, and category are required.',
      });
    }

    const numericPrice = Number(price);
    const numericQty = Number(quantity);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: 'Price must be a valid non-negative number.' });
    }
    if (!Number.isFinite(numericQty) || numericQty < 0) {
      return res.status(400).json({ message: 'Quantity must be a valid non-negative integer.' });
    }

    let finalImageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : '';
    let cloudinaryId = '';

    if (req.file) {
      const uploaded = await uploadProductImage(req.file);
      if (uploaded) {
        finalImageUrl = uploaded.imageUrl;
        cloudinaryId = uploaded.cloudinaryId;
      }
    }

    const product = await store.createProduct({
      name: name.trim(),
      description: description.trim(),
      price: Number(numericPrice.toFixed(2)),
      quantity: Math.floor(numericQty),
      category,
      imageUrl: finalImageUrl,
      cloudinaryId,
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', protect, adminOnly, upload.single('image'), async (req, res, next) => {
  try {
    const existing = await store.findProductById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const { name, description, price, quantity, category, imageUrl } = req.body || {};
    const updates = {};

    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof description === 'string' && description.trim()) {
      updates.description = description.trim();
    }
    if (price !== undefined && price !== '') {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({ message: 'Price must be a non-negative number.' });
      }
      updates.price = Number(numericPrice.toFixed(2));
    }
    if (quantity !== undefined && quantity !== '') {
      const numericQty = Number(quantity);
      if (!Number.isFinite(numericQty) || numericQty < 0) {
        return res.status(400).json({ message: 'Quantity must be a non-negative integer.' });
      }
      updates.quantity = Math.floor(numericQty);
    }
    if (typeof category === 'string' && category.trim()) {
      updates.category = category.trim();
    }
    if (typeof imageUrl === 'string') {
      updates.imageUrl = imageUrl.trim();
    }

    if (req.file) {
      const uploaded = await uploadProductImage(req.file);
      if (uploaded) {
        if (existing.cloudinaryId) {
          await deleteProductImage(existing.cloudinaryId);
        }
        updates.imageUrl = uploaded.imageUrl;
        updates.cloudinaryId = uploaded.cloudinaryId;
      }
    }

    const product = await store.updateProduct(req.params.id, updates);
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const existing = await store.findProductById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    if (existing.cloudinaryId) {
      await deleteProductImage(existing.cloudinaryId);
    }
    await store.deleteProduct(req.params.id);
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
