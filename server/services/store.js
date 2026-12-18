import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, isMongoConfigured } from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

const PREVIEW_CATEGORIES = [
  {
    _id: 'cat_workstation',
    name: 'Workstation Hardware',
    description: 'Machined input devices, ergonomic mounts, and precision desk infrastructure.',
  },
  {
    _id: 'cat_metrology',
    name: 'Precision Metrology',
    description: 'Calibrated measurement instruments, digital calipers, and inspection trays.',
  },
  {
    _id: 'cat_lighting',
    name: 'Studio Lighting',
    description: 'Architectural LED task illumination with high-CRI neutral output.',
  },
  {
    _id: 'cat_connectivity',
    name: 'Connectivity & Power',
    description: 'Thunderbolt workstation docks, braided bus cables, and power hubs.',
  },
];

const PREVIEW_PRODUCTS = [
  {
    _id: 'prod_kestrel_tkl',
    name: 'Kestrel CNC-75 Mechanical Keyboard',
    description:
      'Bead-blasted 6063 anodized aluminum chassis with gasket-mounted tactile switches, double-shot PBT slate keycaps, and detachable braided USB-C interconnect.',
    price: 249.0,
    quantity: 28,
    category: 'cat_workstation',
    imageUrl: '/src/assets/images/prod_mechanical_keyboard_1797570596898.jpg',
    cloudinaryId: '',
  },
  {
    _id: 'prod_arc_monitor_arm',
    name: 'Arc M1 Articulated Monitor Arm',
    description:
      'Counterbalanced gas-spring VESA mount machined from matte charcoal aluminum with integrated internal cable routing and tool-free tension calibration.',
    price: 185.0,
    quantity: 14,
    category: 'cat_workstation',
    imageUrl: '/src/assets/images/prod_monitor_arm_1797570594822.jpg',
    cloudinaryId: '',
  },
  {
    _id: 'prod_caliper_150',
    name: 'Digimatic 150mm Precision Caliper Kit',
    description:
      'Hardened stainless steel digital vernier caliper with 0.01mm resolution, zero-drift capacitive encoder, and CNC-milled billet aluminum storage tray.',
    price: 164.5,
    quantity: 9,
    category: 'cat_metrology',
    imageUrl: '/src/assets/images/prod_precision_caliper_1797570597328.jpg',
    cloudinaryId: '',
  },
  {
    _id: 'prod_atelier_task_lamp',
    name: 'Atelier Brass & Matte Task Lamp',
    description:
      'Dual-articulated architectural luminaire with 97 CRI warm-neutral LED bar, machined brass friction hinges, and weighted cast-iron base.',
    price: 310.0,
    quantity: 6,
    category: 'cat_lighting',
    imageUrl: '/src/assets/images/prod_task_lamp_1797570596600.jpg',
    cloudinaryId: '',
  },
  {
    _id: 'prod_tb4_dock',
    name: 'Vektor Thunderbolt 4 Workstation Dock',
    description:
      'Milled silver aluminum 11-port expansion hub delivering 96W host power delivery, dual 4K display output, UHS-II SD reader, and 40Gbps throughput.',
    price: 279.0,
    quantity: 21,
    category: 'cat_connectivity',
    imageUrl: '/src/assets/images/prod_thunderbolt_dock_1797570596580.jpg',
    cloudinaryId: '',
  },
  {
    _id: 'prod_studio_desk_mat',
    name: 'Merino Acoustic Desk Pad & Tray Set',
    description:
      'Dense 4mm German merino wool felt work surface paired with an anodized aluminum pen and hardware catchall tray.',
    price: 88.0,
    quantity: 42,
    category: 'cat_workstation',
    imageUrl: '/src/assets/images/hero_workspace_equipment_1797570595816.jpg',
    cloudinaryId: '',
  },
];

function getPreviewStoreFile() {
  const isServerless = Boolean(process.env.VERCEL);
  const baseDir = isServerless ? '/tmp' : path.resolve(process.cwd(), '.data');
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }
  return path.join(baseDir, 'preview-store.json');
}

function readPreviewStore() {
  const filePath = getPreviewStoreFile();
  if (!fs.existsSync(filePath)) {
    const now = new Date().toISOString();
    const initial = {
      users: [],
      categories: PREVIEW_CATEGORIES.map((c) => ({ ...c, createdAt: now, updatedAt: now })),
      products: PREVIEW_PRODUCTS.map((p) => ({ ...p, createdAt: now, updatedAt: now })),
      orders: [],
    };
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2));
    return initial;
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

function writePreviewStore(data) {
  const filePath = getPreviewStoreFile();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function newId(prefix) {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

function sanitizeUserDoc(doc, { includeSecrets = false } = {}) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (!includeSecrets) {
    delete obj.password;
    delete obj.verificationToken;
    delete obj.resetPasswordToken;
    delete obj.resetPasswordExpire;
  }
  return obj;
}

function hydratePreviewProduct(product, categories) {
  const cat = categories.find((c) => String(c._id) === String(product.category));
  return {
    ...product,
    category: cat ? { _id: cat._id, name: cat.name, description: cat.description } : product.category,
  };
}

function hydratePreviewOrder(order, users) {
  const u = users.find((usr) => String(usr._id) === String(order.user));
  return {
    ...order,
    user: u
      ? { _id: u._id, name: u.name, email: u.email, phone: u.phone, address: u.address }
      : order.user,
  };
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(String(id));
}

const store = {
  async ensureReady() {
    if (isMongoConfigured()) {
      await connectDB();
    }
  },

  async hasAdmin() {
    if (isMongoConfigured()) {
      await connectDB();
      const count = await User.countDocuments({ role: 'admin' });
      return count > 0;
    }
    const db = readPreviewStore();
    return db.users.some((u) => u.role === 'admin');
  },

  async findUserById(id, options = {}) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      const query = User.findById(id);
      if (options.includeSecrets) {
        query.select('+password +verificationToken +resetPasswordToken +resetPasswordExpire');
      }
      const user = await query;
      return sanitizeUserDoc(user, options);
    }
    const db = readPreviewStore();
    const user = db.users.find((u) => String(u._id) === String(id));
    return sanitizeUserDoc(user, options);
  },

  async findUserByEmail(email, options = {}) {
    const normalized = String(email || '').trim().toLowerCase();
    if (isMongoConfigured()) {
      await connectDB();
      const query = User.findOne({ email: normalized });
      if (options.includeSecrets) {
        query.select('+password +verificationToken +resetPasswordToken +resetPasswordExpire');
      }
      const user = await query;
      return sanitizeUserDoc(user, options);
    }
    const db = readPreviewStore();
    const user = db.users.find((u) => u.email === normalized);
    return sanitizeUserDoc(user, options);
  },

  async findUserByVerificationToken(tokenHash) {
    if (isMongoConfigured()) {
      await connectDB();
      const user = await User.findOne({ verificationToken: tokenHash }).select(
        '+verificationToken'
      );
      return sanitizeUserDoc(user, { includeSecrets: true });
    }
    const db = readPreviewStore();
    const user = db.users.find((u) => u.verificationToken === tokenHash);
    return sanitizeUserDoc(user, { includeSecrets: true });
  },

  async findUserByResetToken(tokenHash) {
    const now = Date.now();
    if (isMongoConfigured()) {
      await connectDB();
      const user = await User.findOne({
        resetPasswordToken: tokenHash,
        resetPasswordExpire: { $gt: new Date(now) },
      }).select('+resetPasswordToken +resetPasswordExpire');
      return sanitizeUserDoc(user, { includeSecrets: true });
    }
    const db = readPreviewStore();
    const user = db.users.find(
      (u) =>
        u.resetPasswordToken === tokenHash &&
        u.resetPasswordExpire &&
        new Date(u.resetPasswordExpire).getTime() > now
    );
    return sanitizeUserDoc(user, { includeSecrets: true });
  },

  async verifyUserPassword(userWithPassword, candidatePassword) {
    return bcrypt.compare(String(candidatePassword), userWithPassword.password);
  },

  async createUser(data) {
    if (isMongoConfigured()) {
      await connectDB();
      const user = await User.create(data);
      return sanitizeUserDoc(user);
    }
    const db = readPreviewStore();
    const normalizedEmail = String(data.email).trim().toLowerCase();
    if (db.users.some((u) => u.email === normalizedEmail)) {
      const err = new Error('Email already registered');
      err.statusCode = 400;
      throw err;
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(String(data.password), salt);
    const now = new Date().toISOString();
    const user = {
      _id: newId('usr'),
      name: String(data.name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: String(data.phone || '').trim(),
      address: String(data.address || '').trim(),
      role: data.role === 'admin' ? 'admin' : 'user',
      isVerified: Boolean(data.isVerified),
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      verificationToken: data.verificationToken || undefined,
      resetPasswordToken: undefined,
      resetPasswordExpire: undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    writePreviewStore(db);
    return sanitizeUserDoc(user);
  },

  async updateUser(id, updates) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      const user = await User.findById(id).select(
        '+password +verificationToken +resetPasswordToken +resetPasswordExpire'
      );
      if (!user) return null;
      Object.entries(updates).forEach(([key, val]) => {
        if (val === undefined) {
          user[key] = undefined;
        } else {
          user[key] = val;
        }
      });
      await user.save();
      return sanitizeUserDoc(user);
    }
    const db = readPreviewStore();
    const idx = db.users.findIndex((u) => String(u._id) === String(id));
    if (idx === -1) return null;
    const nextUser = { ...db.users[idx] };
    for (const [key, val] of Object.entries(updates)) {
      if (key === 'password' && val) {
        const salt = await bcrypt.genSalt(10);
        nextUser.password = await bcrypt.hash(String(val), salt);
      } else {
        nextUser[key] = val;
      }
    }
    nextUser.updatedAt = new Date().toISOString();
    db.users[idx] = nextUser;
    writePreviewStore(db);
    return sanitizeUserDoc(nextUser);
  },

  async listUsers() {
    if (isMongoConfigured()) {
      await connectDB();
      const users = await User.find().sort({ createdAt: -1 }).lean();
      return users.map((u) => sanitizeUserDoc(u));
    }
    const db = readPreviewStore();
    return [...db.users]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((u) => sanitizeUserDoc(u));
  },

  async deleteUser(id) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      return User.findByIdAndDelete(id);
    }
    const db = readPreviewStore();
    const idx = db.users.findIndex((u) => String(u._id) === String(id));
    if (idx === -1) return null;
    const [removed] = db.users.splice(idx, 1);
    writePreviewStore(db);
    return sanitizeUserDoc(removed);
  },

  // Categories
  async listCategories() {
    if (isMongoConfigured()) {
      await connectDB();
      return Category.find().sort({ name: 1 }).lean();
    }
    const db = readPreviewStore();
    return [...db.categories].sort((a, b) => a.name.localeCompare(b.name));
  },

  async findCategoryById(id) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      return Category.findById(id).lean();
    }
    const db = readPreviewStore();
    return db.categories.find((c) => String(c._id) === String(id)) || null;
  },

  async findCategoryByName(name) {
    const clean = String(name || '').trim();
    if (isMongoConfigured()) {
      await connectDB();
      return Category.findOne({ name: { $regex: `^${clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }).lean();
    }
    const db = readPreviewStore();
    return db.categories.find((c) => c.name.toLowerCase() === clean.toLowerCase()) || null;
  },

  async createCategory(data) {
    if (isMongoConfigured()) {
      await connectDB();
      const cat = await Category.create(data);
      return cat.toObject();
    }
    const db = readPreviewStore();
    const cleanName = String(data.name).trim();
    if (db.categories.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      const err = new Error('Category already exists');
      err.statusCode = 400;
      throw err;
    }
    const now = new Date().toISOString();
    const cat = {
      _id: newId('cat'),
      name: cleanName,
      description: String(data.description || '').trim(),
      createdAt: now,
      updatedAt: now,
    };
    db.categories.push(cat);
    writePreviewStore(db);
    return cat;
  },

  async updateCategory(id, data) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      return Category.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
    }
    const db = readPreviewStore();
    const idx = db.categories.findIndex((c) => String(c._id) === String(id));
    if (idx === -1) return null;
    if (data.name) {
      const dup = db.categories.some(
        (c) => String(c._id) !== String(id) && c.name.toLowerCase() === String(data.name).trim().toLowerCase()
      );
      if (dup) {
        const err = new Error('Category name already exists');
        err.statusCode = 400;
        throw err;
      }
    }
    db.categories[idx] = {
      ...db.categories[idx],
      name: data.name !== undefined ? String(data.name).trim() : db.categories[idx].name,
      description:
        data.description !== undefined
          ? String(data.description).trim()
          : db.categories[idx].description,
      updatedAt: new Date().toISOString(),
    };
    writePreviewStore(db);
    return db.categories[idx];
  },

  async deleteCategory(id) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      const usedCount = await Product.countDocuments({ category: id });
      if (usedCount > 0) {
        const err = new Error(`Cannot delete category assigned to ${usedCount} product(s).`);
        err.statusCode = 400;
        throw err;
      }
      return Category.findByIdAndDelete(id).lean();
    }
    const db = readPreviewStore();
    const usedCount = db.products.filter((p) => String(p.category) === String(id)).length;
    if (usedCount > 0) {
      const err = new Error(`Cannot delete category assigned to ${usedCount} product(s).`);
      err.statusCode = 400;
      throw err;
    }
    const idx = db.categories.findIndex((c) => String(c._id) === String(id));
    if (idx === -1) return null;
    const [removed] = db.categories.splice(idx, 1);
    writePreviewStore(db);
    return removed;
  },

  // Products
  async listProducts({ search = '', category = '', stockStatus = '' } = {}) {
    if (isMongoConfigured()) {
      await connectDB();
      const filter = {};
      if (search && String(search).trim()) {
        const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [
          { name: { $regex: escaped, $options: 'i' } },
          { description: { $regex: escaped, $options: 'i' } },
        ];
      }
      if (category && category !== 'all' && isValidObjectId(category)) {
        filter.category = category;
      }
      if (stockStatus === 'in_stock') {
        filter.quantity = { $gt: 0 };
      } else if (stockStatus === 'low_stock') {
        filter.quantity = { $gt: 0, $lte: 10 };
      } else if (stockStatus === 'out_of_stock') {
        filter.quantity = 0;
      }
      return Product.find(filter)
        .populate('category', 'name description')
        .sort({ createdAt: -1 })
        .lean();
    }

    const db = readPreviewStore();
    let list = db.products.map((p) => hydratePreviewProduct(p, db.categories));
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }
    if (category && category !== 'all') {
      list = list.filter(
        (p) => String(p.category?._id || p.category) === String(category)
      );
    }
    if (stockStatus === 'in_stock') {
      list = list.filter((p) => p.quantity > 0);
    } else if (stockStatus === 'low_stock') {
      list = list.filter((p) => p.quantity > 0 && p.quantity <= 10);
    } else if (stockStatus === 'out_of_stock') {
      list = list.filter((p) => p.quantity === 0);
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findProductById(id) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      return Product.findById(id).populate('category', 'name description').lean();
    }
    const db = readPreviewStore();
    const prod = db.products.find((p) => String(p._id) === String(id));
    return prod ? hydratePreviewProduct(prod, db.categories) : null;
  },

  async createProduct(data) {
    if (isMongoConfigured()) {
      await connectDB();
      const created = await Product.create(data);
      return Product.findById(created._id).populate('category', 'name description').lean();
    }
    const db = readPreviewStore();
    const catExists = db.categories.some((c) => String(c._id) === String(data.category));
    if (!catExists) {
      const err = new Error('Selected category not found');
      err.statusCode = 400;
      throw err;
    }
    const now = new Date().toISOString();
    const prod = {
      _id: newId('prod'),
      name: String(data.name).trim(),
      description: String(data.description).trim(),
      price: Number(data.price),
      quantity: Math.max(0, Math.floor(Number(data.quantity))),
      category: String(data.category),
      imageUrl: String(data.imageUrl || ''),
      cloudinaryId: String(data.cloudinaryId || ''),
      createdAt: now,
      updatedAt: now,
    };
    db.products.push(prod);
    writePreviewStore(db);
    return hydratePreviewProduct(prod, db.categories);
  },

  async updateProduct(id, data) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      return Product.findByIdAndUpdate(id, data, { new: true, runValidators: true })
        .populate('category', 'name description')
        .lean();
    }
    const db = readPreviewStore();
    const idx = db.products.findIndex((p) => String(p._id) === String(id));
    if (idx === -1) return null;
    const current = db.products[idx];
    db.products[idx] = {
      ...current,
      name: data.name !== undefined ? String(data.name).trim() : current.name,
      description:
        data.description !== undefined ? String(data.description).trim() : current.description,
      price: data.price !== undefined ? Number(data.price) : current.price,
      quantity:
        data.quantity !== undefined ? Math.max(0, Math.floor(Number(data.quantity))) : current.quantity,
      category: data.category !== undefined ? String(data.category) : current.category,
      imageUrl: data.imageUrl !== undefined ? String(data.imageUrl) : current.imageUrl,
      cloudinaryId: data.cloudinaryId !== undefined ? String(data.cloudinaryId) : current.cloudinaryId,
      updatedAt: new Date().toISOString(),
    };
    writePreviewStore(db);
    return hydratePreviewProduct(db.products[idx], db.categories);
  },

  async deleteProduct(id) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      return Product.findByIdAndDelete(id).lean();
    }
    const db = readPreviewStore();
    const idx = db.products.findIndex((p) => String(p._id) === String(id));
    if (idx === -1) return null;
    const [removed] = db.products.splice(idx, 1);
    writePreviewStore(db);
    return removed;
  },

  // Orders & Atomic Stock Deduction
  async placeOrder({ userId, items, shippingAddress }) {
    if (!Array.isArray(items) || items.length === 0) {
      const err = new Error('Order must contain at least one item.');
      err.statusCode = 400;
      throw err;
    }

    if (isMongoConfigured()) {
      await connectDB();
      const deducted = [];
      try {
        const resolvedItems = [];
        let totalAmount = 0;

        for (const item of items) {
          const qty = Math.floor(Number(item.quantity));
          if (!isValidObjectId(item.productId) || qty < 1) {
            const err = new Error('Invalid product or quantity in order.');
            err.statusCode = 400;
            throw err;
          }
          const updatedProd = await Product.findOneAndUpdate(
            { _id: item.productId, quantity: { $gte: qty } },
            { $inc: { quantity: -qty } },
            { new: true }
          );
          if (!updatedProd) {
            const existing = await Product.findById(item.productId).lean();
            const err = new Error(
              existing
                ? `Insufficient stock for "${existing.name}" (available: ${existing.quantity}).`
                : 'One or more products are no longer available.'
            );
            err.statusCode = 400;
            throw err;
          }
          deducted.push({ productId: updatedProd._id, quantity: qty });
          resolvedItems.push({
            product: updatedProd._id,
            name: updatedProd.name,
            quantity: qty,
            price: updatedProd.price,
          });
          totalAmount += Number(updatedProd.price) * qty;
        }

        const order = await Order.create({
          user: userId,
          items: resolvedItems,
          totalAmount: Number(totalAmount.toFixed(2)),
          shippingAddress: String(shippingAddress).trim(),
          status: 'Pending',
        });

        return Order.findById(order._id)
          .populate('user', 'name email phone address')
          .lean();
      } catch (err) {
        // Rollback stock deductions if any later item or order creation fails
        for (const d of deducted) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { quantity: d.quantity } });
        }
        throw err;
      }
    }

    const db = readPreviewStore();
    const resolvedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const qty = Math.floor(Number(item.quantity));
      if (!item.productId || qty < 1) {
        const err = new Error('Invalid product or quantity in order.');
        err.statusCode = 400;
        throw err;
      }
      const prod = db.products.find((p) => String(p._id) === String(item.productId));
      if (!prod) {
        const err = new Error('One or more products are no longer available.');
        err.statusCode = 400;
        throw err;
      }
      if (prod.quantity < qty) {
        const err = new Error(
          `Insufficient stock for "${prod.name}" (available: ${prod.quantity}).`
        );
        err.statusCode = 400;
        throw err;
      }
      resolvedItems.push({
        product: prod._id,
        name: prod.name,
        quantity: qty,
        price: prod.price,
      });
      totalAmount += Number(prod.price) * qty;
    }

    // Apply deductions after validating all lines
    for (const line of resolvedItems) {
      const prod = db.products.find((p) => String(p._id) === String(line.product));
      prod.quantity -= line.quantity;
      prod.updatedAt = new Date().toISOString();
    }

    const now = new Date().toISOString();
    const order = {
      _id: newId('ord'),
      user: String(userId),
      items: resolvedItems,
      totalAmount: Number(totalAmount.toFixed(2)),
      shippingAddress: String(shippingAddress).trim(),
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };
    db.orders.push(order);
    writePreviewStore(db);
    return hydratePreviewOrder(order, db.users);
  },

  async listUserOrders(userId) {
    if (isMongoConfigured()) {
      await connectDB();
      return Order.find({ user: userId })
        .populate('user', 'name email phone address')
        .sort({ createdAt: -1 })
        .lean();
    }
    const db = readPreviewStore();
    return db.orders
      .filter((o) => String(o.user) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((o) => hydratePreviewOrder(o, db.users));
  },

  async listAllOrders({ status = '' } = {}) {
    if (isMongoConfigured()) {
      await connectDB();
      const filter = {};
      if (status && status !== 'All') {
        filter.status = status;
      }
      return Order.find(filter)
        .populate('user', 'name email phone address')
        .sort({ createdAt: -1 })
        .lean();
    }
    const db = readPreviewStore();
    let orders = [...db.orders];
    if (status && status !== 'All') {
      orders = orders.filter((o) => o.status === status);
    }
    return orders
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((o) => hydratePreviewOrder(o, db.users));
  },

  async findOrderById(id) {
    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      return Order.findById(id).populate('user', 'name email phone address').lean();
    }
    const db = readPreviewStore();
    const order = db.orders.find((o) => String(o._id) === String(id));
    return order ? hydratePreviewOrder(order, db.users) : null;
  },

  async updateOrderStatus(id, nextStatus) {
    const allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(nextStatus)) {
      const err = new Error('Invalid order status.');
      err.statusCode = 400;
      throw err;
    }

    if (isMongoConfigured()) {
      await connectDB();
      if (!isValidObjectId(id)) return null;
      const order = await Order.findById(id);
      if (!order) return null;
      const previousStatus = order.status;
      if (previousStatus === nextStatus) {
        const hydrated = await Order.findById(id)
          .populate('user', 'name email phone address')
          .lean();
        return { order: hydrated, previousStatus };
      }

      if (previousStatus !== 'Cancelled' && nextStatus === 'Cancelled') {
        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { quantity: item.quantity },
          });
        }
      } else if (previousStatus === 'Cancelled' && nextStatus !== 'Cancelled') {
        for (const item of order.items) {
          const updated = await Product.findOneAndUpdate(
            { _id: item.product, quantity: { $gte: item.quantity } },
            { $inc: { quantity: -item.quantity } },
            { new: true }
          );
          if (!updated) {
            const err = new Error(`Insufficient stock to reactivate order item "${item.name}".`);
            err.statusCode = 400;
            throw err;
          }
        }
      }

      order.status = nextStatus;
      await order.save();
      const hydrated = await Order.findById(id)
        .populate('user', 'name email phone address')
        .lean();
      return { order: hydrated, previousStatus };
    }

    const db = readPreviewStore();
    const idx = db.orders.findIndex((o) => String(o._id) === String(id));
    if (idx === -1) return null;
    const order = db.orders[idx];
    const previousStatus = order.status;

    if (previousStatus !== 'Cancelled' && nextStatus === 'Cancelled') {
      for (const item of order.items) {
        const prod = db.products.find((p) => String(p._id) === String(item.product));
        if (prod) {
          prod.quantity += item.quantity;
          prod.updatedAt = new Date().toISOString();
        }
      }
    } else if (previousStatus === 'Cancelled' && nextStatus !== 'Cancelled') {
      for (const item of order.items) {
        const prod = db.products.find((p) => String(p._id) === String(item.product));
        if (!prod || prod.quantity < item.quantity) {
          const err = new Error(`Insufficient stock to reactivate order item "${item.name}".`);
          err.statusCode = 400;
          throw err;
        }
      }
      for (const item of order.items) {
        const prod = db.products.find((p) => String(p._id) === String(item.product));
        prod.quantity -= item.quantity;
        prod.updatedAt = new Date().toISOString();
      }
    }

    order.status = nextStatus;
    order.updatedAt = new Date().toISOString();
    db.orders[idx] = order;
    writePreviewStore(db);
    return { order: hydratePreviewOrder(order, db.users), previousStatus };
  },

  async getAdminStats() {
    let users = [];
    let products = [];
    let orders = [];

    if (isMongoConfigured()) {
      await connectDB();
      [users, products, orders] = await Promise.all([
        User.find().select('role createdAt').lean(),
        Product.find().select('quantity').lean(),
        Order.find().select('status totalAmount createdAt').lean(),
      ]);
    } else {
      const db = readPreviewStore();
      users = db.users;
      products = db.products;
      orders = db.orders;
    }

    const totalUsers = users.length;
    const totalProducts = products.length;
    const totalUnitsInStock = products.reduce((sum, p) => sum + Number(p.quantity || 0), 0);
    const lowStockProducts = products.filter((p) => p.quantity > 0 && p.quantity <= 10).length;
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const processingOrders = orders.filter((o) => o.status === 'Processing').length;
    const shippedOrders = orders.filter((o) => o.status === 'Shipped').length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled').length;

    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = Number(
      activeOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0).toFixed(2)
    );

    // Build last 7 days revenue & order count series
    const dayMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dayMap.set(key, { date: label, revenue: 0, orders: 0 });
    }
    for (const o of activeOrders) {
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      if (dayMap.has(key)) {
        const entry = dayMap.get(key);
        entry.revenue = Number((entry.revenue + Number(o.totalAmount || 0)).toFixed(2));
        entry.orders += 1;
      }
    }

    return {
      totalUsers,
      totalProducts,
      totalUnitsInStock,
      lowStockProducts,
      totalOrders,
      pendingOrders,
      processingOrders,
      shippedOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      revenueSeries: Array.from(dayMap.values()),
    };
  },
};

export default store;
