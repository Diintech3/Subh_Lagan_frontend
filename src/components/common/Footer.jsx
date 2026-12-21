import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Store } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';

const Footer = () => {
  const { store, isBoutiqueStore } = useStore();

  const getLink = (path) => {
    if (!isBoutiqueStore) return path;
    if (path.startsWith('/shop')) {
      return path.includes('?')
        ? `/store/${store.slug}/shop${path.substring(5)}`
        : `/store/${store.slug}/shop`;
    }
    return path;
  };

  return (
    <footer className="bg-secondary-dark text-stone-200 border-t-2 border-gold/40">
      {/* Main Footer Row — Balanced Single Row on Desktop, Compact Grid on Mobile */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Brand & Contact Column */}
          <div className="lg:col-span-4 space-y-2.5">
            {isBoutiqueStore ? (
              <div className="space-y-2">
                <Link to={`/store/${store.slug}`} className="inline-flex items-center space-x-2.5 group">
                  <div className="w-9 h-9 rounded-xl bg-gold/20 border border-gold/50 flex items-center justify-center text-gold shadow-md">
                    <Store className="w-4 h-4 text-gold" />
                  </div>
                  <h2 className="font-serif text-lg sm:text-xl font-bold tracking-wide text-white uppercase group-hover:text-gold-light transition">
                    {store.name}
                  </h2>
                </Link>
                <p className="text-xs leading-relaxed text-stone-300 max-w-sm">
                  {store.tagline || 'Authentic Banarasi, Kanjivaram, and pure silk sarees.'}
                </p>
              </div>
            ) : (
              <>
                <Link to="/" className="inline-block group" title="Subh Lagan Sarees">
                  <img
                    src="/logo.png"
                    alt="Subh Lagan Sarees"
                    className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] group-hover:scale-105 transition-transform duration-300"
                  />
                </Link>
                <p className="text-xs leading-relaxed text-stone-300 max-w-sm">
                  Authentic Banarasi, Kanjivaram, and pure silk sarees.
                </p>
              </>
            )}

            <div className="pt-1 text-xs space-y-1.5 text-stone-300">
              <div className="flex items-start space-x-2">
                <MapPin className="w-3.5 h-3.5 text-gold flex-shrink-0 mt-0.5" />
                <span className="leading-snug">
                  {store.address || 'Near Maharaja Sweets, Sutapatti, Muzaffarpur, Bihar 842001'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <div className="flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-gold flex-shrink-0" />
                  <span>{store.phone || store.whatsapp || '+91 98765 43210'}</span>
                </div>
                <div className="flex items-center space-x-1.5 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-gold flex-shrink-0" />
                  <span className="truncate">{store.ownerEmail || 'care@subhlagansarees.com'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* All 3 Link Columns in One Clean Horizontal Row (Desktop & Mobile) */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8">
            {/* Saree Collections */}
            <div>
              <h3 className="font-serif text-[11px] sm:text-xs font-bold uppercase tracking-widest text-gold-light mb-2.5">
                Collections
              </h3>
              <ul className="space-y-1.5 text-xs text-stone-300">
                <li><Link to={getLink('/shop?category=banarasi')} className="hover:text-white transition">Banarasi</Link></li>
                <li><Link to={getLink('/shop?category=kanjivaram')} className="hover:text-white transition">Kanjivaram</Link></li>
                <li><Link to={getLink('/shop?category=pure-silk')} className="hover:text-white transition">Pure Silk</Link></li>
                <li><Link to={getLink('/shop?category=bridal-couture')} className="hover:text-white transition">Bridal Couture</Link></li>
                <li><Link to={getLink('/shop')} className="hover:text-white transition">All Sarees</Link></li>
              </ul>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="font-serif text-[11px] sm:text-xs font-bold uppercase tracking-widest text-gold-light mb-2.5">
                Explore
              </h3>
              <ul className="space-y-1.5 text-xs text-stone-300">
                <li><Link to={isBoutiqueStore ? `/store/${store.slug}/about` : '/about'} className="hover:text-white transition">About Us</Link></li>
                <li><Link to={getLink('/shop?isBestSeller=true')} className="hover:text-white transition">Best Sellers</Link></li>
                <li><Link to={getLink('/shop?isNewArrival=true')} className="hover:text-white transition">New Arrivals</Link></li>
                <li><Link to={isBoutiqueStore ? `/store/${store.slug}/contact` : '/contact'} className="hover:text-white transition">Contact Us</Link></li>
                <li><Link to="/faq" className="hover:text-white transition">FAQs</Link></li>
              </ul>
            </div>

            {/* Policies */}
            <div className="col-span-2 sm:col-span-1">
              <h3 className="font-serif text-[11px] sm:text-xs font-bold uppercase tracking-widest text-gold-light mb-2.5">
                Customer Care
              </h3>
              <ul className="grid grid-cols-2 sm:grid-cols-1 gap-1.5 text-xs text-stone-300">
                <li><Link to="/shipping-policy" className="hover:text-white transition">Shipping Policy</Link></li>
                <li><Link to="/return-policy" className="hover:text-white transition">Return & Exchange</Link></li>
                <li><Link to="/privacy-policy" className="hover:text-white transition">Privacy Policy</Link></li>
                <li><Link to="/terms-conditions" className="hover:text-white transition">Terms of Service</Link></li>
                <li><Link to="/profile?tab=orders" className="hover:text-white transition">Track Order</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Copyright Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-[11px] sm:text-xs text-stone-300">
          <p>&copy; {new Date().getFullYear()} {store.name}. All Rights Reserved.</p>
          <p>
            Payment Mode: <strong className="text-gold-light">Cash on Delivery (COD)</strong>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
