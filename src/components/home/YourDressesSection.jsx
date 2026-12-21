import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { tryOnApi } from '../../services/api.js';
import { formatPrice } from '../../utils/formatters.js';
import toast from 'react-hot-toast';

const YourDressesSection = () => {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [looks, setLooks] = useState([]);

  const fetchLooks = useCallback(async () => {
    if (!isAuthenticated) {
      setLooks([]);
      return;
    }
    try {
      const res = await tryOnApi.getSavedLooks();
      if (res?.success && Array.isArray(res.looks)) {
        setLooks(res.looks);
      }
    } catch {
      // Keep hidden silently if endpoint unreachable
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchLooks();
  }, [fetchLooks]);

  useEffect(() => {
    const handleUpdate = () => fetchLooks();
    window.addEventListener('sls:looks-updated', handleUpdate);
    return () => window.removeEventListener('sls:looks-updated', handleUpdate);
  }, [fetchLooks]);

  // Strictly hidden when user is logged out OR has not tried any dress yet
  if (!isAuthenticated || looks.length === 0) {
    return null;
  }

  const handleOrder = (look) => {
    addToCart(
      {
        _id: look.productId || look._id,
        name: look.productName,
        price: look.originalPrice || look.price,
        discountPrice: look.price,
        images: [look.productImage || look.resultImageUrl],
        fabric: look.fabric || 'Pure Silk',
      },
      1
    );
    toast.success(`"${look.productName}" added to bag!`);
    navigate('/checkout');
  };

  return (
    <section className="py-7 sm:py-10 bg-[#FFFDF9] border-t border-gold/25 select-none">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.4 }}
          className="flex items-end justify-between gap-3 mb-5"
        >
          <div>
            <span className="inline-flex items-center gap-1 text-gold-dark text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold">
              <Sparkles className="w-3 h-3" />
              Tried By You
            </span>
            <h2 className="font-serif text-xl sm:text-3xl font-bold text-primary mt-0.5 leading-tight">
              Your Dresses
            </h2>
            <div className="w-12 h-0.5 bg-gold mt-1.5"></div>
          </div>

          <Link
            to="/profile?tab=looks"
            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-primary hover:text-gold-dark transition shrink-0 pb-0.5"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </motion.div>

        <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-1">
          {looks.slice(0, 8).map((look, idx) => (
            <motion.div
              key={look._id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: Math.min(idx * 0.06, 0.24) }}
              className="w-40 sm:w-48 lg:w-52 shrink-0 bg-white rounded-2xl overflow-hidden border border-gold/30 hover:border-gold shadow-sm hover:shadow-luxury transition-all flex flex-col justify-between"
            >
              <Link
                to={look.productSlug ? `/product/${look.productSlug}` : '/profile?tab=looks'}
                className="relative block aspect-[3/4] bg-cream overflow-hidden"
              >
                <img
                  src={look.resultImageUrl}
                  alt={look.productName}
                  className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-primary/90 text-gold-light text-[9px] font-bold uppercase tracking-wider shadow-xs">
                  Your Look
                </span>
              </Link>

              <div className="p-2.5 sm:p-3 flex flex-col justify-between gap-2 flex-1">
                <div>
                  <p className="font-serif text-xs sm:text-sm font-bold text-brandText line-clamp-1">
                    {look.productName}
                  </p>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xs sm:text-sm font-black text-primary">
                      {formatPrice(look.price)}
                    </span>
                    {look.originalPrice > look.price && (
                      <span className="text-[10px] text-stone-400 line-through">
                        {formatPrice(look.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOrder(look)}
                  className="w-full py-1.5 px-2.5 bg-primary hover:bg-primary-light text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-1 transition active:scale-95 cursor-pointer"
                >
                  <ShoppingBag className="w-3 h-3 text-gold-light" />
                  <span>Order Now</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default YourDressesSection;
