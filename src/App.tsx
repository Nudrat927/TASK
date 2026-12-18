/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import StorefrontLayout from './components/StorefrontLayout';
import AdminLayout from './components/AdminLayout';
import ShopPage from './pages/ShopPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import OrdersPage from './pages/OrdersPage';
import ProfilePage from './pages/ProfilePage';
import {
  LoginPage,
  RegisterPage,
  VerifyEmailPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                fontSize: '13px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              },
            }}
          />
          <Routes>
            {/* Storefront & Customer Routes */}
            <Route
              path="/"
              element={
                <StorefrontLayout>
                  <ShopPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/shop"
              element={
                <StorefrontLayout>
                  <ShopPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/product/:id"
              element={
                <StorefrontLayout>
                  <ProductDetailPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/checkout"
              element={
                <StorefrontLayout>
                  <CheckoutPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/orders"
              element={
                <StorefrontLayout>
                  <OrdersPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/profile"
              element={
                <StorefrontLayout>
                  <ProfilePage />
                </StorefrontLayout>
              }
            />

            {/* Authentication & Email Verification Routes */}
            <Route
              path="/login"
              element={
                <StorefrontLayout>
                  <LoginPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/register"
              element={
                <StorefrontLayout>
                  <RegisterPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/verify-email/:token"
              element={
                <StorefrontLayout>
                  <VerifyEmailPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <StorefrontLayout>
                  <ForgotPasswordPage />
                </StorefrontLayout>
              }
            />
            <Route
              path="/reset-password/:token"
              element={
                <StorefrontLayout>
                  <ResetPasswordPage />
                </StorefrontLayout>
              }
            />

            {/* Admin Console Routes */}
            <Route
              path="/admin"
              element={
                <AdminLayout>
                  <AdminDashboardPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/products"
              element={
                <AdminLayout>
                  <AdminProductsPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <AdminLayout>
                  <AdminCategoriesPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <AdminLayout>
                  <AdminOrdersPage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminLayout>
                  <AdminUsersPage />
                </AdminLayout>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
