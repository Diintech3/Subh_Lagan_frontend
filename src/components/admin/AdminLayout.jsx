import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { storeApi } from '../../services/api.js';
import './adminTemplateThemes.css';
import {
  LayoutDashboard,
  PackagePlus,
  ShoppingBag,
  Shirt,
  Wand2,
  Coins,
  TrendingUp,
  HelpCircle,
  LifeBuoy,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  ArrowLeft,
  Store,
  Layers,
  Image as ImageIcon,
  MessageCircle,
  MessageSquare,
  Mail,
} from 'lucide-react';

const AdminLayout = ({ children, title = 'Store Admin Panel' }) => {
  const { user, logout, isImpersonating, stopImpersonation } = useAuth();
  const { activeTemplateKey, setStore } = useStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Sync active template from authenticated client's own store so theme matches even on direct /client reload
  useEffect(() => {
    let active = true;
    storeApi
      .getMyStore()
      .then((res) => {
        if (active && res?.success && res.store) {
          setStore(res.store);
          try {
            localStorage.setItem('active_store_data', JSON.stringify(res.store));
          } catch {
            // ignore storage errors
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isT2 = (activeTemplateKey || 'saree-t1').toLowerCase() === 'saree-t2';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleReturnToAdminPortal = async () => {
    const res = await stopImpersonation();
    if (res?.success) {
      navigate(res.returnPath || '/superadmin');
    }
  };

  const clientStoreSlug = user?.storeName
    ? user.storeName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')
    : '';
  const liveStoreUrl = clientStoreSlug && clientStoreSlug !== 'subh-lagan-boutique-store'
    ? `/store/${clientStoreSlug}`
    : '/';

  // Section 1: Main Tabs (clean & optimized)
  const mainNavItems = [
    {
      to: '/admin',
      end: true,
      label: 'Overview',
      icon: LayoutDashboard,
    },
    {
      to: '/admin/products',
      label: 'Products',
      icon: ShoppingBag,
    },
    {
      to: '/admin/categories',
      label: 'Categories',
      icon: Layers,
    },
    {
      to: '/admin/banners',
      label: 'Banners',
      icon: ImageIcon,
    },
    {
      to: '/admin/sales',
      label: 'Orders',
      icon: TrendingUp,
    },
    {
      to: '/admin/trials',
      label: 'Trials',
      icon: Shirt,
    },
    {
      to: '/admin/playground',
      label: 'Playground',
      icon: Wand2,
    },
    {
      to: '/admin/whatsapp',
      label: 'WhatsApp',
      icon: MessageCircle,
    },
    {
      to: '/admin/reviews',
      label: 'Reviews',
      icon: MessageSquare,
    },
    {
      to: '/admin/subscribers',
      label: 'Subscribers',
      icon: Mail,
    },
  ];

  // Section 2: Secondary Tabs (Credits kept only here)
  const secondaryNavItems = [
    {
      to: '/admin/help',
      label: 'Help',
      icon: HelpCircle,
    },
    {
      to: '/admin/support',
      label: 'Support',
      icon: LifeBuoy,
    },
    {
      to: '/admin/credits',
      label: 'Credits',
      icon: Coins,
    },
  ];

  return (
    <div
      data-client-template={isT2 ? 'saree-t2' : 'saree-t1'}
      className={`min-h-screen flex flex-col ${isT2 ? 'bg-white' : 'bg-[#FDFBF7]'}`}
    >
      {/* Impersonation Banner when logged in directly by SuperAdmin / Admin */}
      {isImpersonating && (
        <div
          className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg sticky top-0 z-[60] border-b ${
            isT2
              ? 'bg-[#1B243B] text-white border-[#9A7D43]/40'
              : 'bg-gradient-to-r from-[#2B0A13] via-[#4A1525] to-[#2B0A13] text-cream border-gold/40'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1 font-black px-2 py-0.5 text-[10px] uppercase tracking-wider shadow-sm ${
                isT2 ? 'bg-[#CBB59F] text-[#1B243B]' : 'bg-gold text-primary rounded'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Direct Login Mode
            </span>
            <span className={`text-xs sm:text-sm font-medium ${isT2 ? 'text-white/90' : 'text-cream'}`}>
              Logged in as client:{' '}
              <strong className={isT2 ? 'text-[#CBB59F] font-bold' : 'text-gold font-bold'}>
                {user?.storeName || user?.name}
              </strong>
              {user?.email && <span className="text-white/60 text-xs ml-1 font-mono">({user.email})</span>}
            </span>
          </div>

          <button
            onClick={handleReturnToAdminPortal}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-bold text-xs shadow transition active:scale-95 ml-auto ${
              isT2
                ? 'bg-[#CBB59F] hover:bg-[#d8c5b1] text-[#1B243B]'
                : 'rounded-lg bg-gold hover:bg-gold-light text-primary'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to SuperAdmin</span>
          </button>
        </div>
      )}

      <div className="flex-1 flex">
        {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Admin Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 h-screen w-72 z-50 flex flex-col justify-between transition-transform duration-300 shadow-2xl select-none ${
          isT2
            ? 'bg-[#1B243B] text-white border-r border-[#E5E1D8]/15'
            : 'bg-gradient-to-b from-[#2B0A13] via-[#3B0E1B] to-[#20060E] text-cream'
        } ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Brand Header */}
          <div className={`p-5 border-b flex items-center justify-between shrink-0 ${isT2 ? 'border-white/10' : 'border-gold/20'}`}>
            <Link to="/admin" className="flex items-center gap-3 group">
              <img
                src="/logo.png"
                alt="Subh Lagan Sarees"
                className="h-14 w-auto object-contain drop-shadow group-hover:scale-105 transition-transform"
              />
              <div>
                <p className={`text-[10px] tracking-widest uppercase font-bold ${isT2 ? 'text-[#CBB59F]' : 'text-gold'}`}>
                  Admin Panel
                </p>
              </div>
            </Link>

            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-white/70 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items (Scrollable if height is constrained) */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
            
            {/* Section 1: Main Management */}
            <div>
              <p className={`px-3 text-[10px] uppercase tracking-widest font-bold mb-1.5 ${isT2 ? 'text-[#CBB59F]' : 'text-gold'}`}>
                Menu
              </p>
              <nav className="space-y-1">
                {mainNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) => {
                        const active = isActive || (item.to === '/admin/products' && (window.location.pathname === '/admin/store' || window.location.pathname === '/admin/products'));
                        return `flex items-center gap-3 px-3 py-2 text-sm font-bold tracking-wide transition-all ${
                          isT2
                            ? active
                              ? 'bg-[#CBB59F] text-[#1B243B] font-extrabold'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                            : active
                              ? 'rounded-lg bg-gold text-primary font-extrabold shadow-md shadow-gold/20 translate-x-1'
                              : 'rounded-lg text-cream/90 hover:bg-white/10 hover:text-white'
                        }`;
                      }}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Section 2: Help, Support, Credits */}
            <div className={`pt-2 border-t ${isT2 ? 'border-white/10' : 'border-gold/15'}`}>
              <p className={`px-3 text-[10px] uppercase tracking-widest font-bold mb-1.5 ${isT2 ? 'text-[#CBB59F]/85' : 'text-gold/80'}`}>
                Support
              </p>
              <nav className="space-y-1">
                {secondaryNavItems.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={`${item.label}-${idx}`}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 text-xs font-bold tracking-wide transition-all ${
                          isT2
                            ? isActive
                              ? 'bg-[#CBB59F] text-[#1B243B] font-extrabold'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                            : isActive
                              ? 'rounded-lg bg-gold text-primary font-extrabold shadow-md shadow-gold/20 translate-x-1'
                              : 'rounded-lg text-cream/90 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

          </div>
        </div>

        {/* Sidebar Footer */}
        <div className={`p-3 border-t space-y-2 shrink-0 ${isT2 ? 'border-white/10' : 'border-gold/20'}`}>
          <Link
            to={liveStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center justify-between px-3 py-2 text-xs font-bold transition-all border ${
              isT2
                ? 'text-white hover:text-[#CBB59F] hover:bg-white/5 border-[#CBB59F]/35'
                : 'rounded-lg text-cream hover:text-gold hover:bg-white/5 border-gold/30'
            }`}
          >
            <span className="flex items-center gap-2">
              <Store className={`w-4 h-4 ${isT2 ? 'text-[#CBB59F]' : 'text-gold'}`} />
              Live Store
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </Link>

          {isImpersonating && (
            <button
              onClick={handleReturnToAdminPortal}
              className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-[11px] font-bold border transition ${
                isT2
                  ? 'bg-[#CBB59F]/15 hover:bg-[#CBB59F]/25 text-[#CBB59F] border-[#CBB59F]/35'
                  : 'rounded-lg bg-gold/15 hover:bg-gold/25 text-gold border-gold/30'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to SuperAdmin</span>
            </button>
          )}

          <div className="flex items-center justify-between px-2 pt-1 border-t border-white/5">
            <div className="flex items-center gap-2 overflow-hidden">
              <div
                className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${
                  isT2
                    ? 'bg-[#CBB59F]/20 border-[#CBB59F]/45 text-[#CBB59F]'
                    : 'bg-gold/20 border-gold/40 text-gold'
                }`}
              >
                {(() => {
                  const displayName = user?.storeName || user?.name || 'Client';
                  return displayName.charAt(0).toUpperCase();
                })()}
              </div>
              <div className="overflow-hidden">
                <p className={`text-xs font-bold truncate ${isT2 ? 'text-white' : 'text-cream'}`}>
                  {user?.storeName || (user?.name || 'Client')
                    .replace(/\(Admin\)/gi, '(Client)')
                    .replace(/\bAdmin\b/gi, 'Client')}
                </p>
                {user?.email && (
                  <p className={`text-[10px] truncate font-mono ${isT2 ? 'text-[#CBB59F]/75' : 'text-gold/70'}`}>
                    {user.email}
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 text-white/80 hover:text-red-400 hover:bg-white/5 transition"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Content View Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile Bar */}
        <header
          className={`lg:hidden text-white p-3 flex items-center justify-between border-b shadow-sm ${
            isT2 ? 'bg-[#1B243B] border-white/10' : 'bg-primary border-gold/20'
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 text-white hover:text-gold focus:outline-none"
            >
              <Menu className="w-6 h-6" />
            </button>
            <img
              src="/logo.png"
              alt="Subh Lagan Sarees"
              className="h-8 w-auto object-contain"
            />
          </div>

          <div className="flex items-center gap-2">
            {isImpersonating && (
              <button
                onClick={handleReturnToAdminPortal}
                className={`text-[10px] font-bold px-2 py-1 ${
                  isT2 ? 'bg-[#CBB59F] text-[#1B243B]' : 'bg-gold text-primary rounded'
                }`}
              >
                Exit
              </button>
            )}
            <Link
              to={liveStoreUrl}
              target="_blank"
              className={`text-xs font-bold flex items-center gap-1 ${
                isT2 ? 'text-[#CBB59F]' : 'text-gold'
              }`}
            >
              <span>Live Store</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </header>

        {/* Child Pages Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  </div>
  );
};

export default AdminLayout;
