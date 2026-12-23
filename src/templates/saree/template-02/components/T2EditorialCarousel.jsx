import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import T2ProductCard from './T2ProductCard.jsx';

/**
 * Twamev-inspired Edge-to-Edge Zero-Gap Editorial Carousel
 * - Zero horizontal gap between cards (seamless 2-col mobile, 3-col desktop)
 * - Product cards reuse exact T2ProductCard (2:3 portrait, wishlist heart, clean white metadata + price + TRY ON)
 * - Non-product cards (Categories, Brands, Occasion, Fabric) match exact same borderless 2:3 ratio & clean white label
 */
const T2EditorialCarousel = ({
  heading,
  subtitle,
  items = [],
  sectionClassName = '',
  id,
}) => {
  const trackRef = React.useRef(null);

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
      className={`w-full bg-white py-3 sm:py-7 lg:py-9 ${sectionClassName}`}
    >
      {/* Centered Editorial Heading & Optional Olive Subtitle */}
      <div className="max-w-2xl mx-auto px-4 text-center mb-3 sm:mb-6">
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

      {/* Edge-to-Edge Full-Width on Mobile, Centered with Outside Arrows on Desktop */}
      <div className="relative max-w-[1260px] mx-auto px-0 sm:px-10 lg:px-14">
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

        {/* Horizontal Scroll Track: ZERO gap — EXACTLY 2 full cards on mobile, 3 on desktop */}
        <div
          ref={trackRef}
          className="flex items-stretch gap-0 overflow-x-auto scroll-smooth snap-x snap-mandatory t2-no-scrollbar"
        >
          {items.map((item, idx) => (
            <div
              key={item.id || item.slug || idx}
              className="snap-start shrink-0 w-1/2 lg:w-1/3 flex"
            >
              {item.product ? (
                <T2ProductCard product={item.product} />
              ) : (
                <Link
                  to={item.link || '/shop'}
                  className="group flex flex-col w-full h-full bg-white"
                >
                  {/* Clean Unobstructed Portrait Photo — matches T2ProductCard exact ratio */}
                  <div className="relative aspect-[2/3] sm:aspect-[3/4] w-full overflow-hidden bg-[#ECE6DC] shrink-0">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                    />

                    {/* Optional subtle tag (saved looks only) */}
                    {item.topBadge && !item.priceLabel && (
                      <span className="absolute top-2 left-2 sm:top-3 sm:left-3 px-1.5 py-0.5 sm:px-2.5 sm:py-1 bg-white/90 text-[#1B243B] text-[8px] sm:text-[9.5px] uppercase tracking-[0.08em] font-semibold">
                        {item.topBadge}
                      </span>
                    )}
                  </div>

                  {/* Clean Borderless White Label Strip Below Image */}
                  {item.priceLabel ? (
                    <div className="px-2.5 sm:px-3.5 pt-2.5 pb-3 flex flex-col gap-1.5 flex-1 bg-white">
                      <p className="text-[10.5px] sm:text-[11.5px] uppercase tracking-[0.06em] font-medium text-[#3C4355] leading-snug line-clamp-2 min-h-[2.6em]">
                        {item.title}
                      </p>
                      <p className="mt-auto text-[12px] sm:text-[13px] font-medium tracking-[0.03em] text-[#1B243B]">
                        {item.priceLabel}
                      </p>
                    </div>
                  ) : (
                    <div className="px-2.5 sm:px-3.5 pt-2.5 pb-3 flex items-center justify-center text-center flex-1 bg-white">
                      <span className="text-[10.5px] sm:text-[11.5px] uppercase tracking-[0.08em] font-medium text-[#3C4355] leading-snug line-clamp-2">
                        {item.title}
                      </span>
                    </div>
                  )}
                </Link>
              )}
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
