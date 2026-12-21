import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star, ShoppingBag, Sparkles, Shirt, Zap, Plus } from 'lucide-react';
import { formatPrice, calculateDiscount } from '../../utils/formatters.js';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useTryOn } from '../../context/TryOnContext.jsx';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { tryOnProduct, openProductPanel, panelMode } = useTryOn();

  if (!product) return null;

  const inWishlist = isInWishlist(product._id);
  const discountLabel = calculateDiscount(product.price, product.discountPrice);
  const primaryImage = (product.images && product.images[0]) || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80';

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleOrderNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    navigate('/checkout');
  };

  const handleTryOnClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    tryOnProduct(product);
  };

  const handleCardSelectInTryOn = (e) => {
    if (panelMode === 'tryon') {
      e.preventDefault();
      openProductPanel(product);
    }
  };

  return (
    <div className="group relative bg-white rounded-xl overflow-hidden border border-stone-200/80 hover:border-gold/60 shadow-sm hover:shadow-luxury-hover transition-all duration-300 flex flex-col min-w-0">
      {/* Saree Image */}
      <Link
        to={`/product/${product.slug}`}
        onClick={handleCardSelectInTryOn}
        className="relative block aspect-[4/5] sm:aspect-[3/4] overflow-hidden bg-cream"
      >
        <img
          src={primaryImage}
          alt={product.name}
          className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />

        {/* Visual Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start z-10">
          {product.isBridal && (
            <span className="px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase bg-primary text-white rounded shadow-sm">
              Bridal
            </span>
          )}
          {product.isBestSeller && !product.isBridal && (
            <span className="px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase bg-amber-600 text-white rounded shadow-sm">
              Best Seller
            </span>
          )}
          {discountLabel && (
            <span className="px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase bg-emerald-700 text-white rounded shadow-sm">
              {discountLabel}
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleWishlistClick}
          className={`absolute top-2 right-2 p-1.5 rounded-full transition-transform active:scale-90 shadow-md z-10 ${
            inWishlist
              ? 'bg-primary text-white'
              : 'bg-white/90 text-stone-600 hover:text-primary hover:bg-white'
          }`}
          title={inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-current text-white' : ''}`} />
        </button>

        {/* Try On Button (matching Image 2 amber shirt icon) */}
        <button
          onClick={handleTryOnClick}
          className="absolute top-10 right-2 p-1.5 rounded-full bg-[#D97706] hover:bg-[#b45309] text-white shadow-md transition-all active:scale-90 hover:scale-110 z-10 flex items-center justify-center group/try"
          title="Try on this saree in Fitting Room"
          aria-label="Try on saree"
        >
          <Shirt className="w-3.5 h-3.5 stroke-[2.2]" />
        </button>

      </Link>

      {/* Product Details (Mobile-First Compact Typography) */}
      <div className="p-2 sm:p-3 flex flex-col flex-1 justify-between min-w-0">
        <div className="min-w-0">
          {/* Fabric Pill & Rating */}
          <div className="flex items-center justify-between gap-1 mb-0.5 min-w-0">
            <span className="text-gold-dark font-bold truncate uppercase tracking-wide text-[9px] sm:text-[10px] min-w-0 flex-1">
              {product.fabric}
            </span>
            <div className="flex items-center text-amber-500 font-bold text-[10px] sm:text-[11px] shrink-0">
              <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current mr-0.5" />
              <span>{product.ratings || 4.8}</span>
            </div>
          </div>

          {/* Saree Title */}
          <Link
            to={`/product/${product.slug}`}
            onClick={handleCardSelectInTryOn}
            className="block font-serif text-[11px] sm:text-sm font-semibold sm:font-bold text-stone-900 group-hover:text-primary transition-colors line-clamp-2 mb-1.5 leading-snug min-h-[2.3em]"
            title={product.name}
          >
            {product.name}
          </Link>
        </div>

        {/* Price & Action Buttons (Stacked so text never overflows on any screen) */}
        <div className="pt-1.5 border-t border-stone-200/80 space-y-1.5 min-w-0">
          <div className="flex items-baseline gap-1 flex-wrap min-w-0">
            <span className="text-xs sm:text-[15px] font-extrabold text-primary font-sans tracking-tight leading-tight">
              {formatPrice(product.discountPrice || product.price)}
            </span>
            {product.discountPrice && (
              <span className="text-[9px] sm:text-[11px] font-medium text-stone-400 line-through leading-none">
                {formatPrice(product.price)}
              </span>
            )}
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-1 min-w-0">
            <button
              onClick={handleOrderNow}
              className="w-full min-w-0 text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-1.5 bg-primary hover:bg-primary-light text-white rounded-md sm:rounded-lg font-bold shadow-xs transition-all flex items-center justify-center gap-0.5 sm:gap-1 active:scale-95 whitespace-nowrap cursor-pointer"
              title="Order this saree now"
            >
              <Zap className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-gold-light fill-current shrink-0" />
              <span>Order</span>
            </button>
            <button
              onClick={handleAddToCart}
              className="text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-1.5 bg-cream hover:bg-primary/10 text-brandText hover:text-primary rounded-md sm:rounded-lg font-bold border border-gold/40 transition-all flex items-center justify-center gap-0.5 active:scale-95 whitespace-nowrap cursor-pointer"
              title="Add to Cart"
            >
              <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
