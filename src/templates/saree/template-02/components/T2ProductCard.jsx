import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Shirt } from 'lucide-react';
import { useWishlist } from '../../../../context/WishlistContext.jsx';
import { useTryOn } from '../../../../context/TryOnContext.jsx';
import { useStore } from '../../../../context/StoreContext.jsx';
import { formatPrice } from '../../../../utils/formatters.js';
import { getT2Link } from '../utils/t2Links.js';

/**
 * Twamev-inspired Zero-Gutter Editorial Product Card
 * - Tall portrait ratio (6:7)
 * - 0px border radius, no borders, no shadows
 * - Top-right outline wishlist heart
 * - Bottom-left inside-image uppercase title + price over dark gradient scrim
 * - Hover swaps to alternate product image (or subtle close-up zoom)
 * - Subtle TRY IT ON icon button preserves full AI Virtual Fitting Room feature
 */
const T2ProductCard = ({ product }) => {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { tryOnProduct, openProductPanel, panelMode } = useTryOn();
  const { store, isBoutiqueStore, isSareeStore } = useStore();
  const [hovered, setHovered] = useState(false);

  if (!product) return null;

  const images = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : ['https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'];
  const primaryImage = images[0];
  const secondaryImage = images.length > 1 ? images[1] : images[0];
  const hasAlternate = images.length > 1;

  const inWishlist = isInWishlist(product._id);
  const displayPrice = product.discountPrice || product.price || 0;
  const productUrl = getT2Link(store, isBoutiqueStore, `/product/${product.slug || product._id}`);

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const handleTryOn = (e) => {
    e.preventDefault();
    e.stopPropagation();
    tryOnProduct(product);
  };

  // Exact Template 01 parity: clicking any dress card while Fitting Room is open
  // loads that dress straight into the left Try-On panel!
  const handleCardClick = (e) => {
    if (panelMode === 'tryon') {
      e.preventDefault();
      openProductPanel(product);
    }
  };

  return (
    <Link
      to={productUrl}
      onClick={handleCardClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group flex flex-col w-full h-full bg-white"
    >
      {/* Tall Editorial Portrait Photo — 2:3 on mobile untouched; 4:5 on desktop so full photo + title + price fit in one frame */}
      <div className="relative aspect-[2/3] sm:aspect-[3/4] lg:aspect-[4/5] w-full overflow-hidden bg-[#ECE6DC]">
        <img
          src={hovered ? secondaryImage : primaryImage}
          alt={product.name}
          loading="lazy"
          className={`w-full h-full object-cover object-top mix-blend-multiply transition-transform duration-700 ease-out ${
            hovered && !hasAlternate ? 'scale-105' : 'scale-100'
          }`}
        />

        {/* Top-Right Outline Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-black/20 hover:bg-black/40 backdrop-blur-[2px] flex items-center justify-center text-white transition-all active:scale-90 cursor-pointer"
        >
          <Heart
            className={`w-[16px] h-[16px] stroke-[1.6] transition-colors ${
              inWishlist ? 'fill-white text-white' : 'text-white'
            }`}
          />
        </button>
      </div>

      {/* Clean White Metadata Row Below Image (zero scrim covering the dress) */}
      <div className="px-2.5 sm:px-3 pt-2 pb-2.5 flex flex-col gap-1 flex-1">
        <p className="text-[10.5px] sm:text-[11.5px] uppercase tracking-[0.06em] font-medium text-[#3C4355] leading-snug line-clamp-2 min-h-[2.6em]">
          {product.name}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2">
          <p className="text-[12px] sm:text-[13px] font-medium tracking-[0.03em] text-[#1B243B]">
            {formatPrice(displayPrice)}
          </p>

          {/* Exact Default Try It On Trigger Pill (Saree stores only) */}
          {isSareeStore && (
            <button
              type="button"
              onClick={handleTryOn}
              title="Try this saree virtually"
              className="inline-flex items-center gap-1 px-2 py-1 bg-[#18181b] hover:bg-[#2a2a2f] text-white border border-[#D97706] rounded-full text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider transition active:scale-95 cursor-pointer shrink-0"
            >
              <Shirt className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#D97706] stroke-[2]" />
              <span>Try On</span>
            </button>
          )}
        </div>
      </div>
    </Link>
  );
};

export default T2ProductCard;
