import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ListFilter, X, ArrowUp, ChevronDown, Check } from 'lucide-react';
import { productApi } from '../../../../services/api.js';
import { useStore } from '../../../../context/StoreContext.jsx';
import T2ProductCard from '../components/T2ProductCard.jsx';
import { getT2Link } from '../utils/t2Links.js';
import { getCachedT2Categories } from '../utils/t2CategoriesCache.js';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'best-seller', label: 'Best Selling' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

const formatRupee = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * Custom Luxury Dropdown (replaces native blue browser <select>)
 */
const T2FilterSelect = ({ label, value, placeholder, options, isOpen, onToggle, onSelect }) => {
  const activeOption = options.find((o) => o.value === value);
  return (
    <div className="relative">
      <p className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#5A5D66] mb-1">
        {label}
      </p>
      <button
        type="button"
        onClick={onToggle}
        className={`w-full px-3 py-2 border bg-white text-[12px] text-left flex items-center justify-between gap-2 transition cursor-pointer ${
          isOpen ? 'border-[#1B243B]' : 'border-[#E5E1D8] hover:border-[#1B243B]/60'
        }`}
      >
        <span className={activeOption && activeOption.value !== '' ? 'text-[#1B243B] font-medium truncate' : 'text-[#3C4355] truncate'}>
          {activeOption ? activeOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#5A5D66] shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && (
        <ul className="absolute left-0 right-0 mt-1 bg-white border border-[#E5E1D8] shadow-[0_12px_28px_rgba(27,36,59,0.14)] z-30 max-h-44 overflow-y-auto t2-thin-scroll py-1">
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value || '__all__'}>
                <button
                  type="button"
                  onClick={() => onSelect(opt.value)}
                  className={`w-full px-3 py-2 text-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                    selected
                      ? 'bg-[#FBF8EE] text-[#4E342E] font-semibold'
                      : 'text-[#1B243B] hover:bg-[#FBF8EE]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-[#4E342E] shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

/**
 * Twamev-inspired Product Listing Page (PLP)
 * - Left-aligned minimal breadcrumb
 * - Circular thumbnail bubble strip of 100% DYNAMIC categories from /api/categories
 * - Centered Crimson Pro H1 + intro description
 * - Sticky frosted utility bar: "X PRODUCTS" | "FILTER & SORT BY +"
 * - Edge-to-edge zero-gutter 3-column lookbook wall (2-col mobile)
 * - Unified right slide-over drawer with sticky 50/50 CLOSE | APPLY footer
 * - Smart scroll progress pill (e.g. "6 / 24 ↑")
 */
const T2Shop = () => {
  const { store, isBoutiqueStore } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filterOptions, setFilterOptions] = useState({
    fabrics: [],
    colors: [],
    occasions: [],
    priceRange: { min: 0, max: 50000 },
  });
  const [openSelect, setOpenSelect] = useState('');
  const [loading, setLoading] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Drawer state (buffered so user edits then clicks APPLY; starts cleanly below header)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTop, setDrawerTop] = useState(64);
  const [draft, setDraft] = useState({});
  const [visibleCount, setVisibleCount] = useState(3);

  const selectedCategory = searchParams.get('category') || '';
  const selectedSubcategory = searchParams.get('subcategory') || '';
  const searchQuery = searchParams.get('search') || '';
  const selectedFabric = searchParams.get('fabric') || '';
  const selectedColor = searchParams.get('color') || '';
  const selectedOccasion = searchParams.get('occasion') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sortBy = searchParams.get('sort') || 'newest';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const isBridal = searchParams.get('isBridal') || '';
  const isBestSeller = searchParams.get('isBestSeller') || '';
  const isNewArrival = searchParams.get('isNewArrival') || '';

  const storeSlug = store?.slug || 'subh-lagan';

  // Fetch dynamic categories (shared cache) & filter facets
  useEffect(() => {
    Promise.all([
      getCachedT2Categories(),
      productApi.getFilters({ store: storeSlug }).catch(() => ({ success: false })),
    ]).then(([cats, fRes]) => {
      if (Array.isArray(cats)) {
        setCategories(cats);
      }
      if (fRes?.success) {
        const rawMin = Number(fRes.priceRange?.min);
        const rawMax = Number(fRes.priceRange?.max);
        const minBound = Number.isFinite(rawMin) ? Math.max(0, Math.floor(rawMin / 100) * 100) : 0;
        const maxBound =
          Number.isFinite(rawMax) && rawMax > minBound
            ? Math.ceil(rawMax / 100) * 100
            : Math.max(minBound + 5000, 50000);
        setFilterOptions({
          fabrics: fRes.fabrics || [],
          colors: fRes.colors || [],
          occasions: fRes.occasions || [],
          priceRange: { min: minBound, max: maxBound },
        });
      }
    });
  }, [storeSlug]);

  // Escape key close & full scroll lock (html + body) while Filter & Sort drawer is open
  useEffect(() => {
    if (!drawerOpen) {
      setOpenSelect('');
      return;
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  // Fetch products
  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        store: storeSlug,
        page,
        limit: 18,
        sort: sortBy,
      };
      if (selectedCategory) params.category = selectedCategory;
      if (selectedSubcategory) params.subcategory = selectedSubcategory;
      if (searchQuery) params.search = searchQuery;
      if (selectedFabric) params.fabric = selectedFabric;
      if (selectedColor) params.color = selectedColor;
      if (selectedOccasion) params.occasion = selectedOccasion;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (isBridal) params.isBridal = isBridal;
      if (isBestSeller) params.isBestSeller = isBestSeller;
      if (isNewArrival) params.isNewArrival = isNewArrival;

      const res = await productApi.getProducts(params);
      if (res?.success) {
        setProducts(res.products || []);
        setTotalProducts(res.totalProducts || res.count || 0);
        setTotalPages(res.totalPages || 1);
      }
    } catch (err) {
      console.error('[T2Shop] Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }, [
    storeSlug,
    page,
    sortBy,
    selectedCategory,
    selectedSubcategory,
    searchQuery,
    selectedFabric,
    selectedColor,
    selectedOccasion,
    minPrice,
    maxPrice,
    isBridal,
    isBestSeller,
    isNewArrival,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Track scroll progress for smart pill ("6 / 24 ↑") matching responsive columns (2 mobile / 3 desktop)
  useEffect(() => {
    const onScroll = () => {
      if (!products.length) return;
      const step = window.innerWidth >= 1024 ? 3 : 2;
      const ratio = Math.min(
        1,
        Math.max(0, (window.scrollY + window.innerHeight * 0.65) / Math.max(1, document.body.scrollHeight - 250))
      );
      const est = Math.max(step, Math.min(products.length, Math.round((ratio * products.length) / step) * step));
      setVisibleCount(Math.min(est, totalProducts || products.length));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [products.length, totalProducts]);

  const openFilterDrawer = () => {
    const headerEl = document.querySelector('header');
    if (headerEl) {
      setDrawerTop(Math.max(0, Math.round(headerEl.getBoundingClientRect().bottom)));
    }
    setDraft({
      sort: sortBy,
      category: selectedCategory,
      fabric: selectedFabric,
      color: selectedColor,
      occasion: selectedOccasion,
      minPrice,
      maxPrice,
      isBridal,
      isBestSeller,
      isNewArrival,
    });
    setDrawerOpen(true);
  };

  const applyDraft = () => {
    const next = new URLSearchParams();
    if (searchQuery) next.set('search', searchQuery);
    Object.entries(draft).forEach(([k, v]) => {
      if (v && !(k === 'sort' && v === 'newest')) {
        next.set(k, v);
      }
    });
    setSearchParams(next);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetAll = () => {
    setDraft({ sort: 'newest', category: '', fabric: '', color: '', occasion: '', minPrice: '', maxPrice: '', isBridal: '', isBestSeller: '', isNewArrival: '' });
    setSearchParams({});
    setDrawerOpen(false);
  };

  const toggleMulti = (field, val) => {
    setDraft((prev) => {
      const arr = prev[field] ? prev[field].split(',').filter(Boolean) : [];
      const next = arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
      return { ...prev, [field]: next.join(',') };
    });
  };

  const handleCategoryBubble = (slug) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    next.delete('subcategory');
    if (!slug || slug === selectedCategory) next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  const handleSubcategoryPill = (subSlug) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (!subSlug || subSlug === selectedSubcategory) next.delete('subcategory');
    else next.set('subcategory', subSlug);
    setSearchParams(next);
  };

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const activeSubcategories = Array.isArray(activeCategoryObj?.subcategories)
    ? activeCategoryObj.subcategories
    : [];
  const activeSubcategoryObj = activeSubcategories.find((s) => s.slug === selectedSubcategory);
  const pageTitle = searchQuery
    ? `Search: "${searchQuery}"`
    : activeSubcategoryObj?.name || activeCategoryObj?.name || (isBridal === 'true' ? 'Bridal Couture' : isBestSeller === 'true' ? 'Best Sellers' : isNewArrival === 'true' ? 'New Arrivals' : 'All Sarees');

  const activeFilterCount = [
    selectedCategory,
    selectedSubcategory,
    selectedFabric,
    selectedColor,
    selectedOccasion,
    minPrice || maxPrice,
    isBridal,
    isBestSeller,
    isNewArrival,
  ].filter(Boolean).length;

  return (
    <div className="w-full bg-white min-h-screen">
      {/* Compact Breadcrumb */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 pt-3 pb-1.5 sm:pt-4 sm:pb-2">
        <nav className="text-[10.5px] sm:text-[11px] uppercase tracking-[0.12em] flex items-center gap-2 text-[#9A7D43]">
          <Link to={getT2Link(store, isBoutiqueStore, '/')} className="hover:underline">
            Home
          </Link>
          <span>/</span>
          <Link to={getT2Link(store, isBoutiqueStore, '/shop')} className="hover:underline">
            Collections
          </Link>
          {activeCategoryObj && (
            <>
              <span>/</span>
              <span className="text-[#1B243B] font-medium truncate">{activeCategoryObj.name}</span>
            </>
          )}
          {activeSubcategoryObj && (
            <>
              <span>/</span>
              <span className="text-[#1B243B] font-semibold truncate">{activeSubcategoryObj.name}</span>
            </>
          )}
        </nav>
      </div>

      {/* Circular Dynamic Category Thumbnail Bubbles (mobile/tablet only — desktop header already shows main categories) */}
      {categories.length > 0 && (
        <div className="lg:hidden w-full overflow-x-auto t2-no-scrollbar py-2.5 sm:py-4">
          <div className="flex items-start justify-start sm:justify-center gap-4 sm:gap-7 px-4 sm:px-6 min-w-max">
            <button
              type="button"
              onClick={() => handleCategoryBubble('')}
              className="flex flex-col items-center gap-1.5 sm:gap-2 group cursor-pointer"
            >
              <div
                className={`w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-full flex items-center justify-center border text-[10px] uppercase tracking-[0.14em] transition ${!selectedCategory
                  ? 'border-[#1B243B] bg-[#FBF8EE] text-[#1B243B] font-semibold'
                  : 'border-[#E5E1D8] bg-[#FAF8F4] text-[#5A5D66] group-hover:border-[#9A7D43]'
                  }`}
              >
                All
              </div>
              <span
                className={`text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.06em] whitespace-nowrap ${!selectedCategory ? 'text-[#1B243B] font-semibold' : 'text-[#5A5D66]'
                  }`}
              >
                All Sarees
              </span>
            </button>

            {categories.map((cat) => {
              const isAct = selectedCategory === cat.slug;
              return (
                <button
                  key={cat._id || cat.slug}
                  type="button"
                  onClick={() => handleCategoryBubble(cat.slug)}
                  className="flex flex-col items-center gap-1.5 sm:gap-2 group cursor-pointer"
                >
                  <div
                    className={`w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-full overflow-hidden border transition ${isAct
                      ? 'border-[#1B243B] ring-1 ring-[#1B243B] ring-offset-2'
                      : 'border-[#E5E1D8] group-hover:border-[#9A7D43]'
                      }`}
                  >
                    <img
                      src={
                        cat.image ||
                        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=300&q=80'
                      }
                      alt={cat.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <span
                    className={`text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.06em] max-w-[84px] sm:max-w-[96px] text-center leading-tight line-clamp-2 ${isAct ? 'text-[#1B243B] font-semibold' : 'text-[#5A5D66]'
                      }`}
                  >
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-Category Pills when a Main Category with sub-categories is active */}
      {activeCategoryObj && activeSubcategories.length > 0 && (
        <div className="w-full overflow-x-auto t2-no-scrollbar border-t lg:border-t-0 border-[#ECE7DC] bg-[#FBF8EE]/60 lg:bg-transparent py-2 lg:py-3 px-4 sm:px-6">
          <div className="flex items-center justify-start sm:justify-center gap-2 min-w-max">
            <button
              type="button"
              onClick={() => handleSubcategoryPill('')}
              className={`px-3 py-1 text-[10.5px] uppercase tracking-[0.1em] border transition cursor-pointer ${
                !selectedSubcategory
                  ? 'border-[#1B243B] bg-[#1B243B] text-white font-semibold'
                  : 'border-[#D9D2C5] bg-white text-[#5A5D66] hover:border-[#1B243B]'
              }`}
            >
              All {activeCategoryObj.name}
            </button>
            {activeSubcategories.map((sub) => {
              const active = selectedSubcategory === sub.slug;
              return (
                <button
                  key={sub._id || sub.slug}
                  type="button"
                  onClick={() => handleSubcategoryPill(sub.slug)}
                  className={`px-3 py-1 text-[10.5px] uppercase tracking-[0.1em] border transition cursor-pointer ${
                    active
                      ? 'border-[#1B243B] bg-[#1B243B] text-white font-semibold'
                      : 'border-[#D9D2C5] bg-white text-[#5A5D66] hover:border-[#1B243B]'
                  }`}
                >
                  {sub.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SEO-only Heading (no duplicate visible category title or description on mobile or desktop) */}
      <h1 className="sr-only">{pageTitle}</h1>

      {/* Solid Crisp Sticky Utility Bar (zero translucency / zero image bleed-through) */}
      <div
        className="sticky z-30 bg-white border-y border-[#E5E1D8] transition-[top] duration-300"
        style={{ top: 'var(--t2-sticky-top, 0px)' }}
      >
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 h-11 sm:h-12 flex items-center justify-between gap-3">
          {/* Left: Product count */}
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#5A5D66] font-medium whitespace-nowrap">
            {loading ? 'Loading...' : `${totalProducts} Product${totalProducts === 1 ? '' : 's'}`}
          </span>

          {/* Right: Icon-only Filter & Sort trigger with 3-line filter icon */}
          <button
            type="button"
            onClick={openFilterDrawer}
            aria-label="Filter & Sort"
            title="Filter & Sort"
            className="text-[#1B243B] inline-flex items-center justify-center gap-1.5 p-1.5 hover:bg-[#FBF8EE] transition shrink-0 cursor-pointer"
          >
            <ListFilter className="w-[18px] h-[18px] stroke-[1.7]" />
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#4E342E] text-white text-[9.5px] font-semibold leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Edge-to-Edge Zero-Gap Editorial Portrait Product Wall (2-col mobile untouched, 4-col desktop so photo + title + price fit in one frame) */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-0">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="space-y-2.5 bg-white">
              <div className="aspect-[2/3] sm:aspect-[3/4] lg:aspect-[4/5] bg-[#F3EFE8] animate-pulse" />
              <div className="px-2.5 pb-3 space-y-1.5">
                <div className="h-3 w-4/5 bg-[#F3EFE8] animate-pulse" />
                <div className="h-3 w-1/3 bg-[#F3EFE8] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-24 px-5 text-center space-y-4">
          <h2 className="t2-heading text-[22px]">No Pieces Found</h2>
          <p className="text-[13px] text-[#5A5D66]">
            Try clearing your filters or explore our full curated collection.
          </p>
          <button type="button" onClick={resetAll} className="t2-btn-primary px-7 py-3 cursor-pointer">
            View All Sarees
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-0 bg-white">
          {products.map((product) => (
            <T2ProductCard key={product._id || product.slug} product={product} />
          ))}
        </div>
      )}

      {/* Minimal Pagination */}
      {totalPages > 1 && (
        <div className="py-10 flex items-center justify-center gap-3 bg-white">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page - 1));
              setSearchParams(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="t2-btn-outline px-5 py-2 disabled:opacity-35 cursor-pointer"
          >
            Prev
          </button>
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#5A5D66]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page + 1));
              setSearchParams(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="t2-btn-outline px-5 py-2 disabled:opacity-35 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* Smart Catalog Progress Pill (PLP only, cleanly above WhatsApp & MobileBottomNav) */}
      {totalProducts > 3 && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-[134px] lg:bottom-20 right-3.5 lg:right-5 z-40 px-3 h-8 rounded-full bg-white border border-[#E5E1D8] text-[#1B243B] text-[10px] font-semibold tracking-[0.06em] shadow flex items-center gap-1 cursor-pointer"
          title="Back to top"
        >
          <span>
            {visibleCount} / {totalProducts}
          </span>
          <ArrowUp className="w-3 h-3" />
        </button>
      )}

      {/* Compact Right Slide-Over FILTER & SORT Drawer (starts cleanly below the header, no arrows or dead gaps) */}
      {drawerOpen && (
        <div
          className="fixed left-0 right-0 bottom-0 z-[95] flex justify-end items-start"
          style={{ top: `${drawerTop}px` }}
        >
          <div
            className="fixed left-0 right-0 bottom-0 bg-black/40 t2-animate-fade touch-none"
            style={{ top: `${drawerTop}px` }}
            onTouchMove={(e) => e.preventDefault()}
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[78vw] sm:w-[300px] max-h-full bg-white text-[#1B243B] flex flex-col shadow-2xl t2-animate-right z-10 border-l border-b border-[#E5E1D8] overscroll-contain">
            <div className="px-4 py-2.5 border-b border-[#E5E1D8] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <ListFilter className="w-3.5 h-3.5 stroke-[1.7] text-[#1B243B]" />
                <h2 className="text-[11px] uppercase tracking-[0.12em] font-semibold">
                  Filter &amp; Sort
                </h2>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-[10px] uppercase tracking-[0.1em] text-[#6A6F3B] hover:text-[#1B243B] font-semibold underline underline-offset-4 cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-0.5 hover:opacity-60 cursor-pointer"
                  aria-label="Close filters"
                >
                  <X className="w-4 h-4 stroke-[1.6]" />
                </button>
              </div>
            </div>

            <div
              className="flex-1 overflow-y-auto px-4 py-3 space-y-3 t2-thin-scroll"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpenSelect('');
              }}
            >
              {/* SORT BY */}
              <T2FilterSelect
                label="Sort By"
                value={draft.sort || 'newest'}
                placeholder="Newest First"
                options={SORT_OPTIONS}
                isOpen={openSelect === 'sort'}
                onToggle={() => setOpenSelect((s) => (s === 'sort' ? '' : 'sort'))}
                onSelect={(val) => {
                  setDraft((p) => ({ ...p, sort: val }));
                  setOpenSelect('');
                }}
              />

              {/* FABRIC */}
              {filterOptions.fabrics.length > 0 && (
                <T2FilterSelect
                  label="Fabric"
                  value={(draft.fabric || '').split(',')[0] || ''}
                  placeholder="All Fabrics"
                  options={[
                    { value: '', label: 'All Fabrics' },
                    ...filterOptions.fabrics.map((f) => ({ value: f, label: f })),
                  ]}
                  isOpen={openSelect === 'fabric'}
                  onToggle={() => setOpenSelect((s) => (s === 'fabric' ? '' : 'fabric'))}
                  onSelect={(val) => {
                    setDraft((p) => ({ ...p, fabric: val }));
                    setOpenSelect('');
                  }}
                />
              )}

              {/* COLOUR */}
              {filterOptions.colors.length > 0 && (
                <T2FilterSelect
                  label="Colour"
                  value={(draft.color || '').split(',')[0] || ''}
                  placeholder="All Colours"
                  options={[
                    { value: '', label: 'All Colours' },
                    ...filterOptions.colors.map((c) => ({ value: c, label: c })),
                  ]}
                  isOpen={openSelect === 'color'}
                  onToggle={() => setOpenSelect((s) => (s === 'color' ? '' : 'color'))}
                  onSelect={(val) => {
                    setDraft((p) => ({ ...p, color: val }));
                    setOpenSelect('');
                  }}
                />
              )}

              {/* OCCASION */}
              {filterOptions.occasions.length > 0 && (
                <T2FilterSelect
                  label="Occasion"
                  value={(draft.occasion || '').split(',')[0] || ''}
                  placeholder="All Occasions"
                  options={[
                    { value: '', label: 'All Occasions' },
                    ...filterOptions.occasions.map((o) => ({ value: o, label: o })),
                  ]}
                  isOpen={openSelect === 'occasion'}
                  onToggle={() => setOpenSelect((s) => (s === 'occasion' ? '' : 'occasion'))}
                  onSelect={(val) => {
                    setDraft((p) => ({ ...p, occasion: val }));
                    setOpenSelect('');
                  }}
                />
              )}

              {/* DUAL-HANDLE PRICE RANGE SLIDER (Dynamic Min → Max from DB) */}
              {(() => {
                const boundMin = filterOptions.priceRange?.min ?? 0;
                const boundMax = filterOptions.priceRange?.max ?? 50000;
                const span = Math.max(100, boundMax - boundMin);
                const step = span > 20000 ? 500 : 100;
                const curMin =
                  draft.minPrice !== '' && draft.minPrice !== undefined
                    ? Math.max(boundMin, Math.min(Number(draft.minPrice), boundMax - step))
                    : boundMin;
                const curMax =
                  draft.maxPrice !== '' && draft.maxPrice !== undefined
                    ? Math.min(boundMax, Math.max(Number(draft.maxPrice), curMin + step))
                    : boundMax;
                const leftPct = ((curMin - boundMin) / span) * 100;
                const rightPct = ((curMax - boundMin) / span) * 100;

                return (
                  <div className="pt-0.5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#5A5D66]">
                        Price Range
                      </p>
                      <span className="text-[11px] font-semibold text-[#1B243B]">
                        {formatRupee(curMin)} — {formatRupee(curMax)}
                      </span>
                    </div>
                    <div className="relative h-6 flex items-center select-none">
                      {/* Full hairline track */}
                      <div className="w-full h-[3px] bg-[#E5E1D8] rounded-full" />
                      {/* Active espresso track */}
                      <div
                        className="absolute h-[3px] bg-[#4E342E] rounded-full pointer-events-none"
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.max(0, rightPct - leftPct)}%`,
                        }}
                      />
                      <input
                        type="range"
                        aria-label="Minimum price"
                        min={boundMin}
                        max={boundMax}
                        step={step}
                        value={curMin}
                        onChange={(e) => {
                          const next = Math.min(Number(e.target.value), curMax - step);
                          setDraft((p) => ({
                            ...p,
                            minPrice: next <= boundMin ? '' : String(next),
                          }));
                        }}
                        className="t2-range-input"
                        style={{ zIndex: curMin > boundMax - span * 0.15 ? 5 : 3 }}
                      />
                      <input
                        type="range"
                        aria-label="Maximum price"
                        min={boundMin}
                        max={boundMax}
                        step={step}
                        value={curMax}
                        onChange={(e) => {
                          const next = Math.max(Number(e.target.value), curMin + step);
                          setDraft((p) => ({
                            ...p,
                            maxPrice: next >= boundMax ? '' : String(next),
                          }));
                        }}
                        className="t2-range-input"
                        style={{ zIndex: 4 }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#5A5D66] mt-0.5">
                      <span>{formatRupee(boundMin)}</span>
                      <span>{formatRupee(boundMax)}</span>
                    </div>
                  </div>
                );
              })()}

              {/* FEATURED EDITS */}
              <div>
                <p className="text-[10px] uppercase tracking-[0.12em] font-semibold text-[#5A5D66] mb-1.5">
                  Featured Edits
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'isBridal', label: 'Bridal' },
                    { key: 'isBestSeller', label: 'Best Sellers' },
                    { key: 'isNewArrival', label: 'New Arrivals' },
                  ].map((item) => {
                    const active = draft[item.key] === 'true';
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({ ...p, [item.key]: active ? '' : 'true' }))
                        }
                        className={`px-2.5 py-1 border text-[10.5px] leading-tight transition cursor-pointer ${
                          active
                            ? 'border-[#1B243B] bg-[#1B243B] text-white'
                            : 'border-[#E5E1D8] text-[#3C4355] hover:border-[#1B243B]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Single compact full-width APPLY button */}
            <div className="px-4 py-2.5 border-t border-[#E5E1D8] bg-white shrink-0">
              <button
                type="button"
                onClick={applyDraft}
                className="w-full t2-btn-primary h-9 cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default T2Shop;
