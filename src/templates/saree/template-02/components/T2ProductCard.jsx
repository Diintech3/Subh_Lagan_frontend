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
      className="group relative block aspect-[6/7] w-full overflow-hidden bg-[#ECE6DC]"
    >
      {/* Primary / Alternate Hover Image */}
      <img
        src={hovered ? secondaryImage : primaryImage}
        alt={product.name}
        loading="lazy"
        className={`w-full h-full object-cover object-[50%_10%] mix-blend-multiply transition-transform duration-700 ease-out ${
          hovered && !hasAlternate ? 'scale-105' : 'scale-100'
        }`}
      />

      {/* Subtle Bottom Scrim for Legible White Metadata */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(15, 13, 12, 0.58) 0%, rgba(15, 13, 12, 0.12) 32%, rgba(15, 13, 12, 0) 55%)',
        }}
      />

      {/* Top-Right Outline Wishlist Heart (subtle backing stays visible on bright/white images) */}
      <button
        type="button"
        onClick={handleWishlist}
        aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/25 hover:bg-black/45 backdrop-blur-[2px] flex items-center justify-center text-white transition-all active:scale-90 cursor-pointer"
      >
        <Heart
          className={`w-[16px] h-[16px] stroke-[1.6] transition-colors ${
            inWishlist ? 'fill-white text-white' : 'text-white'
          }`}
        />
      </button>

      {/* Bottom-Left Inside-Image Uppercase Title + Price (reserved right gutter avoids Try It On overlap) */}
      <div className="absolute left-2.5 right-10 xs:right-[92px] sm:left-4 sm:right-[108px] bottom-3 sm:bottom-4 z-10 text-white">
        <p className="text-[10.5px] sm:text-[11.5px] uppercase tracking-[0.07em] font-medium leading-snug line-clamp-1 drop-shadow-sm">
          {product.name}
        </p>
        <p className="text-[11.5px] sm:text-[12.5px] font-medium tracking-[0.04em] mt-0.5 drop-shadow-sm">
          {formatPrice(displayPrice)}
        </p>
      </div>

      {/* Exact Default Try It On Trigger Pill (Saree stores only) */}
      {isSareeStore && (
        <button
          type="button"
          onClick={handleTryOn}
          title="Try this saree virtually"
          className="absolute right-2.5 bottom-3 sm:right-3.5 sm:bottom-3.5 z-10 inline-flex items-center gap-1 px-2.5 py-1 bg-[#18181b]/90 hover:bg-[#18181b] text-white border border-[#D97706] rounded-full text-[9px] font-bold uppercase tracking-wider shadow-md transition active:scale-95 cursor-pointer"
        >
          <Shirt className="w-3 h-3 text-[#D97706] stroke-[2]" />
          <span className="hidden xs:inline">Try It On</span>
        </button>
      )}
    </Link>
  );
};

export default T2ProductCard;
