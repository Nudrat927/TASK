import crypto from 'crypto';
import express from 'express';
import store from '../services/store.js';
import { protect, signAuthToken } from '../middleware/auth.js';
import {
  sendVerificationEmail,
  sendVerificationSuccessEmail,
  sendPasswordResetEmail,
  sendPasswordResetSuccessEmail,
} from '../utils/email.js';

const router = express.Router();

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function getClientBaseUrl(req) {
  const configured = process.env.CLIENT_URL || process.env.APP_URL;
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // fall through
    }
  }
  const origin = req.headers.origin;
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // fall through
    }
  }
  return 'http://localhost:3000';
}

function timingSafeMatch(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// First-run admin setup status
router.get('/setup-status', async (_req, res, next) => {
  try {
    const adminExists = await store.hasAdmin();
    res.json({
      needsAdminSetup: !adminExists,
      passcodeRequired: Boolean(
        process.env.ADMIN_SETUP_PASSCODE && process.env.ADMIN_SETUP_PASSCODE.trim()
      ),
    });
  } catch (err) {
    next(err);
  }
});

// One-time bootstrap route for initial Admin creation when DB has no admin yet
router.post('/setup-admin', async (req, res, next) => {
  try {
    const adminExists = await store.hasAdmin();
    if (adminExists) {
      return res.status(403).json({
        message: 'Initial administrator account has already been configured.',
      });
    }

    const { name, email, password, passcode } = req.body || {};
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      password.length < 6
    ) {
      return res.status(400).json({
        message: 'Name, valid email, and password (min 6 characters) are required.',
      });
    }

    const envPasscode = process.env.ADMIN_SETUP_PASSCODE?.trim();
    if (envPasscode) {
      if (typeof passcode !== 'string' || !timingSafeMatch(passcode, envPasscode)) {
        return res.status(403).json({ message: 'Invalid admin setup passcode.' });
      }
    }

    const adminUser = await store.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'admin',
      isVerified: true,
      isActive: true,
    });

    const token = signAuthToken(adminUser);
    res.status(201).json({ token, user: adminUser });
  } catch (err) {
    next(err);
  }
});

// 1. User Signup + Verification Email
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone = '', address = '' } = req.body || {};
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.includes('@') ||
      password.length < 6
    ) {
      return res.status(400).json({
        message: 'Valid name, email address, and password (at least 6 characters) are required.',
      });
    }

    const existing = await store.findUserByEmail(email);
    if (existing) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = hashToken(rawToken);

    const user = await store.createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: typeof phone === 'string' ? phone.trim() : '',
      address: typeof address === 'string' ? address.trim() : '',
      role: 'user',
      isVerified: false,
      isActive: true,
      verificationToken: hashedToken,
    });

    const verifyUrl = `${getClientBaseUrl(req)}/verify-email/${rawToken}`;
    try {
      await sendVerificationEmail(user, verifyUrl);
    } catch (mailErr) {
      console.error('Failed to send verification email:', mailErr);
    }

    res.status(201).json({
      message:
        'Account created. Please check your email inbox and click the verification link before signing in.',
    });
  } catch (err) {
    next(err);
  }
});

// 2. Verify Email + Confirmation Email
router.get('/verify-email/:token', async (req, res, next) => {
  try {
    const rawToken = req.params.token;
    if (!rawToken || typeof rawToken !== 'string') {
      return res.status(400).json({ message: 'Verification token is required.' });
    }

    const user = await store.findUserByVerificationToken(hashToken(rawToken));
    if (!user) {
      return res.status(400).json({
        message: 'Verification link is invalid or has already been used.',
      });
    }

    const updated = await store.updateUser(user._id, {
      isVerified: true,
      verificationToken: undefined,
    });

    try {
      await sendVerificationSuccessEmail(updated);
    } catch (mailErr) {
      console.error('Failed to send verification success email:', mailErr);
    }

    res.json({ message: 'Email verified successfully. You may now sign in.' });
  } catch (err) {
    next(err);
  }
});

// Login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const userWithSecrets = await store.findUserByEmail(email, { includeSecrets: true });
    if (!userWithSecrets) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await store.verifyUserPassword(userWithSecrets, password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!userWithSecrets.isActive) {
      return res.status(403).json({
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    if (!userWithSecrets.isVerified) {
      return res.status(403).json({
        message: 'Please verify your email address using the link sent to your inbox before signing in.',
      });
    }

    const safeUser = await store.findUserById(userWithSecrets._id);
    const token = signAuthToken(safeUser);
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

// 3. Forgot Password (1-hour expiry link)
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const user = await store.findUserByEmail(email);
    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = hashToken(rawToken);
      const expireAt = new Date(Date.now() + 60 * 60 * 1000);

      await store.updateUser(user._id, {
        resetPasswordToken: hashedToken,
        resetPasswordExpire: expireAt,
      });

      const resetUrl = `${getClientBaseUrl(req)}/reset-password/${rawToken}`;
      try {
        await sendPasswordResetEmail(user, resetUrl);
      } catch (mailErr) {
        console.error('Failed to send reset email:', mailErr);
      }
    }

    res.json({
      message:
        'If an account exists for that email address, a password reset link has been sent (valid for 1 hour).',
    });
  } catch (err) {
    next(err);
  }
});

// 4. Reset Password + Confirmation Email
router.post('/reset-password/:token', async (req, res, next) => {
  try {
    const rawToken = req.params.token;
    const { password } = req.body || {};
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        message: 'New password must be at least 6 characters long.',
      });
    }

    const user = await store.findUserByResetToken(hashToken(rawToken));
    if (!user) {
      return res.status(400).json({
        message: 'Password reset link is invalid or has expired.',
      });
    }

    const updated = await store.updateUser(user._id, {
      password,
      resetPasswordToken: undefined,
      resetPasswordExpire: undefined,
    });

    try {
      await sendPasswordResetSuccessEmail(updated);
    } catch (mailErr) {
      console.error('Failed to send password updated email:', mailErr);
    }

    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

// Get Current User Profile
router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user });
});

// Update User Profile
router.put('/profile', protect, async (req, res, next) => {
  try {
    const { name, phone, address } = req.body || {};
    const updates = {};
    if (typeof name === 'string' && name.trim()) {
      updates.name = name.trim();
    }
    if (typeof phone === 'string') {
      updates.phone = phone.trim();
    }
    if (typeof address === 'string') {
      updates.address = address.trim();
    }
    const updated = await store.updateUser(req.user._id, updates);
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// Change Password (Authenticated) + Confirmation Email
router.put('/change-password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      return res.status(400).json({
        message: 'Current password and a new password (min 6 characters) are required.',
      });
    }

    const userWithSecrets = await store.findUserById(req.user._id, { includeSecrets: true });
    const isMatch = await store.verifyUserPassword(userWithSecrets, currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const updated = await store.updateUser(req.user._id, { password: newPassword });
    try {
      await sendPasswordResetSuccessEmail(updated);
    } catch (mailErr) {
      console.error('Failed to send password update email:', mailErr);
    }

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
