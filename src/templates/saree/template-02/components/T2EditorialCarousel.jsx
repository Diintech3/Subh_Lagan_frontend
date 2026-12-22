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
      className={`w-full bg-white py-4 sm:py-9 lg:py-11 ${sectionClassName}`}
    >
      {/* Centered Editorial Heading & Optional Olive Subtitle */}
      <div className="max-w-2xl mx-auto px-4 text-center mb-4 sm:mb-7">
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
          className="flex items-stretch gap-2.5 sm:gap-4 lg:gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory t2-no-scrollbar"
        >
          {items.map((item, idx) => {
            const hasPrice = Boolean(item.priceLabel);
            return (
              <div
                key={item.id || item.slug || idx}
                className="snap-start shrink-0 w-[calc((100%-10px)/2)] sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-40px)/3)] flex"
              >
                <Link
                  to={item.link || '/shop'}
                  onClick={(e) => {
                    if (item.product && panelMode === 'tryon') {
                      e.preventDefault();
                      openProductPanel(item.product);
                    }
                  }}
                  className="group flex flex-col w-full h-full bg-white border border-[#E5E1D8] hover:border-[#9A7D43]/70 transition-colors"
                >
                  {/* Clean Unobstructed Portrait Photo — ZERO text or dark scrim covering the image */}
                  <div className="relative aspect-[2/3] sm:aspect-[4/4.35] w-full overflow-hidden bg-[#F5F2EC] shrink-0">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                    />

                    {/* Optional subtle tag (saved looks only) */}
                    {item.topBadge && !hasPrice && (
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
                  </div>

                  {/* Clean Separate Info Box BELOW the Image */}
                  {hasPrice ? (
                    <div className="px-2.5 sm:px-3.5 py-2.5 sm:py-3 flex flex-col gap-2 flex-1 bg-white border-t border-[#E5E1D8]">
                      <p className="text-[11px] sm:text-[12.5px] uppercase tracking-[0.05em] font-medium text-[#1B243B] leading-snug line-clamp-2 min-h-[2.5em]">
                        {item.title}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-2">
                        <span className="text-[12px] sm:text-[13.5px] font-semibold tracking-[0.02em] text-[#1B243B] whitespace-nowrap">
                          {item.priceLabel}
                        </span>
                        <span className="t2-btn-primary inline-flex items-center justify-center px-3 sm:px-4 h-7 sm:h-8 text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-[0.12em] shrink-0">
                          Buy
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="px-2.5 sm:px-3.5 py-2.5 sm:py-3 flex items-center justify-center text-center flex-1 bg-white border-t border-[#E5E1D8]">
                      <span className="t2-card-title text-[#1B243B] text-[13.5px] sm:text-[16.5px] lg:text-[18px] font-medium leading-tight line-clamp-2">
                        {item.title}
                      </span>
                    </div>
                  )}
                </Link>
              </div>
            );
          })}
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
