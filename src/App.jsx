import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import { TryOnProvider } from './context/TryOnContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import { StorefrontLayout, TemplatePage } from './templates/TemplateRenderer.jsx';

import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import AdminRoute from './components/common/AdminRoute.jsx';
import SuperAdminRoute from './components/common/SuperAdminRoute.jsx';
import AdminPortalRoute from './components/common/AdminPortalRoute.jsx';
import PhoneVerifyModal from './components/common/PhoneVerifyModal.jsx';

// Superadmin & Admin Management Portals
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard.jsx';
import AdminPortalDashboard from './pages/adminPortal/AdminPortalDashboard.jsx';

// Customer Pages
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import OrderSuccess from './pages/OrderSuccess.jsx';
import Wishlist from './pages/Wishlist.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Profile from './pages/Profile.jsx';
import AboutUs from './pages/AboutUs.jsx';
import ContactUs from './pages/ContactUs.jsx';
import FAQ from './pages/FAQ.jsx';
import ShippingPolicy from './pages/ShippingPolicy.jsx';
import ReturnPolicy from './pages/ReturnPolicy.jsx';
import PrivacyPolicy from './pages/PrivacyPolicy.jsx';
import TermsConditions from './pages/TermsConditions.jsx';
import NotFound from './pages/NotFound.jsx';
import AnshuJewellersLanding from './pages/AnshuJewellersLanding.jsx';

// Admin Dashboard Pages
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminProducts from './pages/admin/AdminProducts.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import AdminCategories from './pages/admin/AdminCategories.jsx';
import AdminCategoryProducts from './pages/admin/AdminCategoryProducts.jsx';
import AdminBanners from './pages/admin/AdminBanners.jsx';
import AdminEnquiries from './pages/admin/AdminEnquiries.jsx';
import AdminSubscribers from './pages/admin/AdminSubscribers.jsx';
import AdminTrials from './pages/admin/AdminTrials.jsx';
import AdminPlayground from './pages/admin/AdminPlayground.jsx';
import AdminCredits from './pages/admin/AdminCredits.jsx';
import AdminHelp from './pages/admin/AdminHelp.jsx';
import AdminWhatsApp from './pages/admin/AdminWhatsApp.jsx';
import AdminReviews from './pages/admin/AdminReviews.jsx';

// Scroll to top automatically on route change
function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}

function AppShell() {
  const location = useLocation();

  // Multi-Domain Tenant Isolation:
  // Detect if current domain is Anshu Jewellers (e.g. anshujewellers.com) OR route /anshu-jewellers
  const rawHostname = typeof window !== 'undefined' ? window.location.hostname.replace(/^www\./, '').toLowerCase() : '';
  const searchParams = new URLSearchParams(location.search);
  const domainOverride = (searchParams.get('domain') || searchParams.get('store') || '').toLowerCase();
  const isAnshuJewellersDomain =
    rawHostname === 'anshu-jewellers-by-uday-jee.vercel.app' ||
    rawHostname.includes('anshu') ||
    rawHostname.includes('uday') ||
    domainOverride.includes('anshu');
  const isAnshuJewellersRoute =
    location.pathname === '/anshu-jewellers' || location.pathname.startsWith('/anshu-jewellers/');
  const isAnshuJewellers = isAnshuJewellersDomain || isAnshuJewellersRoute;

  // 100% ISOLATED JEWELLERY LANDING PAGE: Zero Subh Lagan elements (No Navbar, No Footer, No Saree Try-On)
  if (isAnshuJewellers) {
    return <AnshuJewellersLanding />;
  }

  const isSuperAdminRoute = location.pathname.startsWith('/superadmin');
  const isAdminPortalRoute = location.pathname.startsWith('/admin-portal');
  const isClientAdminRoute = location.pathname.startsWith('/admin') || location.pathname.startsWith('/client');
  const isDashboardRoute = isSuperAdminRoute || isAdminPortalRoute || isClientAdminRoute;
  const isCustomerAuthRoute = ['/login', '/register', '/forgot-password', '/reset-password'].includes(
    location.pathname
  );
  const isAuthRoute = isCustomerAuthRoute || location.pathname.endsWith('/login');
  const hideChrome = isDashboardRoute || isAuthRoute;

  const routesNode = (
        <Routes>
          {/* Dedicated Login Portals */}
          <Route path="/superadmin/login" element={<Login portal="superadmin" />} />
          <Route path="/admin-portal/login" element={<Login portal="admin" />} />
          <Route path="/admin/login" element={<Login portal="client" />} />
          <Route path="/client/login" element={<Navigate to="/admin/login" replace />} />

          {/* SuperAdmin Master Portal */}
          <Route
            path="/superadmin"
            element={
              <SuperAdminRoute>
                <SuperAdminDashboard />
              </SuperAdminRoute>
            }
          />

          {/* Admin Management Portal */}
          <Route
            path="/admin-portal"
            element={
              <AdminPortalRoute>
                <AdminPortalDashboard />
              </AdminPortalRoute>
            }
          />

          {/* Isolated Landing Pages */}
          <Route path="/anshu-jewellers" element={<AnshuJewellersLanding />} />

          {/* Customer Facing Storefront Routes (Rendered via active Template 01 / Template 02) */}
          <Route path="/" element={<TemplatePage page="home" />} />
          <Route path="/store/:storeSlug" element={<TemplatePage page="home" />} />
          <Route path="/store/:storeSlug/shop" element={<TemplatePage page="shop" />} />
          <Route path="/store/:storeSlug/about" element={<AboutUs />} />
          <Route path="/store/:storeSlug/contact" element={<ContactUs />} />
          <Route path="/store/:storeSlug/product/:identifier" element={<TemplatePage page="productDetail" />} />
          <Route path="/shop" element={<TemplatePage page="shop" />} />
          <Route path="/product/:identifier" element={<TemplatePage page="productDetail" />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/login" element={<Login portal="customer" />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/shipping-policy" element={<ShippingPolicy />} />
          <Route path="/return-policy" element={<ReturnPolicy />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-conditions" element={<TermsConditions />} />

          {/* Store Admin Panel Routes (/admin/*) — shown as Admin Panel to store owners */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/store"
            element={
              <AdminRoute>
                <AdminProducts />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <AdminRoute>
                <AdminProducts />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/sales"
            element={
              <AdminRoute>
                <AdminOrders />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <AdminRoute>
                <AdminOrders />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/trials"
            element={
              <AdminRoute>
                <AdminTrials />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/playground"
            element={
              <AdminRoute>
                <AdminPlayground />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/credits"
            element={
              <AdminRoute>
                <AdminCredits />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/help"
            element={
              <AdminRoute>
                <AdminHelp />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/support"
            element={
              <AdminRoute>
                <AdminEnquiries />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <AdminRoute>
                <AdminCategories />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/categories/:categorySlug"
            element={
              <AdminRoute>
                <AdminCategoryProducts />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/banners"
            element={
              <AdminRoute>
                <AdminBanners />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/enquiries"
            element={
              <AdminRoute>
                <AdminEnquiries />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/subscribers"
            element={
              <AdminRoute>
                <AdminSubscribers />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/whatsapp"
            element={
              <AdminRoute>
                <AdminWhatsApp />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/reviews"
            element={
              <AdminRoute>
                <AdminReviews />
              </AdminRoute>
            }
          />

          {/* Legacy /client/* redirects -> /admin/* (keeps /admin-portal untouched) */}
          <Route path="/client" element={<Navigate to="/admin" replace />} />
          <Route path="/client/store" element={<Navigate to="/admin/store" replace />} />
          <Route path="/client/products" element={<Navigate to="/admin/products" replace />} />
          <Route path="/client/sales" element={<Navigate to="/admin/sales" replace />} />
          <Route path="/client/orders" element={<Navigate to="/admin/orders" replace />} />
          <Route path="/client/trials" element={<Navigate to="/admin/trials" replace />} />
          <Route path="/client/playground" element={<Navigate to="/admin/playground" replace />} />
          <Route path="/client/credits" element={<Navigate to="/admin/credits" replace />} />
          <Route path="/client/help" element={<Navigate to="/admin/help" replace />} />
          <Route path="/client/support" element={<Navigate to="/admin/support" replace />} />
          <Route path="/client/categories" element={<Navigate to="/admin/categories" replace />} />
          <Route path="/client/categories/:categorySlug" element={<Navigate to="/admin/categories" replace />} />
          <Route path="/client/banners" element={<Navigate to="/admin/banners" replace />} />
          <Route path="/client/enquiries" element={<Navigate to="/admin/enquiries" replace />} />
          <Route path="/client/subscribers" element={<Navigate to="/admin/subscribers" replace />} />
          <Route path="/client/whatsapp" element={<Navigate to="/admin/whatsapp" replace />} />
          <Route path="/client/reviews" element={<Navigate to="/admin/reviews" replace />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
  );

  if (isCustomerAuthRoute) {
    return (
      <>
        <StorefrontLayout hideChrome={true}>{routesNode}</StorefrontLayout>
        <PhoneVerifyModal />
      </>
    );
  }

  if (hideChrome) {
    return (
      <div
        className={`min-h-screen flex flex-col ${
          isDashboardRoute ? 'bg-[#FDFBF7]' : 'bg-cream/30 text-brandText selection:bg-gold/30 selection:text-primary'
        }`}
      >
        <main className="flex-1">{routesNode}</main>
      </div>
    );
  }

  return (
    <>
      <StorefrontLayout hideChrome={false}>{routesNode}</StorefrontLayout>
      <PhoneVerifyModal />
    </>
  );
}

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <TryOnProvider>
              <StoreProvider>
                <ScrollToTop />
                <Toaster
                  position="top-right"
                  toastOptions={{
                    duration: 3500,
                    style: {
                      background: '#681B2C',
                      color: '#FFF8EF',
                      border: '1px solid #C6A15B',
                      fontSize: '12px',
                      fontFamily: 'Inter, sans-serif',
                    },
                    success: {
                      iconTheme: {
                        primary: '#C6A15B',
                        secondary: '#681B2C',
                      },
                    },
                    error: {
                      iconTheme: {
                        primary: '#EF4444',
                        secondary: '#FFFFFF',
                      },
                    },
                  }}
                />
                <AppShell />
              </StoreProvider>
            </TryOnProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
