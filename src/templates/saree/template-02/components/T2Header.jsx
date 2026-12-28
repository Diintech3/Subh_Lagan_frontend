import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Menu,
  X,
  Search,
  Heart,
  User,
  ShoppingBag,
  LogOut,
  Package,
  Shirt,
  ShieldCheck,
  ChevronRight,
  Coins,
  MapPin,
  Store,
} from 'lucide-react';
import { useAuth } from '../../../../context/AuthContext.jsx';
import { useCart } from '../../../../context/CartContext.jsx';
import { useWishlist } from '../../../../context/WishlistContext.jsx';
import { useStore } from '../../../../context/StoreContext.jsx';
import { useTryOn } from '../../../../context/TryOnContext.jsx';
import { getT2Link } from '../utils/t2Links.js';
import { getCachedT2Categories } from '../utils/t2CategoriesCache.js';
import { productApi } from '../../../../services/api.js';

/**
 * Twamev-inspired Smart Dual-State Header
 * - On Landing Hero (top): transparent overlay with crisp white icons & brand wordmark
 * - On Scroll Down: slides smoothly out of view for distraction-free browsing
 * - On Scroll Up / Hover: frosted translucent white bar with dark navy text & compact monogram
 * - On inner pages (PLP / PDP / Cart / Checkout): clean solid white header
 * - Left slide-out drawer displays 100% DYNAMIC categories from MongoDB (/api/categories)
 */
const T2Header = ({ isHome = false, isSplitOpen = false }) => {
  const { store, isBoutiqueStore, isSareeStore } = useStore();
  const { user, isAuthenticated, logout } = useAuth();
  const { totalQuantity } = useCart();
  const { wishlist } = useWishlist();
  const { openTryOn } = useTryOn();
  const navigate = useNavigate();
  const location = useLocation();

  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [headerBottom, setHeaderBottom] = useState(64);
  const [categories, setCategories] = useState([]);
  const [sidebarFilters, setSidebarFilters] = useState({ fabrics: [], occasions: [] });
  const sidebarFiltersLoadedRef = useRef(false);

  // Sticky scroll state (white header stays ALWAYS visible — never hides on scroll!)
  const [isScrolled, setIsScrolled] = useState(false);
  const headerRef = useRef(null);
  const accountRef = useRef(null);
  const mobileSheetRef = useRef(null);
  const searchInputRef = useRef(null);

  const getUserInitials = (name) => {
    if (!name) return 'SL';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const handleToggleAccount = () => {
    if (!accountOpen && headerRef.current) {
      setHeaderBottom(Math.max(0, Math.round(headerRef.current.getBoundingClientRect().bottom)));
    }
    setAccountOpen((p) => !p);
  };

  const wishlistCount = Array.isArray(wishlist) ? wishlist.length : 0;

  const announcements = [
    store?.trustBadge || '100% Pure Silk Mark Certified Heritage',
    store?.promoDiscount
      ? `${store.promoDiscount}${store.promoCode ? ` · Code: ${store.promoCode}` : ''}`
      : 'Free Delivery Above ₹1,999',
    'Cash on Delivery Available',
    'Easy Returns & Secure Checkout',
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % announcements.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [announcements.length]);

  // Fetch 100% dynamic categories via shared cache (prevents duplicate API calls)
  useEffect(() => {
    let mounted = true;
    getCachedT2Categories().then((cats) => {
      if (mounted && Array.isArray(cats)) {
        setCategories(cats);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Close drawer / search overlay / account menu on Escape & fully lock page scroll (html + body)
  useEffect(() => {
    if (!drawerOpen && !searchOpen && !accountOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setSearchOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen, searchOpen, accountOpen]);

  // Lazy-fetch dynamic Fabrics & Occasions when sidebar drawer opens
  useEffect(() => {
    if (!drawerOpen || sidebarFiltersLoadedRef.current) return;
    sidebarFiltersLoadedRef.current = true;
    productApi
      .getFilters({ store: store?.slug || 'subh-lagan' })
      .then((res) => {
        if (res?.success) {
          setSidebarFilters({
            fabrics: (res.fabrics || []).filter(Boolean),
            occasions: (res.occasions || []).filter(Boolean),
          });
        }
      })
      .catch(() => {});
  }, [drawerOpen, store?.slug]);

  // Keep sticky white header ALWAYS visible & publish exact height for /shop sticky utility bar
  useEffect(() => {
    const applyStickyOffset = () => {
      if (typeof document === 'undefined') return;
      const h = window.innerWidth >= 640 ? '70px' : '64px';
      document.documentElement.style.setProperty('--t2-sticky-top', isSplitOpen ? '0px' : h);
    };

    const onScroll = () => {
      setIsScrolled((window.scrollY || 0) > 32);
      applyStickyOffset();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', applyStickyOffset, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', applyStickyOffset);
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--t2-sticky-top', '0px');
      }
    };
  }, [location.pathname, isSplitOpen]);

  // Close menus on route change
  useEffect(() => {
    setDrawerOpen(false);
    setSearchOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  // Click outside account menu (desktop dropdown + portaled mobile sheet)
  useEffect(() => {
    const handleOutside = (e) => {
      if (
        (accountRef.current && accountRef.current.contains(e.target)) ||
        (mobileSheetRef.current && mobileSheetRef.current.contains(e.target))
      ) {
        return;
      }
      setAccountOpen(false);
    };
    if (accountOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    navigate(
      getT2Link(store, isBoutiqueStore, `/shop?search=${encodeURIComponent(searchText.trim())}`)
    );
    setSearchOpen(false);
    setSearchText('');
  };

  const brandName = store?.name || 'Subh Lagan Sarees';
  const monogram = brandName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  // Solid crisp white header everywhere so logo/icons stay legible & never crop the hero model
  const headerClass = 't2-header--solid';

  const topNavCategories = categories.slice(0, 2);

  return (
    <>
      {/* Non-sticky Champagne Announcement Bar */}
      <div className="t2-announcement w-full flex items-center justify-center px-4 text-center select-none">
        <span className="truncate">{announcements[announcementIdx % announcements.length]}</span>
      </div>

      {/* Main Persistent Solid White Header (sticky top-0 = zero jump & zero gap while scrolling!) */}
      <header
        ref={headerRef}
        className={`t2-header ${
          isSplitOpen ? 'relative shrink-0' : 'sticky top-0'
        } z-[100] ${headerClass}`}
      >
        <div className="max-w-[1600px] mx-auto px-3.5 sm:px-7 h-16 sm:h-[70px] flex items-center justify-between gap-2">
          {/* Left Cluster: Desktop-only Hamburger + Minimal Uppercase Nav (NO burger on mobile) */}
          <div className="hidden lg:flex items-center gap-6 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="p-1.5 -ml-1 hover:opacity-70 transition cursor-pointer"
            >
              <Menu className="w-5 h-5 stroke-[1.4]" />
            </button>

            <nav className="flex items-center gap-6">
              <Link
                to={getT2Link(store, isBoutiqueStore, '/shop')}
                className="text-[11px] uppercase tracking-[0.14em] font-medium hover:opacity-70 transition whitespace-nowrap"
              >
                Shop All
              </Link>
              {topNavCategories.map((cat) => (
                <Link
                  key={cat._id || cat.slug}
                  to={getT2Link(store, isBoutiqueStore, `/shop?category=${encodeURIComponent(cat.slug)}`)}
                  className="text-[11px] uppercase tracking-[0.14em] font-medium hover:opacity-70 transition whitespace-nowrap"
                >
                  {cat.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Brand Logo (Subh Lagan /logo.png on both desktop & mobile; store name for boutique tenants) */}
          <Link
            to={getT2Link(store, isBoutiqueStore, '/')}
            className="flex items-center lg:justify-center min-w-0 max-w-[68vw] lg:max-w-none shrink hover:opacity-85 transition py-1"
            title={brandName}
          >
            {!isBoutiqueStore ? (
              <img
                src="/logo.png"
                alt={brandName}
                className={`w-auto object-contain transition-all duration-200 ${
                  isScrolled ? 'h-9 sm:h-10' : 'h-11 sm:h-12 lg:h-[54px]'
                }`}
              />
            ) : isScrolled ? (
              <span className="t2-serif w-9 h-9 border border-current flex items-center justify-center text-[14px] sm:text-[15px] tracking-[0.06em] font-medium shrink-0">
                {monogram}
              </span>
            ) : (
              <span className="t2-serif text-[16px] sm:text-[22px] lg:text-[26px] font-medium tracking-[0.05em] sm:tracking-[0.08em] uppercase truncate block lg:text-center">
                {brandName}
              </span>
            )}
          </Link>

          {/* Right Cluster: Search + Wishlist (lg+) + Account Dropdown/Drawer + Cart (lg+) */}
          <div className="flex items-center justify-end gap-2 sm:gap-5 shrink-0 lg:flex-1 lg:min-w-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="inline-flex items-center gap-1.5 p-1.5 lg:p-0 text-[11px] uppercase tracking-[0.14em] font-medium hover:opacity-70 transition cursor-pointer"
            >
              <Search className="w-[18px] h-[18px] sm:w-[16px] sm:h-[16px] stroke-[1.4]" />
              <span className="hidden md:inline">Search</span>
            </button>

            {/* Wishlist & Bag hidden on mobile (< lg) because they already live in MobileBottomNav */}
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="hidden lg:inline-flex relative p-1 hover:opacity-70 transition"
            >
              <Heart className="w-[18px] h-[18px] stroke-[1.4]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#4E342E] text-white text-[9px] flex items-center justify-center font-semibold">
                  {wishlistCount > 9 ? '9+' : wishlistCount}
                </span>
              )}
            </Link>

            {/* Account Dropdown (sm+) & Portaled Slide-In Sheet (< sm) — 100% parity with Template 01 */}
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={handleToggleAccount}
                aria-label="User Account"
                aria-expanded={accountOpen}
                className="relative p-1.5 hover:opacity-70 transition cursor-pointer"
              >
                {accountOpen ? (
                  <X className="w-[18px] h-[18px] stroke-[1.5]" />
                ) : (
                  <User className="w-[18px] h-[18px] stroke-[1.4]" />
                )}
                {isAuthenticated && !accountOpen && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#9A7D43]" />
                )}
              </button>

              {/* Desktop Dropdown (sm+) */}
              {accountOpen && (
                <div className="hidden sm:block absolute right-0 top-full mt-2.5 w-72 bg-white border border-[#E5E1D8] shadow-[0_18px_45px_rgba(27,36,59,0.16)] text-[#1B243B] z-[120] p-3.5 select-none">
                  {!isAuthenticated ? (
                    <div className="pb-3 border-b border-[#E5E1D8] space-y-2.5">
                      <div className="text-center">
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold block">
                          {brandName}
                        </span>
                        <p className="text-[11.5px] text-[#5A5D66] mt-0.5">
                          Sign in to view orders, looks &amp; credits
                        </p>
                      </div>
                      <Link
                        to="/login"
                        onClick={() => setAccountOpen(false)}
                        className="w-full t2-btn-primary h-10 inline-flex items-center justify-center gap-2"
                      >
                        <User className="w-3.5 h-3.5 stroke-[1.6]" />
                        <span>Sign In</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="p-2.5 bg-[#FBF8EE] border border-[#E5E1D8] mb-2 flex items-center gap-2.5">
                      {user?.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt={user.name}
                          className="w-10 h-10 rounded-full object-cover border border-[#9A7D43]/50 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#4E342E] text-white t2-serif text-xs font-medium flex items-center justify-center shrink-0">
                          {getUserInitials(user?.name)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-[9px] uppercase tracking-[0.16em] text-[#6A6F3B] font-semibold block">
                          {user?.role === 'superadmin'
                            ? 'SuperAdmin'
                            : user?.role === 'admin'
                              ? 'Admin'
                              : user?.role === 'client'
                                ? 'Store Partner'
                                : 'Customer'}
                        </span>
                        <p className="text-[12.5px] font-semibold text-[#1B243B] truncate capitalize">
                          {user?.name || 'Customer'}
                        </p>
                        <p className="text-[10.5px] text-[#5A5D66] truncate">
                          {user?.phone ? `+91 ${user.phone}` : user?.email}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 space-y-0.5 text-[12px]">
                    {user?.role === 'superadmin' && (
                      <Link
                        to="/superadmin"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center justify-between px-2.5 py-2 text-[#1B243B] bg-[#FBF8EE] hover:bg-[#F3EFE8] border border-[#E5E1D8] mb-1 transition"
                      >
                        <span className="flex items-center gap-2.5 font-medium">
                          <ShieldCheck className="w-4 h-4 text-[#9A7D43]" />
                          <span>SuperAdmin Portal</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                      </Link>
                    )}
                    {['admin', 'superadmin'].includes(user?.role) && (
                      <Link
                        to="/admin-portal"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center justify-between px-2.5 py-2 text-[#1B243B] bg-[#FBF8EE] hover:bg-[#F3EFE8] border border-[#E5E1D8] mb-1 transition"
                      >
                        <span className="flex items-center gap-2.5 font-medium">
                          <Store className="w-4 h-4 text-[#9A7D43]" />
                          <span>Admin Portal</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                      </Link>
                    )}
                    {user?.role === 'client' && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center justify-between px-2.5 py-2 text-[#1B243B] bg-[#FBF8EE] hover:bg-[#F3EFE8] border border-[#E5E1D8] mb-1 transition"
                      >
                        <span className="flex items-center gap-2.5 font-medium">
                          <Store className="w-4 h-4 text-[#9A7D43]" />
                          <span>Store Dashboard</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                      </Link>
                    )}

                    {[
                      { label: 'My Account', to: '/profile', Icon: User },
                      { label: 'My Orders', to: '/profile?tab=orders', Icon: Package },
                      { label: 'My Looks', to: '/profile?tab=looks', Icon: Shirt },
                      { label: 'Credits', to: '/profile?tab=credits', Icon: Coins },
                      { label: 'Addresses', to: '/profile?tab=addresses', Icon: MapPin },
                    ].map(({ label, to, Icon }) => (
                      <Link
                        key={label}
                        to={isAuthenticated ? to : '/login'}
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center justify-between px-2.5 py-2 text-[#1B243B] hover:bg-[#FBF8EE] transition"
                      >
                        <span className="flex items-center gap-2.5 font-medium">
                          <Icon className="w-4 h-4 stroke-[1.5] text-[#9A7D43]" />
                          <span>{label}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-35" />
                      </Link>
                    ))}
                  </div>

                  {isAuthenticated && (
                    <div className="pt-2 mt-2 border-t border-[#E5E1D8]">
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setAccountOpen(false);
                          navigate('/');
                        }}
                        className="w-full py-2 px-3 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] uppercase tracking-[0.12em] font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
                      >
                        <LogOut className="w-3.5 h-3.5 stroke-[1.6]" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Mobile Compact Right-Side Animated Drawer (Strictly below header, 100% parity with Template 01) */}
              {typeof document !== 'undefined' &&
                createPortal(
                  <AnimatePresence>
                    {accountOpen && (
                      <div
                        className="sm:hidden fixed inset-x-0 bottom-0 z-[9990] flex justify-end items-start select-none"
                        style={{ top: `${headerBottom}px` }}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Account Menu"
                      >
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="absolute inset-0 bg-black/35 touch-none"
                          onTouchMove={(e) => e.preventDefault()}
                          onClick={() => setAccountOpen(false)}
                        />

                        <motion.div
                          ref={mobileSheetRef}
                          data-template="saree-t2"
                          initial={{ x: '100%' }}
                          animate={{ x: 0 }}
                          exit={{ x: '100%' }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="relative w-[240px] max-w-[78vw] max-h-[calc(100%-16px)] overflow-y-auto bg-white border-l border-b border-[#E5E1D8] shadow-[-10px_14px_35px_rgba(27,36,59,0.18)] text-[#1B243B] p-3 space-y-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isAuthenticated ? (
                            <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#E5E1D8]">
                              {user?.profileImage ? (
                                <img
                                  src={user.profileImage}
                                  alt={user.name}
                                  className="w-9 h-9 rounded-full object-cover border border-[#9A7D43]/50 shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-[#4E342E] text-white t2-serif text-xs font-medium flex items-center justify-center shrink-0">
                                  {getUserInitials(user?.name)}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-[12px] font-semibold text-[#1B243B] truncate capitalize">
                                  {user?.name || 'Customer'}
                                </p>
                                <p className="text-[10px] text-[#5A5D66] truncate">
                                  {user?.phone ? `+91 ${user.phone}` : user?.email}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="pb-2.5 border-b border-[#E5E1D8]">
                              <Link
                                to="/login"
                                onClick={() => setAccountOpen(false)}
                                className="w-full t2-btn-primary h-10 inline-flex items-center justify-center gap-1.5"
                              >
                                <User className="w-3.5 h-3.5 stroke-[1.6]" />
                                <span>Sign In</span>
                              </Link>
                            </div>
                          )}

                          <div className="space-y-0.5">
                            {user?.role === 'superadmin' && (
                              <Link
                                to="/superadmin"
                                onClick={() => setAccountOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-2 text-[12px] font-medium text-[#1B243B] hover:bg-[#FBF8EE]"
                              >
                                <ShieldCheck className="w-4 h-4 stroke-[1.5] text-[#9A7D43] shrink-0" />
                                <span>SuperAdmin Portal</span>
                              </Link>
                            )}
                            {['admin', 'superadmin'].includes(user?.role) && (
                              <Link
                                to="/admin-portal"
                                onClick={() => setAccountOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-2 text-[12px] font-medium text-[#1B243B] hover:bg-[#FBF8EE]"
                              >
                                <Store className="w-4 h-4 stroke-[1.5] text-[#9A7D43] shrink-0" />
                                <span>Admin Portal</span>
                              </Link>
                            )}
                            {user?.role === 'client' && (
                              <Link
                                to="/admin"
                                onClick={() => setAccountOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-2 text-[12px] font-medium text-[#1B243B] hover:bg-[#FBF8EE]"
                              >
                                <Store className="w-4 h-4 stroke-[1.5] text-[#9A7D43] shrink-0" />
                                <span>Store Dashboard</span>
                              </Link>
                            )}

                            {[
                              { label: 'My Account', to: '/profile', Icon: User },
                              { label: 'My Orders', to: '/profile?tab=orders', Icon: Package },
                              { label: 'My Looks', to: '/profile?tab=looks', Icon: Shirt },
                              { label: 'Credits', to: '/profile?tab=credits', Icon: Coins },
                              { label: 'Addresses', to: '/profile?tab=addresses', Icon: MapPin },
                            ].map(({ label, to, Icon }) => (
                              <Link
                                key={label}
                                to={isAuthenticated ? to : '/login'}
                                onClick={() => setAccountOpen(false)}
                                className="flex items-center gap-2.5 px-2.5 py-2 text-[12px] font-medium text-[#1B243B] hover:bg-[#FBF8EE]"
                              >
                                <Icon className="w-4 h-4 stroke-[1.5] text-[#9A7D43] shrink-0" />
                                <span>{label}</span>
                              </Link>
                            ))}
                          </div>

                          {isAuthenticated && (
                            <div className="pt-2 border-t border-[#E5E1D8]">
                              <button
                                type="button"
                                onClick={() => {
                                  logout();
                                  setAccountOpen(false);
                                  navigate('/');
                                }}
                                className="w-full py-2 px-3 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] uppercase tracking-[0.12em] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <LogOut className="w-3.5 h-3.5 stroke-[1.6]" />
                                <span>Logout</span>
                              </button>
                            </div>
                          )}
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>,
                  document.body
                )}
            </div>

            <Link
              to="/cart"
              aria-label="Cart"
              className="hidden lg:inline-flex relative p-1 hover:opacity-70 transition"
            >
              <ShoppingBag className="w-[18px] h-[18px] stroke-[1.4]" />
              {totalQuantity > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#1B243B] text-white text-[9px] flex items-center justify-center font-semibold">
                  {totalQuantity > 9 ? '9+' : totalQuantity}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Header is sticky top-0 so it stays in document flow — no spacer needed */}

      {/* Slide-out Left Hamburger Drawer (100% Dynamic Categories) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[150] flex">
          <div
            className="fixed inset-0 bg-black/45 t2-animate-fade touch-none"
            onTouchMove={(e) => e.preventDefault()}
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-[86vw] max-w-[360px] h-full bg-white text-[#1B243B] flex flex-col overflow-hidden shadow-2xl t2-animate-left z-10">
            {/* Faint oversized monogram watermark */}
            <span
              aria-hidden="true"
              className="t2-serif pointer-events-none select-none absolute -bottom-8 -right-6 text-[180px] leading-none text-[#1B243B]/[0.035]"
            >
              {monogram}
            </span>

            <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5E1D8]">
              <span className="text-[10.5px] uppercase tracking-[0.16em] text-[#6A6F3B] font-semibold">
                India ₹
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="p-1 text-[#1B243B] hover:opacity-60 cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[1.4]" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7 relative z-10">
              {/* Primary Navigation */}
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold mb-3">
                  Collections
                </p>
                <ul className="space-y-3">
                  <li>
                    <Link
                      to={getT2Link(store, isBoutiqueStore, '/')}
                      className="text-[13px] uppercase tracking-[0.14em] hover:text-[#6A6F3B] transition block"
                    >
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={getT2Link(store, isBoutiqueStore, '/shop')}
                      className="text-[13px] uppercase tracking-[0.14em] hover:text-[#6A6F3B] transition block"
                    >
                      All Sarees
                    </Link>
                  </li>
                  {isSareeStore && (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          openTryOn();
                        }}
                        className="text-[13px] uppercase tracking-[0.14em] text-[#4E342E] font-semibold hover:opacity-75 transition flex items-center gap-2 cursor-pointer"
                      >
                        <Shirt className="w-4 h-4 stroke-[1.5]" />
                        <span>AI Virtual Fitting Room</span>
                      </button>
                    </li>
                  )}
                </ul>
              </div>

              {/* Dynamic Categories from DB */}
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold mb-3">
                  Categories ({categories.length})
                </p>
                <ul className="space-y-2.5">
                  {categories.map((cat) => {
                    const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
                    return (
                      <li key={cat._id || cat.slug}>
                        <Link
                          to={getT2Link(
                            store,
                            isBoutiqueStore,
                            `/shop?category=${encodeURIComponent(cat.slug)}`
                          )}
                          className="flex items-center justify-between py-0.5 text-[12.5px] uppercase tracking-[0.12em] text-[#1B243B] hover:text-[#6A6F3B] transition font-medium"
                        >
                          <span>{cat.name}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                        </Link>
                        {subs.length > 0 && (
                          <ul className="pl-3 mt-1.5 space-y-1.5 border-l border-[#E5E1D8]">
                            {subs.map((sub) => (
                              <li key={sub._id || sub.slug}>
                                <Link
                                  to={getT2Link(
                                    store,
                                    isBoutiqueStore,
                                    `/shop?category=${encodeURIComponent(cat.slug)}&subcategory=${encodeURIComponent(sub.slug)}`
                                  )}
                                  className="block py-0.5 text-[11px] uppercase tracking-[0.09em] text-[#5A5D66] hover:text-[#1B243B] transition"
                                >
                                  {sub.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                  {categories.length === 0 && (
                    <li className="text-[11px] text-[#5A5D66]">No categories loaded yet.</li>
                  )}
                </ul>
              </div>

              {/* Featured Edits */}
              <div className="pt-5 border-t border-[#E5E1D8]">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold mb-3">
                  Featured Edits
                </p>
                <ul className="space-y-2.5">
                  {[
                    { label: 'Bridal Couture', query: '/shop?isBridal=true' },
                    { label: 'Best Sellers', query: '/shop?isBestSeller=true' },
                    { label: 'New Arrivals', query: '/shop?isNewArrival=true' },
                  ].map((item) => (
                    <li key={item.label}>
                      <Link
                        to={getT2Link(store, isBoutiqueStore, item.query)}
                        className="flex items-center justify-between py-0.5 text-[12px] uppercase tracking-[0.12em] text-[#1B243B] hover:text-[#6A6F3B] transition"
                      >
                        <span>{item.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-40" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Dynamic Shop By Occasion */}
              {sidebarFilters.occasions.length > 0 && (
                <div className="pt-5 border-t border-[#E5E1D8]">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold mb-3">
                    Shop By Occasion
                  </p>
                  <ul className="space-y-2">
                    {sidebarFilters.occasions.map((occ) => (
                      <li key={occ}>
                        <Link
                          to={getT2Link(store, isBoutiqueStore, `/shop?occasion=${encodeURIComponent(occ)}`)}
                          className="flex items-center justify-between py-0.5 text-[12px] text-[#3C4355] hover:text-[#1B243B] transition"
                        >
                          <span>{occ}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-35" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Dynamic Shop By Fabric */}
              {sidebarFilters.fabrics.length > 0 && (
                <div className="pt-5 border-t border-[#E5E1D8]">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold mb-3">
                    Shop By Fabric
                  </p>
                  <ul className="space-y-2">
                    {sidebarFilters.fabrics.map((fab) => (
                      <li key={fab}>
                        <Link
                          to={getT2Link(store, isBoutiqueStore, `/shop?fabric=${encodeURIComponent(fab)}`)}
                          className="flex items-center justify-between py-0.5 text-[12px] text-[#3C4355] hover:text-[#1B243B] transition"
                        >
                          <span>{fab}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-35" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Secondary Links */}
              <div className="pt-5 border-t border-[#E5E1D8]">
                <ul className="space-y-2.5 text-[11.5px] uppercase tracking-[0.14em] text-[#3C4355]">
                  <li>
                    <Link to={getT2Link(store, isBoutiqueStore, '/about')} className="hover:text-[#1B243B]">
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link to={getT2Link(store, isBoutiqueStore, '/contact')} className="hover:text-[#1B243B]">
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link to="/faq" className="hover:text-[#1B243B]">
                      FAQ
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={isAuthenticated ? '/profile' : '/login'}
                      className="hover:text-[#1B243B]"
                    >
                      {isAuthenticated ? 'My Account & Orders' : 'Sign In / Register'}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Minimal Full-Width Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-[160] bg-black/45 flex flex-col t2-animate-fade">
          <div className="bg-white w-full px-3.5 sm:px-10 py-5 sm:py-6 border-b border-[#E5E1D8] shadow-lg">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto flex items-center gap-2 sm:gap-3 border-b border-[#1B243B] pb-2"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.4] text-[#1B243B] shrink-0" />
              <input
                ref={searchInputRef}
                id="t2-header-search"
                name="search"
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search sarees..."
                className="flex-1 min-w-0 text-[13px] tracking-[0.04em] bg-transparent focus:outline-none text-[#1B243B] placeholder:text-[#5A5D66]/70"
              />
              <button
                type="submit"
                aria-label="Search"
                className="t2-btn-primary px-3 sm:px-5 py-2 shrink-0 cursor-pointer inline-flex items-center justify-center"
              >
                <Search className="w-4 h-4 sm:hidden stroke-[1.8]" />
                <span className="hidden sm:inline">Search</span>
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-[#1B243B] hover:opacity-60 shrink-0 cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-5 h-5 stroke-[1.4]" />
              </button>
            </form>
          </div>
          <div className="flex-1" onClick={() => setSearchOpen(false)} />
        </div>
      )}
    </>
  );
};

export default T2Header;
