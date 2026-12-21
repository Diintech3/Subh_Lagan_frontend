import React from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useTryOn } from '../context/TryOnContext.jsx';
import { formatPrice, calculateDiscount } from '../utils/formatters.js';

import Breadcrumb from '../components/common/Breadcrumb.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { Heart, ShoppingBag, Trash2, Shirt } from 'lucide-react';

const Wishlist = () => {
  const { wishlist, removeFromWishlist, moveToCart } = useWishlist();
  const { tryOnProduct } = useTryOn();

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="bg-cream/20 min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: 'My Wishlist' }]} />
          <EmptyState
            icon={Heart}
            title="Your Wishlist is Empty"
            description="You haven't saved any sarees yet. Save your favorite Banarasi, Kanjivaram, and designer drapes for later!"
            buttonText="Discover Sarees"
            buttonLink="/shop"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream/20 min-h-screen pb-20 lg:pb-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4">
        <div className="hidden sm:block">
          <Breadcrumb items={[{ label: 'My Wishlist' }]} />
        </div>

        <div className="pb-3 sm:pb-4 border-b border-stone-200 mt-1 sm:mt-2 flex items-baseline justify-between gap-2">
          <h1 className="font-serif text-xl sm:text-3xl font-bold text-primary">
            Saved Sarees <span className="text-sm sm:text-lg font-sans font-semibold text-stone-500">({wishlist.length})</span>
          </h1>
          <Link to="/shop" className="text-[11px] sm:text-xs font-bold text-primary hover:text-gold-dark uppercase tracking-wider whitespace-nowrap shrink-0">
            Explore More →
          </Link>
        </div>

        {/* Wishlist Grid — 2 Columns on Mobile, 3-4 on Desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 mt-4 sm:mt-7">
          {wishlist.map((item) => {
            const product = item;
            if (!product) return null;
            const price = product.discountPrice || product.price;
            const discountLabel = calculateDiscount(product.price, product.discountPrice);
            const image = (product.images && product.images[0]) || '';

            return (
              <div
                key={product._id}
                className="bg-white rounded-xl sm:rounded-2xl overflow-hidden border border-stone-200 hover:border-gold/60 shadow-sm hover:shadow-luxury-hover transition-all flex flex-col justify-between min-w-0"
              >
                <div className="relative aspect-[3/4] bg-cream overflow-hidden">
                  <Link to={`/product/${product.slug}`} className="block w-full h-full">
                    <img
                      src={image}
                      alt={product.name}
                      className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  </Link>

                  {discountLabel && (
                    <span className="absolute top-2 left-2 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-emerald-700 text-white rounded shadow-sm">
                      {discountLabel}
                    </span>
                  )}

                  <button
                    onClick={() => removeFromWishlist(product._id)}
                    className="absolute top-2 right-2 p-1.5 bg-white/95 hover:bg-white text-stone-500 hover:text-rose-600 rounded-full shadow-md transition cursor-pointer"
                    title="Remove from wishlist"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => tryOnProduct(product)}
                    className="absolute top-10 right-2 p-1.5 bg-[#D97706] hover:bg-[#b45309] text-white rounded-full shadow-md transition cursor-pointer"
                    title="Try on this saree"
                    aria-label="Try on saree"
                  >
                    <Shirt className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-gold-dark block truncate">
                      {product.fabric || 'Pure Silk'}
                    </span>
                    <Link
                      to={`/product/${product.slug}`}
                      className="block font-serif text-xs sm:text-sm font-bold text-brandText hover:text-primary transition line-clamp-2 leading-snug mt-0.5 min-h-[2.4em]"
                    >
                      {product.name}
                    </Link>
                    <div className="flex items-baseline gap-1.5 flex-wrap mt-1">
                      <span className="text-xs sm:text-sm font-black text-primary font-sans">{formatPrice(price)}</span>
                      {product.discountPrice && (
                        <span className="text-[10px] sm:text-xs text-stone-400 line-through">{formatPrice(product.price)}</span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => moveToCart(product)}
                    className="w-full py-2 px-2 sm:py-2.5 sm:px-3 bg-primary hover:bg-primary-light text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                    <span>Move to Bag</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Wishlist;

