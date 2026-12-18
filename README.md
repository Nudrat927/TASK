# Kestrel Supply — Smart Inventory & Order Management System

A full-stack MERN (MongoDB, Express.js, React, Node.js) inventory, storefront, and order fulfillment platform with role-based access control, automated stock reservation/restoration, Cloudinary product uploads, Recharts analytics, and 6 automated Nodemailer SMTP HTML email workflows.

## Project Structure

- `/server` — Express.js + Mongoose backend:
  - `config/db.js` — Cached MongoDB Atlas/local connection manager
  - `models/` — `User`, `Category`, `Product`, and `Order` Mongoose schemas
  - `middleware/auth.js` — JWT `protect` and `adminOnly` middleware
  - `routes/` — Auth, Categories, Products, Orders, and Admin API endpoints
  - `utils/email.js` — Nodemailer SMTP transport + 6 HTML email templates
  - `utils/upload.js` — Multer + Cloudinary image upload utility
  - `seed.js` — CLI seed script for default verified Admin, categories, and sample products
- `/api/index.js` — Vercel serverless API handler exporting the Express app
- `/src` — React + Vite + Tailwind CSS + Recharts + React Hot Toast frontend
- `/server.ts` — Unified Node/Express + Vite server for local development and full-stack hosting
- `/vercel.json` — Vercel build, serverless function bundling, and SPA rewrite rules

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, `JWT_SECRET`, SMTP credentials, and Cloudinary keys.
3. Seed the MongoDB database with the default verified Admin (`admin@inventory.com` / `Admin@123`), categories, and sample products:
   ```bash
   npm run seed
   ```
4. Start the development server on port 3000:
   ```bash
   npm run dev
   ```

## Automated SMTP Email Triggers

1. **User Signup** — Sends verification link (`/verify-email/:token`); unverified accounts cannot log in.
2. **Email Verification** — Sends confirmation email once verified.
3. **Forgot Password** — Sends 1-hour expiring reset link (`/reset-password/:token`).
4. **Password Reset / Change** — Sends confirmation email after password update.
5. **Order Placement** — Sends itemized confirmation email and deducts product stock atomically.
6. **Order Status Update** — Sends status notification (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`) and restores product stock when cancelled.

## Vercel Deployment

1. Push this repository to GitHub and import into Vercel.
2. Add your environment variables from `.env.example` in **Project Settings → Environment Variables**.
3. Deploy — `vercel.json` builds the Vite frontend into `dist/` and routes `/api/*` to `/api/index.js`.
