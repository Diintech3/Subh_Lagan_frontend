import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag, ArrowRight } from 'lucide-react';
import { productApi, tryOnApi, newsletterApi } from '../../../../services/api.js';
import { useStore } from '../../../../context/StoreContext.jsx';
import { useAuth } from '../../../../context/AuthContext.jsx';
import { getFallbackSareesForStore } from '../../../../data/fallbackProducts.js';
import { formatPrice } from '../../../../utils/formatters.js';
import T2MandalaDivider from '../components/T2MandalaDivider.jsx';
import T2EditorialCarousel from '../components/T2EditorialCarousel.jsx';
import { getT2Link } from '../utils/t2Links.js';
import { getCachedT2Categories } from '../utils/t2CategoriesCache.js';
import toast from 'react-hot-toast';

const DEFAULT_HERO_PANELS = [
  { src: '/hero/hero-1.jpg', alt: 'Royal Banarasi Silk Saree Boutique' },
  { src: '/hero/hero-2.jpg', alt: 'Heritage Kanjivaram Silk Saree Palace' },
  { src: '/hero/hero-3.jpg', alt: 'Magenta Gold Tissue Banarasi Saree' },
];

const T2Home = () => {
  const { store, isBoutiqueStore } = useStore();
  const { isAuthenticated } = useAuth();

  const currentStoreSlug = store?.slug || 'subh-lagan';
  const fallback = getFallbackSareesForStore(currentStoreSlug);

  const [categories, setCategories] = useState([]);
  const [availableFabrics, setAvailableFabrics] = useState([]);
  const [newArrivals, setNewArrivals] = useState(fallback.slice(0, 6));
  const [bestSellers, setBestSellers] = useState([]);
  const [trending, setTrending] = useState([]);
  const [savedLooks, setSavedLooks] = useState([]);
  const [email, setEmail] = useState('');
  const [submittingEmail, setSubmittingEmail] = useState(false);
  const [mobileHeroIdx, setMobileHeroIdx] = useState(0);

  const linkTo = (path) => getT2Link(store, isBoutiqueStore, path);

  useEffect(() => {
    let active = true;
    const loadHome = async () => {
      try {
        const [cats, allRes, newRes, bestRes, trendRes, filterRes] = await Promise.all([
          getCachedT2Categories(),
          productApi.getProducts({ store: currentStoreSlug, limit: 24 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: currentStoreSlug, isNewArrival: 'true', limit: 6 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: currentStoreSlug, isBestSeller: 'true', limit: 6 }).catch(() => ({ success: false })),
          productApi.getProducts({ store: currentStoreSlug, sort: 'rating', limit: 12 }).catch(() => ({ success: false })),
          productApi.getFilters({ store: currentStoreSlug }).catch(() => ({ success: false })),
        ]);

        if (!active) return;

        if (filterRes?.success && Array.isArray(filterRes.fabrics)) {
          setAvailableFabrics(filterRes.fabrics.filter((f) => f && f.trim()));
        }

        const allProds =
          allRes?.success && allRes.products?.length > 0 ? allRes.products : fallback;

        // 100% dynamic categories from DB with product photo fallback only if cover image missing
        if (Array.isArray(cats)) {
          const enriched = cats.map((cat) => {
            const prodMatch = allProds.find((p) => {
              const pCatId = p.category?._id || p.category;
              return (
                (pCatId && pCatId.toString() === cat._id?.toString()) ||
                p.category?.slug === cat.slug
              );
            });
            return {
              ...cat,
              image:
                cat.image ||
                prodMatch?.images?.[0] ||
                'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
            };
          });
          setCategories(enriched);
        }

        // Deduplicate shelves so the exact same 6 sarees don't repeat across New / Best Sellers / Trending
        const seen = new Set();
        const pickUnique = (primary = [], pool = [], max = 6, minFallback = 0) => {
          const out = [];
          const tryAdd = (p) => {
            const key = p?._id || p?.slug;
            if (!key || seen.has(String(key))) return;
            seen.add(String(key));
            out.push(p);
          };
          primary.forEach(tryAdd);
          if (out.length < minFallback) {
            pool.forEach((p) => {
              if (out.length < minFallback) tryAdd(p);
            });
          }
          return out.slice(0, max);
        };

        const pickedNew = pickUnique(
          newRes?.success ? newRes.products : [],
          allProds,
          6,
          Math.min(6, allProds.length)
        );
        const pickedBest = pickUnique(
          bestRes?.success ? bestRes.products : [],
          allProds,
          6,
          Math.min(4, allProds.length)
        );
        const pickedTrending = pickUnique(
          trendRes?.success ? trendRes.products : [],
          allProds,
          6,
          0
        );

        setNewArrivals(pickedNew);
        setBestSellers(pickedBest);
        // Only show Trending Edit if it adds fresh, non-duplicate pieces
        setTrending(pickedTrending.length >= 2 ? pickedTrending : []);
      } catch (err) {
        console.error('[T2Home] Error loading home data:', err);
      }
    };
    loadHome();
    return () => {
      active = false;
    };
  }, [currentStoreSlug]);

  // Saved AI Virtual Try-On looks (auto-hidden when logged out or empty)
  useEffect(() => {
    if (!isAuthenticated) {
      setSavedLooks([]);
      return;
    }
    const fetchLooks = () => {
      tryOnApi
        .getSavedLooks()
        .then((res) => {
          if (res?.success && Array.isArray(res.looks)) {
            setSavedLooks(res.looks);
          }
        })
        .catch(() => { });
    };
    fetchLooks();
    window.addEventListener('sls:looks-updated', fetchLooks);
    return () => window.removeEventListener('sls:looks-updated', fetchLooks);
  }, [isAuthenticated]);

  const toProductCarouselItems = (products = []) =>
    products.map((p) => ({
      id: p._id || p.slug,
      product: p,
      title: p.name,
      image: p.images?.[0] || DEFAULT_HERO_PANELS[0].src,
      priceLabel: p.discountPrice || p.price ? formatPrice(p.discountPrice || p.price) : '',
      link: linkTo(`/product/${p.slug || p._id}`),
      ctaLabel: 'VIEW PIECE',
    }));

  // 100% Dynamic Category Carousel Items
  const categoryItems = categories.map((cat) => ({
    id: cat._id || cat.slug,
    title: cat.name,
    image: cat.image,
    link: linkTo(`/shop?category=${encodeURIComponent(cat.slug)}`),
    ctaLabel: 'SHOP NOW',
  }));

  // Admin-editable Shop By Occasion (preserves Client Banners editor!)
  const defaultOccasions = [
    {
      title: 'Wedding & Bridal',
      link: '/shop?occasion=Bridal',
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Festive Celebrations',
      link: '/shop?occasion=Festive',
      image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Party & Reception',
      link: '/shop?occasion=Party%20Wear',
      image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Traditional & Puja',
      link: '/shop?occasion=Traditional',
      image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
    },
  ];
  const occasionItems = defaultOccasions.map((def, idx) => {
    const custom = store?.homeBanners?.shopByOccasion?.[idx];
    return {
      id: `occ-${idx}`,
      title: custom?.title || custom?.name || def.title,
      image: custom?.image || custom?.imageUrl || def.image,
      link: linkTo(custom?.link || def.link),
      ctaLabel: 'SHOP NOW',
    };
  });

  // Admin-editable Featured Brands
  const defaultBrands = [
    {
      title: isBoutiqueStore ? `${store.name} Signature` : 'Royal Bridal Privé',
      link: '/shop?isBridal=true',
      image: 'https://images.unsplash.com/photo-1610030469668-8e9f641aaf27?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Varanasi Silk Guild',
      link: '/shop?fabric=Pure%20Katan%20Silk',
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Kanchi Royal Weavers',
      link: '/shop?fabric=Pure%20Kanchipuram%20Silk',
      image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Avadh Brocades',
      link: '/shop?fabric=Pure%20Organza%20Silk',
      image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
    },
  ];
  const brandItems = defaultBrands.map((def, idx) => {
    const custom = store?.homeBanners?.featuredBrands?.[idx];
    return {
      id: `brand-${idx}`,
      title: custom?.title || custom?.name || def.title,
      image: custom?.image || custom?.imageUrl || def.image,
      link: linkTo(custom?.link || def.link),
      ctaLabel: 'EXPLORE',
    };
  });

  // Helper: map default fabric label to a real DB fabric filter (prevents 0-product dead links!)
  const resolveFabricLink = (preferred) => {
    const keyword = preferred.toLowerCase().replace(/^pure\s+/, '').split(' ')[0];
    const match = availableFabrics.find((f) => f.toLowerCase().includes(keyword));
    if (match) return `/shop?fabric=${encodeURIComponent(match)}`;
    if (availableFabrics.length > 0) return `/shop?search=${encodeURIComponent(keyword)}`;
    return `/shop?fabric=${encodeURIComponent(preferred)}`;
  };

  // Admin-editable Shop By Fabric
  const defaultFabrics = [
    {
      title: 'Pure Katan Silk',
      link: resolveFabricLink('Pure Katan Silk'),
      image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Kanchipuram Silk',
      link: resolveFabricLink('Kanchipuram Silk'),
      image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Pure Organza Silk',
      link: resolveFabricLink('Organza'),
      image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'Viscose Georgette',
      link: resolveFabricLink('Georgette'),
      image: 'https://images.unsplash.com/photo-1618901185975-d59f7091bcfe?auto=format&fit=crop&w=800&q=80',
    },
  ];
  const fabricItems = defaultFabrics.map((def, idx) => {
    const custom = store?.homeBanners?.shopByFabric?.[idx];
    return {
      id: `fabric-${idx}`,
      title: custom?.title || custom?.name || def.title,
      image: custom?.image || custom?.imageUrl || def.image,
      link: linkTo(custom?.link || def.link),
      ctaLabel: 'SHOP NOW',
    };
  });

  const savedLookItems = savedLooks.map((look) => ({
    id: look._id,
    title: look.productName || 'Saved Look',
    image: look.resultImageUrl || look.productImage,
    priceLabel: look.price ? formatPrice(look.price) : '',
    topBadge: look.price ? '' : 'Tried By You',
    link: look.productSlug ? linkTo(`/product/${look.productSlug}`) : linkTo('/profile'),
    ctaLabel: 'VIEW LOOK',
  }));

  // Dynamic Hero Section panels controlled from Client Dashboard -> Banners (fallback to approved /hero/hero-1..3.jpg)
  const customHeroPanels = Array.isArray(store?.homeBanners?.heroPanels)
    ? store.homeBanners.heroPanels
    : [];
  const heroPanels = DEFAULT_HERO_PANELS.map((def, idx) => {
    const custom = customHeroPanels[idx];
    const src = (custom?.image || custom?.src || '').trim() || def.src;
    const alt = (custom?.title || custom?.alt || '').trim() || def.alt;
    return { src, alt };
  });

  // Gentle auto-advance across the 3 hero panels on mobile
  useEffect(() => {
    const timer = setInterval(() => {
      setMobileHeroIdx((prev) => (prev + 1) % heroPanels.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [heroPanels.length]);

  const rawHeroBanner = (store?.heroBannerUrl || '').trim();
  const isDefaultRedWallPhoto =
    !rawHeroBanner || rawHeroBanner.includes('photo-1610030469983-98e550d6193c');
  const offerBannerImage = isDefaultRedWallPhoto ? heroPanels[0].src : rawHeroBanner;
  const promoCode = store?.promoCode || 'SUBHLAGAN30';
  const promoDiscount = store?.promoDiscount || 'Flat 30% Off Bridal';
  const promoSubtitle =
    store?.homeBanners?.specialOfferSubtitle ||
    'Handcrafted wedding & festive silks, woven directly by master artisans.';
  const promoLink = linkTo(store?.homeBanners?.specialOfferLink || '/shop');

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      setSubmittingEmail(true);
      const res = await newsletterApi.subscribe(email.trim());
      if (res?.success) {
        toast.success(res.message || 'Subscribed successfully!');
        setEmail('');
      }
    } catch (err) {
      toast.error(err?.message || 'Subscription failed');
    } finally {
      setSubmittingEmail(false);
    }
  };

  return (
    <div className="w-full bg-white">
      {/* 1. Full-Bleed Luxury Editorial Hero Banner (Client-Dashboard editable; 3-panel desktop, smooth auto-slide mobile) */}
      <section className="relative w-full h-[calc(100svh-168px)] min-h-[420px] max-h-[540px] sm:h-[540px] sm:max-h-none lg:h-[calc(100vh-102px)] lg:min-h-[540px] lg:max-h-[700px] overflow-hidden bg-[#241A15]">
        {/* Desktop: 3-panel zoomed-in couture lookbook */}
        <div className="hidden lg:grid lg:grid-cols-3 w-full h-full">
          {heroPanels.map((panel, idx) => (
            <div key={idx} className="relative w-full h-full overflow-hidden">
              <img
                src={panel.src}
                alt={panel.alt}
                fetchpriority={idx === 1 ? 'high' : 'auto'}
                decoding="async"
                className="w-full h-full object-cover object-top"
              />
            </div>
          ))}
        </div>

        {/* Mobile / Tablet: Full-bleed cross-fading portrait hero */}
        <div className="lg:hidden relative w-full h-full">
          {heroPanels.map((panel, idx) => (
            <img
              key={idx}
              src={panel.src}
              alt={panel.alt}
              fetchpriority={idx === 0 ? 'high' : 'auto'}
              decoding="async"
              className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-700 ${
                idx === mobileHeroIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
          ))}
        </div>

        {/* Subtle bottom vignette so frosted CTA & mobile dots pop cleanly */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 68%, rgba(20,14,10,0.45) 100%)',
          }}
        />

        {/* Single Bottom-Centered Frosted Rectangular CTA Box + Subtle Mobile Slide Dots */}
        <div className="absolute inset-x-0 bottom-5 sm:bottom-9 flex flex-col items-center gap-2.5 px-4">
          <Link
            to={linkTo('/shop')}
            className="t2-frosted-btn t2-serif px-6 sm:px-14 py-1.5 sm:py-3 text-[16px] sm:text-[26px] font-normal tracking-[0.02em] text-center"
          >
            Explore Collections
          </Link>
          <div className="flex lg:hidden items-center gap-1.5">
            {heroPanels.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Hero slide ${idx + 1}`}
                onClick={() => setMobileHeroIdx(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === mobileHeroIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/55'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 2. Decorative Antique-Gold Mandala Crest Transition */}
      <T2MandalaDivider compact />

      {/* 3. Your Dresses (Saved AI Virtual Try-On Looks — auto-hidden if logged out or empty) */}
      {savedLookItems.length > 0 && (
        <T2EditorialCarousel
          id="t2-your-dresses"
          heading="Your Saved Looks"
          subtitle="Drapes you tried virtually in our AI Fitting Room — ready to bring home."
          items={savedLookItems}
        />
      )}

      {/* 4. Explore Categories (100% Dynamic from MongoDB /api/categories) */}
      {categoryItems.length > 0 && (
        <T2EditorialCarousel
          id="t2-categories"
          heading="Explore Categories"
          subtitle="Indulge in timeless elegance with our handloom sarees, tailored for every celebration."
          items={categoryItems}
        />
      )}

      {/* 5. Featured Weaving Houses / Brands (Editable via Client Banners) */}
      <T2EditorialCarousel
        id="t2-brands"
        heading="Treasures of Craft"
        subtitle="Explore couture bridal and artisan weaving houses passed down through generations."
        items={brandItems}
      />

      {/* 6. Shop By Occasion (Editable via Client Banners) */}
      <T2EditorialCarousel
        id="t2-occasion"
        heading="Shop By Occasion"
        items={occasionItems}
      />

      {/* 7. New Arrivals */}
      <T2EditorialCarousel
        id="t2-new-arrivals"
        heading="New Arrivals"
        subtitle="Freshly loomed silhouettes crafted in pure mulberry silk and antique zari."
        items={toProductCarouselItems(newArrivals)}
      />

      {/* 8. Compact Side-by-Side Editorial Promotion Banner (Mobile & Desktop balanced!) */}
      <section className="w-full py-4 sm:py-9 bg-white">
        <div className="max-w-[1260px] mx-auto px-3 sm:px-10 lg:px-14">
          <div
            className="grid grid-cols-12 items-stretch overflow-hidden"
            style={{ backgroundColor: '#FBF8EE', border: '1px solid #E5E1D8' }}
          >
            <div className="col-span-7 sm:col-span-6 p-4 sm:p-10 lg:p-14 flex flex-col justify-center items-start gap-2 sm:gap-4">
              <span className="text-[8.5px] sm:text-[10.5px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold">
                Seasonal Offer
              </span>
              <h3 className="t2-serif text-[20px] sm:text-[34px] lg:text-[42px] text-[#1B243B] font-normal leading-tight">
                {promoDiscount}
              </h3>
              <p className="text-[11px] sm:text-[14px] text-[#5A5D66] leading-snug max-w-md line-clamp-2 sm:line-clamp-none">
                {promoSubtitle}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-2 sm:gap-3">
                <span className="inline-flex items-center gap-1 px-2 py-1 sm:px-3.5 sm:py-2 border border-[#1B243B]/25 text-[9px] sm:text-[11px] uppercase tracking-[0.1em] text-[#1B243B] font-semibold bg-white">
                  <Tag className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 stroke-[1.5]" />
                  {promoCode}
                </span>
                <Link
                  to={promoLink}
                  className="t2-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-6 sm:py-2.5 text-[9px] sm:text-[11px]"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </Link>
              </div>
            </div>
            <div className="col-span-5 sm:col-span-6 h-[215px] sm:h-[320px] lg:h-[400px] overflow-hidden">
              <img
                src={offerBannerImage}
                alt={promoDiscount}
                loading="lazy"
                className="w-full h-full object-cover object-[50%_10%] scale-[1.08] origin-top"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 9. Best Sellers (shown only when unique pieces exist) */}
      {bestSellers.length > 0 && (
        <T2EditorialCarousel
          id="t2-best-sellers"
          heading="Most Loved Weaves"
          items={toProductCarouselItems(bestSellers)}
        />
      )}

      {/* 10. Shop By Fabric (Editable via Client Banners; default links matched to real DB fabrics) */}
      <T2EditorialCarousel
        id="t2-fabrics"
        heading="Shop By Fabric"
        items={fabricItems}
      />

      {/* 11. Trending Picks (auto-hidden if no additional unique pieces beyond New & Best Sellers) */}
      {trending.length > 0 && (
        <T2EditorialCarousel
          id="t2-trending"
          heading="Trending Edit"
          items={toProductCarouselItems(trending)}
        />
      )}

      {/* 12. Subtle Editorial Newsletter Strip */}
      <section className="w-full bg-white py-6 sm:py-10 border-t border-[#E5E1D8]">
        <div className="max-w-lg mx-auto px-5 text-center space-y-2.5">
          <h3 className="t2-heading text-[19px] sm:text-[23px]">
            Join Our Private Edit
          </h3>
          <p className="t2-subtitle text-[13px] sm:text-[14px]">
            Receive early invitations to bridal previews and newly loomed releases.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="pt-2 flex flex-col sm:flex-row gap-2"
          >
            <input
              id="t2-newsletter-email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="YOUR EMAIL ADDRESS"
              className="flex-1 px-4 py-3 border border-[#E5E1D8] focus:border-[#1B243B] focus:outline-none text-[11px] uppercase tracking-[0.12em] bg-white"
            />
            <button
              type="submit"
              disabled={submittingEmail}
              className="t2-btn-primary px-7 py-3 cursor-pointer shrink-0"
            >
              {submittingEmail ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};

export default T2Home;
