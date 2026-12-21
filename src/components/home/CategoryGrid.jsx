import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';

// Reliable fallback imagery for core saree categories
const categoryFallbacks = {
  'banarasi': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80',
  'kanjivaram': 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=400&q=80',
  'bridal-couture': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80',
  'pure-silk': 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=400&q=80',
};

const jewelleryFallbacks = [
  { slug: 'bridal-chokers', name: 'Bridal Chokers', image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80' },
  { slug: 'gold-bangles', name: 'Gold Bangles & Kadas', image: 'https://images.unsplash.com/photo-1611591475837-775677dffad3?auto=format&fit=crop&w=400&q=80' },
  { slug: 'temple-jewellery', name: 'Temple Jewellery', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=400&q=80' },
  { slug: 'diamond-solitaires', name: 'Diamond Rings', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=400&q=80' },
  { slug: 'polki-earrings', name: 'Polki & Jhumkas', image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80' },
  { slug: 'royal-haars', name: 'Royal Layered Haars', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=400&q=80' },
];

const hairFallbacks = [
  { slug: 'clip-in-extensions', name: 'Clip-In Extensions', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=400&q=80' },
  { slug: 'hd-lace-wigs', name: 'HD Lace Wigs', image: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=400&q=80' },
  { slug: 'hair-serums', name: 'Argan Hair Serums', image: 'https://images.unsplash.com/photo-1608248597359-0a60ff9e03d9?auto=format&fit=crop&w=400&q=80' },
  { slug: 'styling-tools', name: 'Salon Styling Tools', image: 'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?auto=format&fit=crop&w=400&q=80' },
  { slug: 'tape-ins', name: 'Seamless Tape-Ins', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=400&q=80' },
  { slug: 'virgin-ponytails', name: 'Remy Ponytails', image: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=400&q=80' },
];

const CategoryGrid = ({ categories = [] }) => {
  const { store, isBoutiqueStore, isJewelleryStore, isHairStore } = useStore();

  // If no categories from API, provide defaults based on storeType
  const defaultList = isJewelleryStore
    ? jewelleryFallbacks
    : isHairStore
    ? hairFallbacks
    : Object.keys(categoryFallbacks).map((slug) => ({
        slug,
        name: slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        image: categoryFallbacks[slug],
      }));

  const rawList = categories.length > 0 ? categories : defaultList;
  const displayList = rawList.map((cat) => {
    const customImage = store?.homeBanners?.[cat.slug]?.image || store?.homeBanners?.[cat.id]?.image;
    return customImage ? { ...cat, image: customImage } : cat;
  });

  // Build seamless half-track wide enough for desktop screens so marquee never shows gaps
  const repeatCount = displayList.length <= 4 ? 3 : displayList.length <= 6 ? 2 : 1;
  const halfTrack = Array.from({ length: repeatCount }).flatMap(() => displayList);
  const loopItems = [...halfTrack, ...halfTrack];

  const sectionSub = isJewelleryStore
    ? 'Royal Adornments'
    : isHairStore
    ? 'Salon Luxury'
    : 'Curated Weaves';

  const sectionTitle = isJewelleryStore
    ? 'Shop By Jewellery Categories'
    : isHairStore
    ? 'Shop By Hair & Beauty Categories'
    : 'Shop By Saree Categories';

  const getCategoryLink = (slug) => {
    return isBoutiqueStore ? `/store/${store.slug}/shop?category=${slug}` : `/shop?category=${slug}`;
  };

  return (
    <section className="py-8 sm:py-10 bg-[#FAF7F2] overflow-hidden select-none">
      <div className="max-w-[1550px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex items-end justify-between mb-5">
          <div>
            <span className="text-gold-dark text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-bold">
              {sectionSub}
            </span>
            <h2 className="font-serif text-xl sm:text-3xl font-bold text-primary mt-0.5">
              {sectionTitle}
            </h2>
            <div className="w-12 h-0.5 bg-gold mt-1.5"></div>
          </div>
          <Link
            to={isBoutiqueStore ? `/store/${store.slug}/shop` : '/shop'}
            className="inline-flex items-center text-[11px] sm:text-xs font-bold uppercase tracking-wider text-primary hover:text-gold-dark transition shrink-0"
          >
            <span>Explore</span>
            <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
          </Link>
        </div>

        {/* Smooth Auto-Scrolling Right-to-Left Marquee (No visible scrollbar, pauses on hover) */}
        <div className="relative overflow-hidden py-2">
          {/* Subtle Edge Fade Gradients matching background */}
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/70 to-transparent z-10"></div>
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-l from-[#FAF7F2] via-[#FAF7F2]/70 to-transparent z-10"></div>

          <div className="animate-marquee-left flex gap-3 sm:gap-4 pr-3 sm:pr-4">
            {loopItems.map((cat, index) => {
              const fallbackImg = categoryFallbacks[cat.slug] || '/models/model-1.png';
              const imgSrc = cat.image || fallbackImg;

              return (
                <Link
                  key={`${cat._id || cat.slug}-${index}`}
                  to={getCategoryLink(cat.slug)}
                  className="w-32 sm:w-40 lg:w-44 flex-shrink-0 group flex flex-col items-center p-2.5 sm:p-3.5 rounded-2xl bg-white border border-stone-200/80 hover:border-gold shadow-sm hover:shadow-luxury-hover transition-all duration-300 transform hover:-translate-y-1 text-center"
                >
                  {/* Category Circle Image with Gold Accent Border */}
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden mb-2 border-2 border-gold/30 group-hover:border-gold transition-colors p-0.5 shadow-sm bg-cream flex items-center justify-center">
                    <img
                      src={imgSrc}
                      alt={cat.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackImg;
                      }}
                      className="w-full h-full object-cover object-top rounded-full group-hover:scale-110 transition-transform duration-500"
                      loading="lazy"
                    />
                  </div>

                  {/* Category Title */}
                  <h3 className="font-serif text-xs sm:text-sm font-bold text-brandText group-hover:text-primary transition line-clamp-1 w-full">
                    {cat.name}
                  </h3>

                  {/* Small Visual Action Pill */}
                  <span className="inline-flex items-center text-[10px] font-semibold text-gold-dark mt-0.5 group-hover:text-primary transition">
                    <span>View</span>
                    <ChevronRight className="w-3 h-3 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CategoryGrid;
