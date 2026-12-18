import express from 'express';
import store from '../services/store.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const categories = await store.listCategories();
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.post('/', protect, adminOnly, async (req, res, next) => {
  try {
    const { name, description = '' } = req.body || {};
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const existing = await store.findCategoryByName(name.trim());
    if (existing) {
      return res.status(400).json({ message: 'A category with this name already exists.' });
    }
    const category = await store.createCategory({
      name: name.trim(),
      description: typeof description === 'string' ? description.trim() : '',
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const { name, description } = req.body || {};
    const updates = {};
    if (typeof name === 'string' && name.trim()) {
      updates.name = name.trim();
    }
    if (typeof description === 'string') {
      updates.description = description.trim();
    }
    const category = await store.updateCategory(req.params.id, updates);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const removed = await store.deleteCategory(req.params.id);
    if (!removed) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
