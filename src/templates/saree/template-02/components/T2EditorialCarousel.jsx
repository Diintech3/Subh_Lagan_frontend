import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Shirt } from 'lucide-react';
import { useTryOn } from '../../../../context/TryOnContext.jsx';
import { useStore } from '../../../../context/StoreContext.jsx';

/**
 * Twamev-inspired 3-column editorial portrait carousel
 * - Sharp 0px corners, zero border, zero drop shadow
 * - Subtle dark bottom gradient vignette
 * - Centered italic Crimson Pro title above frosted translucent SHOP NOW box
 * - Outside circular arrow controls on desktop; swipeable peek carousel on mobile
 * - Preserves exact Template 01 Try-On behavior: clicking a product card while
 *   Fitting Room is open loads it directly in the left panel!
 */
const T2EditorialCarousel = ({
  heading,
  subtitle,
  items = [],
  ctaLabel = 'SHOP NOW',
  sectionClassName = '',
  id,
}) => {
  const trackRef = React.useRef(null);
  const { panelMode, openProductPanel, tryOnProduct } = useTryOn();
  const { isSareeStore } = useStore();

  if (!items || items.length === 0) return null;

  const scrollByCards = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction * distance,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id={id}
      className={`w-full bg-white py-7 sm:py-12 lg:py-14 ${sectionClassName}`}
    >
      {/* Centered Editorial Heading & Optional Olive Subtitle */}
      <div className="max-w-2xl mx-auto px-4 text-center mb-5 sm:mb-8">
        {heading && (
          <h2 className="t2-heading text-[19px] sm:text-[26px] lg:text-[30px] leading-tight">
            {heading}
          </h2>
        )}
        {subtitle && (
          <p className="t2-subtitle text-[12.5px] sm:text-[15px] mt-1.5 sm:mt-2 max-w-xl mx-auto">
            {subtitle}
          </p>
        )}
      </div>

      {/* Centered ~82% Container with Outside Arrows */}
      <div className="relative max-w-[1260px] mx-auto px-3 sm:px-10 lg:px-14">
        {/* Left Arrow (desktop) */}
        {items.length > 3 && (
          <button
            type="button"
            onClick={() => scrollByCards(-1)}
            aria-label="Previous"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white/90 hover:bg-white border border-[#E5E1D8] text-[#1B243B]/75 hover:text-[#1B243B] transition absolute left-1 lg:left-2 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 stroke-[1.5]" />
          </button>
        )}

        {/* Horizontal Scroll Track: EXACTLY 2 full cards on mobile, 3 full cards on desktop */}
        <div
          ref={trackRef}
          className="flex gap-2.5 sm:gap-4 lg:gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory t2-no-scrollbar"
        >
          {items.map((item, idx) => (
            <div
              key={item.id || item.slug || idx}
              className="snap-start shrink-0 w-[calc((100%-10px)/2)] sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-40px)/3)]"
            >
              <Link
                to={item.link || '/shop'}
                onClick={(e) => {
                  if (item.product && panelMode === 'tryon') {
                    e.preventDefault();
                    openProductPanel(item.product);
                  }
                }}
                className="group relative block aspect-[3/4] sm:aspect-[4/4.35] w-full overflow-hidden bg-[#F5F2EC]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                />
                {/* Bottom Gradient Vignette */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(15, 13, 12, 0.62) 0%, rgba(15, 13, 12, 0.16) 40%, rgba(15, 13, 12, 0) 68%)',
                  }}
                />

                {/* Optional subtle tag (saved looks only) */}
                {item.topBadge && !item.priceLabel && (
                  <span className="absolute top-2 left-2 sm:top-3 sm:left-3 px-1.5 py-0.5 sm:px-2.5 sm:py-1 bg-white/90 text-[#1B243B] text-[8px] sm:text-[9.5px] uppercase tracking-[0.08em] font-semibold">
                    {item.topBadge}
                  </span>
                )}

                {/* Quick Try It On button on product cards (exact default flow) */}
                {item.product && isSareeStore && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      tryOnProduct(item.product);
                    }}
                    title="Try this saree virtually"
                    className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10 inline-flex items-center gap-0.5 sm:gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-1 bg-[#18181b]/90 hover:bg-[#18181b] text-white border border-[#D97706] rounded-full text-[7.5px] sm:text-[9px] font-bold uppercase tracking-wide shadow cursor-pointer transition active:scale-95"
                  >
                    <Shirt className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#D97706]" />
                    <span className="hidden xs:inline">Try On</span>
                  </button>
                )}

                {/* Bottom Centered Italic Serif Title + Price (aligned with Shop cards) + Frosted CTA Box */}
                <div className="absolute inset-x-2 sm:inset-x-4 bottom-3 sm:bottom-6 flex flex-col items-center text-center gap-1 sm:gap-2">
                  <span className="t2-card-title italic text-white text-[13px] sm:text-[18px] lg:text-[21px] font-medium leading-tight drop-shadow-sm line-clamp-1">
                    {item.title}
                  </span>
                  {item.priceLabel && (
                    <span className="text-white/95 text-[10.5px] sm:text-[12.5px] font-medium tracking-[0.06em] drop-shadow-sm">
                      {item.priceLabel}
                    </span>
                  )}
                  <span className="t2-frosted-btn inline-flex items-center justify-center min-w-[82px] sm:min-w-[126px] h-[25px] sm:h-[32px] px-2.5 sm:px-4 text-[8.5px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] mt-0.5">
                    {item.ctaLabel || ctaLabel}
                  </span>
                </div>
              </Link>
            </div>
          ))}
        </div>

        {/* Right Arrow (desktop) */}
        {items.length > 3 && (
          <button
            type="button"
            onClick={() => scrollByCards(1)}
            aria-label="Next"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white/90 hover:bg-white border border-[#E5E1D8] text-[#1B243B]/75 hover:text-[#1B243B] transition absolute right-1 lg:right-2 top-1/2 -translate-y-1/2 z-10 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 stroke-[1.5]" />
          </button>
        )}
      </div>
    </section>
  );
};

export default T2EditorialCarousel;
