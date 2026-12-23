import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowUp,
  MessageCircle,
  ShieldCheck,
  Truck,
  RefreshCw,
  Scissors,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';
import { useStore } from '../../../../context/StoreContext.jsx';
import { getT2Link } from '../utils/t2Links.js';
import { getCachedT2Categories } from '../utils/t2CategoriesCache.js';

/**
 * Template 02 Footer — Warm Ivory Editorial Styling (#FBF8EE)
 * 100% EXACT link & content parity with default Template 01 Footer.jsx:
 * - Brand name, tagline, address, phone, email
 * - Collections (100% dynamic categories from DB + All Sarees)
 * - Explore (About Us, Best Sellers, New Arrivals, Contact Us, FAQs)
 * - Customer Care / Policies (Shipping, Return & Exchange, Privacy, Terms, Track Order /profile?tab=orders)
 * - Copyright + Payment Mode: Cash on Delivery (COD)
 */
const T2Footer = () => {
  const { store, isBoutiqueStore } = useStore();
  const location = useLocation();
  const isShopRoute = location.pathname.endsWith('/shop');
  const [categories, setCategories] = useState([]);
  const [showTopBtn, setShowTopBtn] = useState(false);

  useEffect(() => {
    let mounted = true;
    getCachedT2Categories().then((cats) => {
      if (mounted && Array.isArray(cats)) {
        setCategories(cats.slice(0, 8));
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const rawWa = (store?.whatsapp || store?.phone || '+91 81475 40362').replace(/\D/g, '');
  const waHref = `https://wa.me/${rawWa}?text=${encodeURIComponent(
    `Hello ${store?.name || 'Subh Lagan Sarees'}, I would like assistance with a saree.`
  )}`;

  const trustItems = [
    { icon: Truck, label: 'Free Express Shipping' },
    { icon: Scissors, label: 'Handloom Heritage' },
    { icon: ShieldCheck, label: 'Secure Checkout & COD' },
    { icon: RefreshCw, label: 'Easy Returns' },
  ];

  const brandName = store?.name || 'Subh Lagan Sarees';

  return (
    <>
      {/* 4-Column White Trust / Service Icon Strip */}
      <section className="w-full bg-white border-t border-[#E5E1D8] py-3.5 sm:py-6">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 text-center">
          {trustItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex flex-col items-center gap-2.5">
                <Icon className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.2] text-[#6A6F3B]" />
                <span className="text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.14em] text-[#3C4355] font-medium">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Warm Ivory Footer — exact parity with default Footer.jsx */}
      <footer
        className="w-full text-[#3C4355] border-t border-[#E5E1D8]"
        style={{ backgroundColor: '#FBF8EE' }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Brand & Contact Column (matches default Footer.jsx) */}
            <div className="lg:col-span-4 space-y-3">
              <Link
                to={getT2Link(store, isBoutiqueStore, '/')}
                className="inline-block"
                title={brandName}
              >
                {!isBoutiqueStore ? (
                  <img
                    src="/logo.png"
                    alt={brandName}
                    className="h-12 sm:h-14 w-auto object-contain"
                  />
                ) : (
                  <span className="t2-serif text-[20px] sm:text-[22px] tracking-[0.06em] uppercase text-[#1B243B] font-medium">
                    {brandName}
                  </span>
                )}
              </Link>
              <p className="text-[12px] leading-relaxed text-[#5A5D66] max-w-sm">
                {store?.tagline || 'Authentic Banarasi, Kanjivaram, and pure silk sarees.'}
              </p>

              <div className="pt-1 text-[12px] space-y-1.5 text-[#3C4355]">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#9A7D43] shrink-0 mt-0.5" />
                  <span className="leading-snug">
                    {store?.address || 'Near Maharaja Sweets, Sutapatti, Muzaffarpur, Bihar 842001'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#9A7D43] shrink-0" />
                    <span>{store?.phone || store?.whatsapp || '+91 98765 43210'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-[#9A7D43] shrink-0" />
                    <span className="truncate">{store?.ownerEmail || 'care@subhlagansarees.com'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Link Columns (exact parity with default Footer.jsx) */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-7 sm:gap-8">
              {/* 1. Collections (100% dynamic categories + All Sarees) */}
              <div>
                <h4 className="text-[11px] uppercase tracking-[0.16em] text-[#1B243B] font-semibold mb-3">
                  Collections
                </h4>
                <ul className="space-y-2 text-[12px]">
                  {categories.map((cat) => (
                    <li key={cat._id || cat.slug}>
                      <Link
                        to={getT2Link(
                          store,
                          isBoutiqueStore,
                          `/shop?category=${encodeURIComponent(cat.slug)}`
                        )}
                        className="hover:text-[#1B243B] transition"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      to={getT2Link(store, isBoutiqueStore, '/shop')}
                      className="hover:text-[#1B243B] transition underline underline-offset-4"
                    >
                      All Sarees
                    </Link>
                  </li>
                </ul>
              </div>

              {/* 2. Explore */}
              <div>
                <h4 className="text-[11px] uppercase tracking-[0.16em] text-[#1B243B] font-semibold mb-3">
                  Explore
                </h4>
                <ul className="space-y-2 text-[12px]">
                  <li>
                    <Link to={getT2Link(store, isBoutiqueStore, '/about')} className="hover:text-[#1B243B]">
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={getT2Link(store, isBoutiqueStore, '/shop?isBestSeller=true')}
                      className="hover:text-[#1B243B]"
                    >
                      Best Sellers
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={getT2Link(store, isBoutiqueStore, '/shop?isNewArrival=true')}
                      className="hover:text-[#1B243B]"
                    >
                      New Arrivals
                    </Link>
                  </li>
                  <li>
                    <Link to={getT2Link(store, isBoutiqueStore, '/contact')} className="hover:text-[#1B243B]">
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link to="/faq" className="hover:text-[#1B243B]">
                      FAQs
                    </Link>
                  </li>
                </ul>
              </div>

              {/* 3. Customer Care / Policies (exact parity with default Footer.jsx) */}
              <div className="col-span-2 sm:col-span-1">
                <h4 className="text-[11px] uppercase tracking-[0.16em] text-[#1B243B] font-semibold mb-3">
                  Customer Care
                </h4>
                <ul className="grid grid-cols-2 sm:grid-cols-1 gap-2 text-[12px]">
                  <li>
                    <Link to="/shipping-policy" className="hover:text-[#1B243B]">
                      Shipping Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/return-policy" className="hover:text-[#1B243B]">
                      Return &amp; Exchange
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy-policy" className="hover:text-[#1B243B]">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/terms-conditions" className="hover:text-[#1B243B]">
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile?tab=orders" className="hover:text-[#1B243B]">
                      Track Order
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Bar (exact parity with default Footer.jsx) */}
          <div className="mt-10 pt-5 border-t border-[#E5E1D8] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] sm:text-[12px] text-[#5A5D66]">
            <p>© {new Date().getFullYear()} {brandName}. All Rights Reserved.</p>
            <p>
              Payment Mode: <strong className="text-[#1B243B]">Cash on Delivery (COD)</strong>
            </p>
          </div>
        </div>
      </footer>

      {/* Floating Scroll-to-Top + WhatsApp FAB (lifted cleanly above MobileBottomNav on mobile) */}
      <div className="fixed bottom-20 lg:bottom-5 right-3.5 lg:right-5 z-40 flex flex-col items-center gap-2">
        {showTopBtn && !isShopRoute && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll to top"
            className="w-9 h-9 rounded-full bg-white border border-[#E5E1D8] text-[#1B243B] shadow-md hover:border-[#1B243B] flex items-center justify-center transition cursor-pointer"
          >
            <ArrowUp className="w-4 h-4 stroke-[1.6]" />
          </button>
        )}

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5c] text-white shadow-lg flex items-center justify-center transition hover:scale-105"
        >
          <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
        </a>
      </div>
    </>
  );
};

export default T2Footer;
