import express from 'express';
import store from '../services/store.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', async (_req, res, next) => {
  try {
    const stats = await store.getAdminStats();
    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const users = await store.listUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/toggle-active', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    }
    const target = await store.findUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const updated = await store.updateUser(req.params.id, {
      isActive: !target.isActive,
    });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    }
    const deleted = await store.deleteUser(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json({ message: 'User account deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
