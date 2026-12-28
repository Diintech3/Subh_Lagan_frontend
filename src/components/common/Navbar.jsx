import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  LogOut,
  Package,
  UserCheck,
  ShieldCheck,
  MapPin,
  Shirt,
  Coins,
  Store,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { categoryApi } from '../../services/api.js';
import { triggerGoogleAuth } from '../../utils/googleAuth.js';
import toast from 'react-hot-toast';
import LoginModal from './LoginModal.jsx';

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [headerBottom, setHeaderBottom] = useState(88);
  const [dynamicCategories, setDynamicCategories] = useState([]);

  useEffect(() => {
    let active = true;
    categoryApi
      .getCategories()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.categories)) {
          setDynamicCategories(res.categories.filter((c) => c.status !== 'inactive'));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const headerRef = useRef(null);
  const searchInputRef = useRef(null);
  const userMenuRef = useRef(null);
  const mobileSheetRef = useRef(null);

  const handleToggleUserMenu = () => {
    if (!userMenuOpen && headerRef.current) {
      setHeaderBottom(Math.round(headerRef.current.getBoundingClientRect().bottom));
    }
    setUserMenuOpen((prev) => !prev);
  };

  const { user, isAuthenticated, logout, loginWithGoogle } = useAuth();
  const { totalQuantity } = useCart();
  const { wishlist } = useWishlist();
  const { store, isBoutiqueStore, isJewelleryStore, isHairStore, isSareeStore } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleGoogleSignIn = async () => {
    try {
      setUserMenuOpen(false);
      toast.loading('Opening Google Sign-In...', { id: 'nav-google-login' });
      const authResult = await triggerGoogleAuth();
      toast.loading('Signing in...', { id: 'nav-google-login' });
      const res = await loginWithGoogle(authResult);
      if (res?.success) {
        toast.success(`Welcome, ${res.user?.name || 'Customer'}! ✨`, { id: 'nav-google-login' });
      } else {
        toast.error(res?.message || 'Google Sign-In failed', { id: 'nav-google-login' });
      }
    } catch (err) {
      if (err.message && (err.message.includes('closed') || err.message.includes('popup_closed'))) {
        toast.dismiss('nav-google-login');
      } else {
        toast.error(err.message || 'Could not complete Google Sign-In', { id: 'nav-google-login' });
      }
    }
  };

  const getUserInitials = (name) => {
    if (!name) return 'SL';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // Auto-close dropdowns and mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search]);

  // Click outside listener for user dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        (userMenuRef.current && userMenuRef.current.contains(e.target)) ||
        (mobileSheetRef.current && mobileSheetRef.current.contains(e.target))
      ) {
        return;
      }
      setUserMenuOpen(false);
    };
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const searchTarget = isBoutiqueStore
        ? `/store/${store.slug}/shop?search=${encodeURIComponent(searchQuery.trim())}`
        : `/shop?search=${encodeURIComponent(searchQuery.trim())}`;
      navigate(searchTarget);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const getNavLinks = () => {
    const basePrefix = isBoutiqueStore ? `/store/${store.slug}` : '';

    if (isJewelleryStore) {
      return [
        { name: 'Home', path: `/store/${store.slug}` },
        { name: 'All Jewellery', path: `/store/${store.slug}/shop` },
        { name: 'Necklaces', path: `/store/${store.slug}/shop?category=necklaces` },
        { name: 'Bangles & Kadas', path: `/store/${store.slug}/shop?category=bangles` },
        { name: 'Rings', path: `/store/${store.slug}/shop?category=rings` },
        { name: 'Earrings', path: `/store/${store.slug}/shop?category=earrings` },
        { name: 'Bridal Sets', path: `/store/${store.slug}/shop?isBridal=true` },
        { name: 'About Us', path: `/store/${store.slug}/about` },
        { name: 'Contact', path: `/store/${store.slug}/contact` },
      ];
    }

    if (isHairStore) {
      return [
        { name: 'Home', path: `/store/${store.slug}` },
        { name: 'All Hair Care', path: `/store/${store.slug}/shop` },
        { name: 'Extensions', path: `/store/${store.slug}/shop?category=extensions` },
        { name: 'Wigs & Toppers', path: `/store/${store.slug}/shop?category=wigs` },
        { name: 'Serums & Oils', path: `/store/${store.slug}/shop?category=serums` },
        { name: 'Styling Tools', path: `/store/${store.slug}/shop?category=tools` },
        { name: 'About Us', path: `/store/${store.slug}/about` },
        { name: 'Contact', path: `/store/${store.slug}/contact` },
      ];
    }

    const catLinks = dynamicCategories.slice(0, 4).map((cat) => ({
      name: cat.name,
      path: `${basePrefix}/shop?category=${encodeURIComponent(cat.slug)}`,
      subcategories: Array.isArray(cat.subcategories) ? cat.subcategories : [],
      slug: cat.slug,
    }));

    return [
      { name: 'Home', path: basePrefix || '/' },
      { name: 'All Products', path: `${basePrefix}/shop` },
      ...catLinks,
      { name: 'Bridal Couture', path: `${basePrefix}/shop?isBridal=true` },
      { name: 'About Us', path: `${basePrefix}/about` },
      { name: 'Contact', path: `${basePrefix}/contact` },
    ];
  };

  const navLinks = getNavLinks();

  const isLinkActive = (path) => {
    if (path === '/' || path === `/store/${store?.slug}`) {
      return location.pathname === path;
    }
    return location.pathname + location.search === path;
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-[100] bg-white/90 backdrop-blur-md border-b border-stone-200/70 shadow-sm transition-all duration-200">
      <div className="max-w-[1550px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Single Compact Top Row Header matching logo height */}
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20">
          
          {/* Left Side: Brand Logo (Clean app-like header — mobile nav lives in bottom bar & profile drawer) */}
          <div className="flex items-center h-full">

            {isBoutiqueStore ? (
              <Link
                to={`/store/${store.slug}`}
                className="inline-flex items-center space-x-2.5 h-full group py-1"
                title={store.name}
              >
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#681B2C] to-[#3a0a16] border border-gold/60 flex items-center justify-center text-gold shadow-md group-hover:scale-105 transition-transform flex-shrink-0">
                  <Store className="w-5 h-5 text-gold" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  {(() => {
                    const rawName = (store.name || '').trim();
                    const words = rawName.split(/\s+/);
                    if (words.length <= 1) {
                      return (
                        <span className="font-serif font-black text-sm sm:text-base lg:text-lg tracking-wider text-primary uppercase group-hover:text-primary-dark transition-colors leading-tight">
                          {rawName}
                        </span>
                      );
                    }
                    const line1 = words.length === 3 ? words[0] : words.slice(0, Math.ceil(words.length / 2)).join(' ');
                    const line2 = words.length === 3 ? `${words[1]} ${words[2]}` : words.slice(Math.ceil(words.length / 2)).join(' ');
                    return (
                      <>
                        <span className="font-serif font-black text-sm sm:text-base lg:text-lg tracking-wider text-primary uppercase group-hover:text-primary-dark transition-colors leading-tight">
                          {line1}
                        </span>
                        <span className="font-serif font-black text-xs sm:text-sm lg:text-base tracking-widest text-primary uppercase group-hover:text-primary-dark transition-colors leading-tight">
                          {line2}
                        </span>
                      </>
                    );
                  })()}
                </div>
              </Link>
            ) : (
              <Link to="/" className="inline-flex items-center h-full group py-0.5" title="Subh Lagan Sarees">
                <img
                  src="/logo.png"
                  alt="Subh Lagan Sarees"
                  className="h-full max-h-12 sm:max-h-16 lg:max-h-20 w-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
                />
              </Link>
            )}
          </div>

          {/* Desktop Navigation Links (Bold, readable, clean Roboto typography) */}
          <nav className="hidden lg:flex items-center space-x-2.5 xl:space-x-4 2xl:space-x-6 text-[11px] xl:text-xs 2xl:text-[13px] font-bold uppercase tracking-wider text-stone-800 whitespace-nowrap">
            {navLinks.map((link) => {
              const active = isLinkActive(link.path);
              const subs = Array.isArray(link.subcategories) ? link.subcategories : [];
              if (subs.length > 0) {
                const basePrefix = isBoutiqueStore ? `/store/${store.slug}` : '';
                return (
                  <div key={link.name} className="relative group">
                    <Link
                      to={link.path}
                      className={`py-1.5 inline-flex items-center gap-1 transition-colors duration-150 relative ${
                        active
                          ? 'text-primary font-black'
                          : 'hover:text-primary text-stone-700'
                      }`}
                    >
                      <span>{link.name}</span>
                      <ChevronDown className="w-3 h-3 opacity-70 transition-transform group-hover:rotate-180" />
                      {active && (
                        <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary rounded-full"></span>
                      )}
                    </Link>
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full pt-2 z-50 min-w-[180px]">
                      <div className="bg-white rounded-xl border border-gold/40 shadow-xl py-1.5 overflow-hidden">
                        {subs.map((sub) => (
                          <Link
                            key={sub._id || sub.slug}
                            to={`${basePrefix}/shop?category=${encodeURIComponent(link.slug)}&subcategory=${encodeURIComponent(sub.slug)}`}
                            className="block px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-stone-700 hover:bg-cream hover:text-primary transition"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`py-1.5 transition-colors duration-150 relative ${
                    active
                      ? 'text-primary font-black'
                      : 'hover:text-primary text-stone-700'
                  }`}
                >
                  {link.name}
                  {active && (
                    <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary rounded-full"></span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Icons: Search Icon, User Dropdown, Wishlist, Cart */}
          <div className="flex items-center space-x-1 sm:space-x-2">
            {/* Search Icon (All screens) */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className={`p-1.5 sm:p-2 rounded-full transition ${
                searchOpen
                  ? 'bg-primary text-white'
                  : 'text-stone-700 hover:text-primary hover:bg-cream'
              }`}
              title="Search Sarees"
              aria-label="Search"
            >
              {searchOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Search className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>

            {/* ========================================================= */}
            {/* USER / PROFILE ACCOUNT DROPDOWN (Luxury Dark Card)       */}
            {/* ========================================================= */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={handleToggleUserMenu}
                className={`p-1.5 sm:p-2 rounded-full transition cursor-pointer relative ${
                  userMenuOpen
                    ? 'bg-primary text-white'
                    : 'text-stone-700 hover:text-primary hover:bg-cream'
                }`}
                title={isAuthenticated ? `Account (${user?.name})` : "Account & Login"}
                aria-label="User Account"
                aria-expanded={userMenuOpen}
              >
                {userMenuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <User className="w-4 h-4 sm:w-5 sm:h-5" />}
                {isAuthenticated && !userMenuOpen && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 border border-white" />
                )}
              </button>

              {/* Desktop Dropdown (sm+) & Portaled Mobile Bottom Sheet (< sm) */}
              {userMenuOpen && (
                <>
                  {/* Desktop Dropdown anchored to User icon */}
                  <div className="hidden sm:block absolute right-0 top-full mt-2.5 w-80 rounded-2xl z-[120] bg-[#FFFDF9] border border-gold/45 shadow-[0_20px_50px_rgba(66,16,30,0.22)] p-4 text-brandText animate-in fade-in slide-in-from-top-2 duration-150 select-none overflow-hidden">
                    {/* Royal Maroon & Gold Top Accent Line (Desktop) */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-gold to-primary rounded-t-2xl" />

                  {/* ========================================= */}
                  {/* UNAUTHENTICATED STATE                     */}
                  {/* ========================================= */}
                  {!isAuthenticated ? (
                    <div className="pb-3 pt-1 border-b border-gold/25 space-y-2.5">
                      <div className="text-center pb-0.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary block">
                          Subh Lagan Sarees
                        </span>
                        <p className="text-xs text-brandText-light mt-0.5">
                          Sign in to view orders, wishlist & 5 free AI trials
                        </p>
                      </div>

                      <Link
                        to="/login"
                        onClick={() => setUserMenuOpen(false)}
                        className="w-full py-2.5 px-4 bg-primary hover:bg-primary-light text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                      >
                        <User className="w-4 h-4 text-gold-light" />
                        <span>Sign In</span>
                      </Link>
                    </div>
                  ) : (
                    /* ========================================= */
                    /* AUTHENTICATED STATE: BRAND USER HEADER    */
                    /* ========================================= */
                    <div className="p-3 bg-cream rounded-xl border border-gold/30 mb-2 mt-1 flex items-center gap-3">
                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        {user?.profileImage ? (
                          <img
                            src={user.profileImage}
                            alt={user.name}
                            className="w-11 h-11 rounded-full object-cover ring-2 ring-gold/60 shadow-sm"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary to-primary-dark text-gold-light font-bold font-serif text-sm flex items-center justify-center ring-2 ring-gold/50 shadow-sm">
                            {getUserInitials(user?.name)}
                          </div>
                        )}
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-cream" />
                      </div>

                      {/* User Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">
                            {user?.role === 'superadmin'
                              ? 'SuperAdmin'
                              : user?.role === 'admin'
                              ? 'Admin'
                              : user?.role === 'client'
                              ? 'Store Partner'
                              : 'Customer'}
                          </span>
                        </div>
                        <p className="font-serif text-sm font-bold text-brandText truncate mt-0.5 capitalize">
                          {user?.name || 'Customer'}
                        </p>
                        <p className="text-[11px] text-brandText-light font-mono truncate">
                          {user?.phone ? `+91 ${user.phone}` : user?.email}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* ========================================= */}
                  {/* MENU LINKS LIST                           */}
                  {/* ========================================= */}
                  <div className="space-y-1 pt-1.5 text-sm font-sans">
                    {/* Staff Portal Shortcuts */}
                    {user?.role === 'superadmin' && (
                      <Link
                        to="/superadmin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-primary bg-primary/5 hover:bg-primary/10 border border-primary/20 transition-all group"
                      >
                        <span className="flex items-center gap-2.5">
                          <ShieldCheck className="w-4 h-4 text-primary" />
                          <span>SuperAdmin Portal</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-primary/60 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    )}

                    {['admin', 'superadmin'].includes(user?.role) && (
                      <Link
                        to="/admin-portal"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-primary bg-gold/15 hover:bg-gold/25 border border-gold/40 transition-all group"
                      >
                        <span className="flex items-center gap-2.5">
                          <Store className="w-4 h-4 text-gold-dark" />
                          <span>Admin Portal</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-gold-dark/70 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    )}

                    {user?.role === 'client' && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-primary bg-gold/15 hover:bg-gold/25 border border-gold/40 transition-all group"
                      >
                        <span className="flex items-center gap-2.5">
                          <Store className="w-4 h-4 text-gold-dark" />
                          <span>Store Dashboard</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-gold-dark/70 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    )}

                    {/* Standard User Links */}
                    <Link
                      to={isAuthenticated ? "/profile" : "/login"}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] text-brandText hover:text-primary hover:bg-cream transition-all group"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <User className="w-4 h-4 text-gold-dark group-hover:text-primary transition-colors" />
                        <span>My Account</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </Link>

                    <Link
                      to={isAuthenticated ? "/profile?tab=orders" : "/login"}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] text-brandText hover:text-primary hover:bg-cream transition-all group"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <Package className="w-4 h-4 text-gold-dark group-hover:text-primary transition-colors" />
                        <span>Orders</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </Link>

                    <Link
                      to={isAuthenticated ? "/profile?tab=looks" : "/login"}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] text-brandText hover:text-primary hover:bg-cream transition-all group"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <Shirt className="w-4 h-4 text-gold-dark group-hover:text-primary transition-colors" />
                        <span>My Looks</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </Link>

                    <Link
                      to={isAuthenticated ? "/profile?tab=credits" : "/login"}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] text-brandText hover:text-primary hover:bg-cream transition-all group"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <Coins className="w-4 h-4 text-gold-dark group-hover:text-primary transition-colors" />
                        <span>Try-On Credits</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </Link>

                    <Link
                      to={isAuthenticated ? "/profile?tab=addresses" : "/login"}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] text-brandText hover:text-primary hover:bg-cream transition-all group"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <MapPin className="w-4 h-4 text-gold-dark group-hover:text-primary transition-colors" />
                        <span>Addresses</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                    </Link>
                  </div>

                  {/* ========================================= */}
                  {/* LOGOUT BUTTON                             */}
                  {/* ========================================= */}
                  {isAuthenticated && (
                    <div className="pt-2.5 mt-2 border-t border-gold/25">
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setUserMenuOpen(false);
                        }}
                        className="w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-98"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                  </div>
                </>
              )}

              {/* Mobile Compact Right-Side Animated Drawer (Outside condition so exit animation plays smoothly!) */}
              {createPortal(
                    <AnimatePresence>
                      {userMenuOpen && (
                        <div
                          className="sm:hidden fixed inset-x-0 bottom-0 z-[9990] flex justify-end items-start select-none"
                          style={{ top: `${headerBottom}px` }}
                          role="dialog"
                          aria-modal="true"
                          aria-label="Account Menu"
                        >
                          {/* Subtle fading backdrop strictly below header */}
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="absolute inset-0 bg-black/35"
                            onClick={() => setUserMenuOpen(false)}
                          />

                          {/* Compact Auto-Height Panel Sliding Smoothly Right → Left */}
                          <motion.div
                            ref={mobileSheetRef}
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                            className="relative w-[240px] max-w-[78vw] max-h-[calc(100%-16px)] overflow-y-auto bg-[#FFFDF9] border-l border-b border-gold/45 rounded-bl-2xl shadow-[-10px_14px_35px_rgba(66,16,30,0.2)] text-brandText p-3 space-y-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isAuthenticated ? (
                              <div className="flex items-center gap-2.5 pb-2.5 border-b border-gold/25">
                                {user?.profileImage ? (
                                  <img
                                    src={user.profileImage}
                                    alt={user.name}
                                    className="w-9 h-9 rounded-full object-cover ring-1 ring-gold/60 shrink-0"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-primary text-gold-light font-bold font-serif text-xs flex items-center justify-center shrink-0">
                                    {getUserInitials(user?.name)}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="font-serif text-xs font-bold text-brandText truncate capitalize">
                                    {user?.name || 'Customer'}
                                  </p>
                                  <p className="text-[10px] text-brandText-light truncate">
                                    {user?.phone ? `+91 ${user.phone}` : user?.email}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="pb-2.5 border-b border-stone-200">
                                <Link
                                  to="/login"
                                  onClick={() => setUserMenuOpen(false)}
                                  className="w-full py-2.5 px-3 bg-primary hover:bg-primary-light text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-xs flex items-center justify-center gap-1.5"
                                >
                                  <User className="w-3.5 h-3.5 text-gold-light" />
                                  <span>Sign In</span>
                                </Link>
                              </div>
                            )}

                            {/* Clean Classic List — Only essential account options (no duplicate Bag/Wishlist) */}
                            <div className="space-y-0.5">
                              {user?.role === 'superadmin' && (
                                <Link to="/superadmin" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-primary hover:bg-cream rounded-lg">
                                  <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                                  <span>SuperAdmin Portal</span>
                                </Link>
                              )}
                              {['admin', 'superadmin'].includes(user?.role) && (
                                <Link to="/admin-portal" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-primary hover:bg-cream rounded-lg">
                                  <Store className="w-4 h-4 text-gold-dark shrink-0" />
                                  <span>Admin Portal</span>
                                </Link>
                              )}
                              {user?.role === 'client' && (
                                <Link to="/admin" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-primary hover:bg-cream rounded-lg">
                                  <Store className="w-4 h-4 text-gold-dark shrink-0" />
                                  <span>Store Dashboard</span>
                                </Link>
                              )}
                              <Link to={isAuthenticated ? '/profile' : '/login'} onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-brandText hover:bg-cream rounded-lg">
                                <User className="w-4 h-4 text-gold-dark shrink-0" />
                                <span>My Account</span>
                              </Link>
                              <Link to={isAuthenticated ? '/profile?tab=orders' : '/login'} onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-brandText hover:bg-cream rounded-lg">
                                <Package className="w-4 h-4 text-gold-dark shrink-0" />
                                <span>My Orders</span>
                              </Link>
                              <Link to={isAuthenticated ? '/profile?tab=looks' : '/login'} onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-brandText hover:bg-cream rounded-lg">
                                <Shirt className="w-4 h-4 text-gold-dark shrink-0" />
                                <span>My Looks</span>
                              </Link>
                              <Link to={isAuthenticated ? '/profile?tab=credits' : '/login'} onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-brandText hover:bg-cream rounded-lg">
                                <Coins className="w-4 h-4 text-gold-dark shrink-0" />
                                <span>Credits</span>
                              </Link>
                              <Link to={isAuthenticated ? '/profile?tab=addresses' : '/login'} onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-brandText hover:bg-cream rounded-lg">
                                <MapPin className="w-4 h-4 text-gold-dark shrink-0" />
                                <span>Addresses</span>
                              </Link>
                            </div>

                            {isAuthenticated && (
                              <div className="pt-2 border-t border-stone-200">
                                <button
                                  type="button"
                                  onClick={() => {
                                    logout();
                                    setUserMenuOpen(false);
                                  }}
                                  className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center justify-center gap-1.5"
                                >
                                  <LogOut className="w-3.5 h-3.5 text-rose-600" />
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

            {/* Wishlist Link (Hidden on mobile/tablet because MobileBottomNav already has it) */}
            <Link
              to="/wishlist"
              className="hidden lg:flex relative p-2 rounded-full hover:bg-cream text-stone-700 hover:text-primary transition items-center justify-center"
              title="Saved Wishlist"
            >
              <Heart className="w-4 h-4" />
              {wishlist.length > 0 && (
                <span className="absolute top-0 right-0 bg-gold text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-sm">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Shopping Cart Link (Hidden on mobile/tablet because MobileBottomNav already has it) */}
            <Link
              to="/cart"
              className="hidden lg:flex relative p-2 rounded-full bg-primary/5 hover:bg-primary/10 text-primary transition items-center justify-center"
              title="Shopping Cart"
            >
              <ShoppingBag className="w-4 h-4 text-primary" />
              {totalQuantity > 0 && (
                <span className="absolute top-0 right-0 bg-primary text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-sm">
                  {totalQuantity}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Expandable Clean Search Bar (Appears when Search icon is clicked) */}
        {searchOpen && (
          <div className="py-3 border-t border-stone-100 animate-in fade-in slide-in-from-top-1 duration-150">
            <form onSubmit={handleSearchSubmit} className="relative max-w-xl mx-auto">
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search Banarasi, Kanjivaram, Silk Sarees, Colors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 text-xs bg-cream/70 border border-gold/40 rounded-full focus:outline-none focus:ring-1 focus:ring-gold focus:bg-white transition"
              />
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-3 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
        )}
      </div>

      {/* Mobile Drawer Menu with Backdrop Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-14 sm:top-16 z-50 lg:hidden">
          {/* Backdrop overlay (click outside to close) */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Menu Drawer */}
          <div className="relative bg-white border-b border-stone-200 px-5 pt-3 pb-6 space-y-4 shadow-2xl max-h-[calc(100vh-56px)] sm:max-h-[calc(100vh-64px)] overflow-y-auto">
            <div className="flex flex-col space-y-1">
              {navLinks.map((link) => {
                const active = isLinkActive(link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2.5 text-xs font-bold rounded-lg transition ${
                      active
                        ? 'bg-primary text-white font-extrabold shadow-sm'
                        : 'text-stone-700 hover:text-primary hover:bg-cream'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-stone-100 pt-3">
              {isAuthenticated ? (
                <div className="space-y-2">
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin-portal"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 text-xs font-bold text-white bg-primary rounded-md flex items-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4 text-white" />
                      Admin Control Panel
                    </Link>
                  )}
                  {user?.role === 'client' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 text-xs font-bold text-white bg-primary rounded-md flex items-center gap-2"
                    >
                      <Store className="w-4 h-4 text-white" />
                      Store Dashboard
                    </Link>
                  )}
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-xs font-semibold text-stone-700 hover:text-primary hover:bg-cream rounded-md"
                  >
                    My Profile ({user?.name})
                  </Link>
                  <Link
                    to="/profile?tab=orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-xs font-semibold text-stone-700 hover:text-primary hover:bg-cream rounded-md"
                  >
                    My Orders
                  </Link>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-md"
                  >
                    Log Out
                  </button>
                </div>
              ) : (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setLoginModalOpen(true);
                    }}
                    className="w-full text-center py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 rounded-lg shadow-sm hover:from-amber-700 hover:to-amber-600 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <User className="w-4 h-4" />
                    <span>Login with Mobile OTP</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile OTP Login Modal */}
      <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </header>
  );
};

export default Navbar;
