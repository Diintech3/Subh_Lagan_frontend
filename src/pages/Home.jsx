import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { productApi, categoryApi } from '../services/api.js';

import HeroBanner from '../components/home/HeroBanner.jsx';
import YourDressesSection from '../components/home/YourDressesSection.jsx';
import VirtualTryOn from '../components/home/VirtualTryOn.jsx';
import CategoryGrid from '../components/home/CategoryGrid.jsx';
import SpecialOfferBanner from '../components/home/SpecialOfferBanner.jsx';
import WhyChooseUs from '../components/home/WhyChooseUs.jsx';
import TestimonialSlider from '../components/home/TestimonialSlider.jsx';
import AboutBrandSection from '../components/home/AboutBrandSection.jsx';
import InstagramGallery from '../components/home/InstagramGallery.jsx';
import NewsletterSection from '../components/home/NewsletterSection.jsx';
import ProductCard from '../components/product/ProductCard.jsx';
import { ArrowRight, Sparkles, Award, ShieldCheck, Store } from 'lucide-react';
import { getFallbackSareesForStore } from '../data/fallbackProducts.js';
import { useStore } from '../context/StoreContext.jsx';
import { useTryOn } from '../context/TryOnContext.jsx';

// Reusable Luxury Section Header with Eyebrow & Gold Underline
const SectionHeader = ({ eyebrow, title, viewAllLink }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.3 }}
    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    className="flex items-end justify-between gap-3 mb-6 sm:mb-7"
  >
    <div className="min-w-0">
      {eyebrow && (
        <span className="text-gold-dark text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold block">
          {eyebrow}
        </span>
      )}
      <h2 className="font-serif text-xl sm:text-3xl font-bold text-primary mt-0.5 leading-tight">
        {title}
      </h2>
      <div className="w-12 h-0.5 bg-gold mt-1.5"></div>
    </div>
    {viewAllLink && (
      <Link
        to={viewAllLink}
        className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-primary hover:text-gold-dark transition shrink-0 pb-0.5"
      >
        <span>View All</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    )}
  </motion.div>
);

// Smooth Scroll-Reveal Card Wrapper
const RevealItem = ({ children, index = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.08, 0.28) }}
    className="min-w-0 flex flex-col"
  >
    {children}
  </motion.div>
);

// Product Card Loading Skeleton
const ProductSkeleton = () => (
  <div className="bg-white rounded-xl overflow-hidden border border-stone-200/70 p-2 sm:p-2.5 space-y-2 animate-pulse">
    <div className="aspect-[4/5] bg-stone-200/80 rounded-lg"></div>
    <div className="h-3 bg-stone-200/80 rounded w-1/3"></div>
    <div className="h-4 bg-stone-200/80 rounded w-4/5"></div>
    <div className="h-7 bg-stone-200/80 rounded w-full"></div>
  </div>
);

// Unified Luxury Editorial Showcase Card (For Occasions, Brands, Fabrics)
const ShowcaseCard = ({ link, image, title, subtitle, exploreText = 'Explore' }) => (
  <Link
    to={link}
    className="group relative h-52 xs:h-56 sm:h-64 lg:h-72 rounded-2xl overflow-hidden shadow-sm border border-gold/30 hover:border-gold hover:shadow-luxury transition-all duration-500 flex items-end p-3.5 sm:p-4 bg-stone-900"
  >
    <img
      src={image}
      alt={title}
      className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
      loading="lazy"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-[#1A030A]/90 via-[#1A030A]/35 to-black/15"></div>

    <div className="relative z-10 text-white w-full">
      <h3 className="font-serif text-sm sm:text-lg lg:text-xl font-bold text-white drop-shadow-md group-hover:text-gold-light transition line-clamp-1">
        {title}
      </h3>
      {subtitle && (
        <p className="text-[11px] sm:text-xs text-white/85 font-medium mt-0.5 sm:mt-1 line-clamp-1">
          {subtitle}
        </p>
      )}
      <span className="inline-flex items-center text-[11px] sm:text-xs text-gold-light font-bold mt-1.5 sm:mt-2.5 group-hover:translate-x-1 transition-transform">
        {exploreText} <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 ml-1" />
      </span>
    </div>
  </Link>
);

const Home = () => {
  const { store, isBoutiqueStore } = useStore();
  const { isOpen: isSplitOpen } = useTryOn();
  const currentStoreSlug = store?.slug || 'subh-lagan';
  const initialFallback = getFallbackSareesForStore(currentStoreSlug);
  const productGridCols = isSplitOpen
    ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3'
    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4';

  const [categories, setCategories] = useState([]);
  const [bestSellers, setBestSellers] = useState(initialFallback.slice(0, 4));
  const [newArrivals, setNewArrivals] = useState(initialFallback.slice(4, 8).length ? initialFallback.slice(4, 8) : initialFallback.slice(0, 4));
  const [bridalCollection, setBridalCollection] = useState(initialFallback.filter(p => p.isBridal).slice(0, 4));
  const [silkCollection, setSilkCollection] = useState(initialFallback.slice(0, 4));
  const [trending, setTrending] = useState(initialFallback.slice(2, 6).length ? initialFallback.slice(2, 6) : initialFallback.slice(0, 4));
  const [loading, setLoading] = useState(false);

  // Dynamic Showcases configured from Client Dashboard / Products
  const defaultOccasions = [
    {
      title: 'Wedding & Bridal',
      subtitle: 'Bridal Heritage & Master Zari',
      occasionTag: 'Bridal',
      link: '/shop?occasion=Bridal',
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Festive Celebrations',
      subtitle: 'Rich Colors & Temple Motifs',
      occasionTag: 'Festive',
      link: '/shop?occasion=Festive',
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Party & Reception',
      subtitle: 'Contemporary Sheer & Shimmer',
      occasionTag: 'Party Wear',
      link: '/shop?occasion=Party%20Wear',
      image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Traditional & Puja',
      subtitle: 'Auspicious Weaves & Pure Silks',
      occasionTag: 'Traditional',
      link: '/shop?occasion=Traditional',
      image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const dynamicOccasions = defaultOccasions.map((def, idx) => {
    const custom = store?.homeBanners?.shopByOccasion?.[idx];
    return {
      ...def,
      title: custom?.title || custom?.name || def.title,
      subtitle: custom?.subtitle || def.subtitle,
      image: custom?.image || custom?.imageUrl || def.image,
      link: custom?.link || def.link,
    };
  });

  const defaultBrands = [
    {
      name: isBoutiqueStore ? `${store.name} Signature` : 'Subh Lagan Privé',
      subtitle: 'Couture Bridal & Master Zari',
      badge: 'Haute Couture',
      link: '/shop?isBridal=true',
      image: 'https://images.unsplash.com/photo-1610030469668-8e9f641aaf27?auto=format&fit=crop&w=600&q=80',
      icon: Sparkles,
    },
    {
      name: 'Varanasi Silk Guild',
      subtitle: 'Pure Katan Silk & Kadhwa',
      badge: 'Silk Mark',
      link: '/shop?category=banarasi',
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
      icon: Award,
    },
    {
      name: 'Kanchi Royal Weavers',
      subtitle: 'Gold Zari Korvai Handloom',
      badge: 'Heirloom',
      link: '/shop?category=kanjivaram',
      image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=600&q=80',
      icon: ShieldCheck,
    },
    {
      name: 'Avadh Brocades',
      subtitle: 'Royal Organza & Tissue Silks',
      badge: 'Artisan Collective',
      link: '/shop?category=pure-silk',
      image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=600&q=80',
      icon: Store,
    },
  ];

  const dynamicBrands = defaultBrands.map((def, idx) => {
    const custom = store?.homeBanners?.featuredBrands?.[idx];
    return {
      ...def,
      name: custom?.title || custom?.name || def.name,
      subtitle: custom?.subtitle || def.subtitle,
      badge: custom?.badge || def.badge,
      image: custom?.image || custom?.imageUrl || def.image,
      link: custom?.link || def.link,
    };
  });

  const defaultFabrics = [
    {
      name: 'Pure Katan Silk',
      desc: 'Traditional Banarasi Kadhwa & Brocade',
      badge: 'Hand-Spun',
      link: '/shop?fabric=Pure%20Katan%20Silk',
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Kanchipuram Silk',
      desc: 'Pure Temple Korvai & Gold Zari',
      badge: 'Mulberry Silk',
      link: '/shop?fabric=Pure%20Kanchipuram%20Silk',
      image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Pure Organza Silk',
      desc: 'Featherlight Drapes & Sheer Grace',
      badge: 'Featherlight',
      link: '/shop?fabric=Pure%20Organza%20Silk',
      image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Viscose Georgette',
      desc: 'Effortless Fall & Embellished Borders',
      badge: 'Flowing & Graceful',
      link: '/shop?fabric=Viscose%20Georgette',
      image: 'https://images.unsplash.com/photo-1618901185975-d59f7091bcfe?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const dynamicFabrics = defaultFabrics.map((def, idx) => {
    const custom = store?.homeBanners?.shopByFabric?.[idx];
    return {
      ...def,
      name: custom?.title || custom?.name || def.name,
      desc: custom?.subtitle || custom?.desc || def.desc,
      badge: custom?.badge || def.badge,
      image: custom?.image || custom?.imageUrl || def.image,
      link: custom?.link || def.link,
    };
  });

  // Helper to keep links within boutique store if active
  const getStoreLink = (path) => {
    if (!isBoutiqueStore) return path;
    if (path.startsWith('/shop')) {
      return path.includes('?')
        ? `/store/${store.slug}/shop${path.substring(5)}`
        : `/store/${store.slug}/shop`;
    }
    return path;
  };

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        setLoading(true);
        const activeSlug = store?.slug || 'subh-lagan';

        const [
          catRes,
          allRes,
          bestRes,
          newRes,
          bridalRes,
          bridalCatRes,
          silkRes,
          trendRes,
        ] = await Promise.all([
          categoryApi.getCategories().catch(() => ({ success: false })),
          productApi.getProducts({ store: activeSlug, limit: 12 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: activeSlug, isBestSeller: 'true', limit: 4 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: activeSlug, isNewArrival: 'true', limit: 4 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: activeSlug, isBridal: 'true', limit: 4 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: activeSlug, category: 'bridal-couture', limit: 4 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: activeSlug, category: 'pure-silk', limit: 4 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: activeSlug, sort: 'rating', limit: 4 }).catch(() => ({ success: false })),
        ]);

        const fallback = getFallbackSareesForStore(activeSlug);

        const allProds = (allRes.success && allRes.products && allRes.products.length > 0)
          ? allRes.products
          : fallback;

        // Keep each Category's uploaded cover image; fallback to matching product photo only if blank
        if (catRes.success && Array.isArray(catRes.categories)) {
          const enriched = catRes.categories.map((cat) => {
            const prodMatch = allProds.find((p) => {
              const pCatId = p.category?._id || p.category;
              return (pCatId && pCatId.toString() === cat._id?.toString()) || p.category?.slug === cat.slug;
            });
            return {
              ...cat,
              image: cat.image || prodMatch?.images?.[0],
            };
          });
          setCategories(enriched);
        }

        // Helper to combine products cleanly without duplicates
        const combine = (primaryList, secondaryList, fallbackSlice) => {
          const list = [];
          const seen = new Set();
          const add = (p) => {
            if (p && p._id && !seen.has(p._id.toString())) {
              seen.add(p._id.toString());
              list.push(p);
            }
          };
          (primaryList?.products || []).forEach(add);
          (secondaryList?.products || []).forEach(add);
          return list.length > 0 ? list.slice(0, 4) : fallbackSlice;
        };

        // Populate shelves strictly from real flags and active categories
        setBestSellers(combine(bestRes, null, allProds.slice(0, 4)));
        setNewArrivals(combine(newRes, null, allProds.slice(4, 8).length ? allProds.slice(4, 8) : allProds.slice(0, 4)));
        setBridalCollection(combine(bridalRes, bridalCatRes, allProds.filter(p => p.isBridal || p.price > 12000).slice(0, 4)));
        setSilkCollection(silkRes.success && silkRes.products?.length > 0 ? silkRes.products : (allProds.filter(p => p.fabric?.toLowerCase().includes('silk')).slice(0, 4)));
        setTrending(combine(trendRes, null, allProds.slice(2, 6).length ? allProds.slice(2, 6) : allProds.slice(0, 4)));
      } catch (error) {
        console.error('Error fetching home data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, [store?.slug]);

  return (
    <div className="space-y-0 bg-[#FAF7F2] min-h-screen">
      {/* 1. Hero Carousel */}
      <HeroBanner />

      {/* 1.5. Your Dresses (Auto-hidden if logged out or no saved try-on looks) */}
      <YourDressesSection />

      {/* 2. AI Virtual Saree Trial Room (Try-On Mirror) */}
      <VirtualTryOn />

      {/* 2. Shop By Saree Categories (Auto-Scrolling Right-to-Left Marquee) */}
      <CategoryGrid categories={categories} />

      {/* 3. New Arrivals (FIRST — Real E-Commerce Product Cards with Smooth Reveal) */}
      <section className="py-9 sm:py-12 bg-[#FAF7F2] border-t border-gold/20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Fresh From The Loom"
            title="New Arrivals"
            viewAllLink={getStoreLink('/shop?isNewArrival=true')}
          />

          <div className={`grid ${productGridCols}`}>
            {loading ? (
              [...Array(4)].map((_, i) => <ProductSkeleton key={i} />)
            ) : (
              newArrivals.slice(0, 4).map((p, idx) => (
                <RevealItem key={p._id || idx} index={idx}>
                  <ProductCard product={p} />
                </RevealItem>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 4. Shop By Occasion (Placed Right Below New Arrivals) */}
      <section className="py-9 sm:py-12 bg-[#FFFDF9] border-t border-gold/20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Curated For Every Moment"
            title="Shop By Occasion"
            viewAllLink={getStoreLink('/shop')}
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {dynamicOccasions.map((occ, idx) => (
              <RevealItem key={idx} index={idx}>
                <ShowcaseCard
                  link={getStoreLink(occ.link)}
                  image={occ.image}
                  title={occ.title}
                  subtitle={occ.subtitle}
                  exploreText="Explore Occasion"
                />
              </RevealItem>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Best Sellers (Real E-Commerce Product Cards with Smooth Reveal) */}
      <section className="py-9 sm:py-12 bg-[#FAF7F2] border-t border-gold/20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Most Loved Weaves"
            title="Best Sellers"
            viewAllLink={getStoreLink('/shop?isBestSeller=true')}
          />

          <div className={`grid ${productGridCols}`}>
            {loading ? (
              [...Array(4)].map((_, i) => <ProductSkeleton key={i} />)
            ) : (
              bestSellers.slice(0, 4).map((p, idx) => (
                <RevealItem key={p._id || idx} index={idx}>
                  <ProductCard product={p} />
                </RevealItem>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 6. Special Festive Offers Banner */}
      <SpecialOfferBanner />

      {/* 7. Featured Brands */}
      <section className="py-9 sm:py-12 bg-[#FFFDF9] border-t border-gold/20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Artisan Houses"
            title="Featured Brands"
            viewAllLink={getStoreLink('/shop')}
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {dynamicBrands.map((b, idx) => (
              <RevealItem key={idx} index={idx}>
                <ShowcaseCard
                  link={getStoreLink(b.link)}
                  image={b.image}
                  title={b.name}
                  subtitle={b.subtitle}
                  exploreText="Explore Brand"
                />
              </RevealItem>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Shop By Fabric */}
      <section className="py-9 sm:py-12 bg-[#FAF7F2] border-t border-gold/20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Signature Textures"
            title="Shop By Fabric"
            viewAllLink={getStoreLink('/shop')}
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {dynamicFabrics.map((f, idx) => (
              <RevealItem key={idx} index={idx}>
                <ShowcaseCard
                  link={getStoreLink(f.link)}
                  image={f.image}
                  title={f.name}
                  subtitle={f.desc}
                  exploreText="Explore Fabric"
                />
              </RevealItem>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Trending Masterpieces (Real E-Commerce Product Cards with Smooth Reveal) */}
      <section className="py-9 sm:py-12 bg-[#FFFDF9] border-t border-gold/20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Top Rated Picks"
            title="Trending"
            viewAllLink={getStoreLink('/shop?sort=rating')}
          />

          <div className={`grid ${productGridCols}`}>
            {loading ? (
              [...Array(4)].map((_, i) => <ProductSkeleton key={i} />)
            ) : (
              trending.slice(0, 4).map((p, idx) => (
                <RevealItem key={p._id || idx} index={idx}>
                  <ProductCard product={p} />
                </RevealItem>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 10. Why Choose Us (Icon Badges) */}
      <WhyChooseUs />

      {/* 11. Customer Testimonials (Bride Photos) */}
      <TestimonialSlider />

      {/* 12. About Brand Section (Visual Stats & Photo Collage) */}
      <AboutBrandSection />

      {/* 13. Instagram Gallery (Photo Grid) */}
      <InstagramGallery />

      {/* 14. Compact Newsletter */}
      <NewsletterSection />
    </div>
  );
};

export default Home;
