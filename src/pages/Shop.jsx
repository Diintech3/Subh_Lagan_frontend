import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { productApi, categoryApi } from '../services/api.js';

import ProductGrid from '../components/product/ProductGrid.jsx';
import ProductFilters from '../components/product/ProductFilters.jsx';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import { SlidersHorizontal, ChevronLeft, ChevronRight, ChevronDown, Check, X, AlertCircle, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useTryOn } from '../context/TryOnContext.jsx';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'best-seller', label: 'Best Selling' },
  { value: 'price-asc', label: 'Price: Low–High' },
  { value: 'price-desc', label: 'Price: High–Low' },
  { value: 'rating', label: 'Top Rated' },
];

const Shop = () => {
  const { store } = useStore();
  const { isOpen: isSplitOpen } = useTryOn();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ fabrics: [], colors: [], occasions: [] });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [headerBottom, setHeaderBottom] = useState(88);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);

  const openFilterDrawer = () => {
    const headerEl = document.querySelector('header');
    if (headerEl) {
      setHeaderBottom(Math.max(0, Math.round(headerEl.getBoundingClientRect().bottom)));
    }
    setMobileDrawerOpen(true);
  };

  useEffect(() => {
    const handleOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortOpen(false);
      }
    };
    if (sortOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [sortOpen]);

  // Extract query filters from URL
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

  // Fetch Categories & Filter Facets once
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const storeParam = store?.slug || 'subh-lagan';
        const [catRes, filterRes] = await Promise.all([
          categoryApi.getCategories(),
          productApi.getFilters({ store: storeParam }),
        ]);
        if (catRes.success) {
          const rawCats = catRes.categories || [];
          // Filter out categories irrelevant to this store type
          const filtered = rawCats.filter((c) => {
            if (store?.storeType === 'jewellery') return c.slug === 'jewellery';
            if (store?.storeType === 'hair') return c.slug === 'hair-care-extensions';
            return c.slug !== 'jewellery' && c.slug !== 'hair-care-extensions';
          });
          setCategories(filtered);
        }
        if (filterRes.success) setFilterOptions(filterRes);
      } catch (err) {
        console.error('Error fetching filter facets:', err);
      }
    };
    fetchMetadata();
  }, [store?.slug, store?.storeType]);

  // Fetch Products function
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const params = {
        store: store?.slug || 'subh-lagan',
        page,
        limit: 12,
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
      if (res.success) {
        setProducts(res.products || []);
        setTotalPages(res.totalPages || 1);
        setTotalProducts(res.totalProducts || 0);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setFetchError(err.message || 'Server is waking up or database is connecting.');
    } finally {
      setLoading(false);
    }
  }, [store?.slug, page, sortBy, selectedCategory, selectedSubcategory, searchQuery, selectedFabric, selectedColor, selectedOccasion, minPrice, maxPrice, isBridal, isBestSeller, isNewArrival]);

  // Fetch Products whenever URL search params change
  useEffect(() => {
    fetchProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [fetchProducts]);

  const handleFilterChange = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (key === 'category') {
      newParams.delete('subcategory');
    }
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set('page', '1'); // reset to page 1 on filter change
    setSearchParams(newParams);
  };

  const handleResetFilters = () => {
    setSearchParams(new URLSearchParams());
    setMobileDrawerOpen(false);
  };

  const handleSortSelect = (value) => {
    handleFilterChange('sort', value);
    setSortOpen(false);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('page', newPage.toString());
      setSearchParams(newParams);
    }
  };

  // Compute real context-aware heading from active URL filters
  const matchedCategory = categories.find((c) => c.slug === selectedCategory || c._id === selectedCategory);
  const matchedSubcategories = Array.isArray(matchedCategory?.subcategories) ? matchedCategory.subcategories : [];
  const matchedSubcategory = matchedSubcategories.find((s) => s.slug === selectedSubcategory || s._id === selectedSubcategory);
  const pageTitle = searchQuery
    ? `Search: "${searchQuery}"`
    : matchedSubcategory?.name
    ? `${matchedCategory?.name} — ${matchedSubcategory.name}`
    : matchedCategory?.name
    ? matchedCategory.name
    : selectedCategory
    ? selectedCategory.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    : selectedOccasion
    ? `${selectedOccasion} Sarees`
    : selectedFabric
    ? selectedFabric
    : isBridal
    ? 'Bridal Couture'
    : isBestSeller
    ? 'Best Sellers'
    : isNewArrival
    ? 'New Arrivals'
    : sortBy === 'rating'
    ? 'Trending Sarees'
    : 'All Sarees';

  // Build removable active filter chips
  const activeChips = [
    selectedCategory && { key: 'category', label: matchedCategory?.name || selectedCategory },
    selectedSubcategory && { key: 'subcategory', label: matchedSubcategory?.name || selectedSubcategory },
    selectedOccasion && { key: 'occasion', label: selectedOccasion },
    selectedFabric && { key: 'fabric', label: selectedFabric },
    selectedColor && { key: 'color', label: selectedColor },
    searchQuery && { key: 'search', label: `"${searchQuery}"` },
    isBridal && { key: 'isBridal', label: 'Bridal' },
    isBestSeller && { key: 'isBestSeller', label: 'Best Seller' },
    isNewArrival && { key: 'isNewArrival', label: 'New Arrival' },
  ].filter(Boolean);

  return (
    <div className="bg-cream/30 min-h-screen pb-16">
      {/* Compact Context-Aware Header Banner (Mobile-First Typography) */}
      <div className="bg-primary-dark text-white py-2.5 sm:py-6 px-3 sm:px-6 lg:px-8 border-b border-gold/30">
        <div className="max-w-7xl mx-auto">
          <div className="hidden sm:block">
            <Breadcrumb items={pageTitle === 'All Sarees' ? [{ label: 'All Sarees' }] : [{ label: 'Shop', link: '/shop' }, { label: pageTitle }]} light={true} />
          </div>
          <div className="flex items-baseline justify-between gap-2 sm:mt-1">
            <h1 className="font-serif text-base sm:text-2xl lg:text-3xl font-bold text-white leading-tight truncate">
              {pageTitle}
            </h1>
            <span className="text-[11px] sm:text-xs font-medium text-gold-light whitespace-nowrap shrink-0">
              {totalProducts} {totalProducts === 1 ? 'saree' : 'sarees'}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-2.5 sm:px-5 lg:px-6 pt-2.5 sm:pt-4 min-w-0">
        {matchedCategory && matchedSubcategories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2.5 mb-2.5 border-b border-stone-200/80 no-scrollbar">
            <button
              type="button"
              onClick={() => handleFilterChange('subcategory', '')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition cursor-pointer ${
                !selectedSubcategory
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-stone-700 border-stone-300 hover:border-primary'
              }`}
            >
              All {matchedCategory.name}
            </button>
            {matchedSubcategories.map((sub) => (
              <button
                key={sub._id || sub.slug}
                type="button"
                onClick={() => handleFilterChange('subcategory', sub.slug)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition cursor-pointer ${
                  selectedSubcategory === sub.slug
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-primary'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}

        {/* Top Control Bar: Tight Single Row */}
        <div className="flex items-center justify-between gap-2 pb-2.5 sm:pb-3.5 border-b border-stone-200">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => (mobileDrawerOpen ? setMobileDrawerOpen(false) : openFilterDrawer())}
              className={`${isSplitOpen ? 'flex' : 'flex lg:hidden'} items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wide shadow-xs transition cursor-pointer shrink-0 border ${
                mobileDrawerOpen
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-primary border-gold/50 hover:bg-cream'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}</span>
            </button>
            <p className="hidden sm:block text-xs text-stone-600 font-medium whitespace-nowrap">
              Showing <span className="font-bold text-primary">{totalProducts}</span> {totalProducts === 1 ? 'saree' : 'sarees'}
            </p>
          </div>

          {/* Custom Brand-Matched Sort Dropdown */}
          <div className="flex items-center gap-1.5 shrink-0" ref={sortRef}>
            <label className="hidden sm:inline text-xs text-stone-500 whitespace-nowrap">Sort by:</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setSortOpen((prev) => !prev)}
                aria-expanded={sortOpen}
                aria-haspopup="listbox"
                className={`inline-flex items-center justify-between gap-2 text-[11px] sm:text-xs rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 font-semibold transition cursor-pointer border min-w-[116px] sm:min-w-[140px] ${
                  sortOpen
                    ? 'bg-cream border-primary text-primary shadow-xs'
                    : 'bg-white border-gold/50 text-brandText hover:border-gold hover:bg-cream/60'
                }`}
              >
                <span className="truncate">
                  {SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || 'Newest'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-gold-dark shrink-0 transition-transform duration-200 ${
                    sortOpen ? 'rotate-180 text-primary' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {sortOpen && (
                  <motion.ul
                    role="listbox"
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-[#FFFDF9] border border-gold/45 shadow-[0_14px_35px_rgba(66,16,30,0.18)] p-1 z-40 overflow-hidden"
                  >
                    {SORT_OPTIONS.map((opt) => {
                      const active = sortBy === opt.value;
                      return (
                        <li key={opt.value} role="option" aria-selected={active}>
                          <button
                            type="button"
                            onClick={() => handleSortSelect(opt.value)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition cursor-pointer text-left ${
                              active
                                ? 'bg-primary text-white'
                                : 'text-brandText hover:bg-cream hover:text-primary'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-gold-light shrink-0" />}
                          </button>
                        </li>
                      );
                    })}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Removable Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 pb-1">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => handleFilterChange(chip.key, '')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cream border border-gold/50 text-[10px] sm:text-[11px] font-bold text-primary whitespace-nowrap shrink-0 hover:bg-gold/20 transition cursor-pointer"
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            {activeChips.length > 1 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[10px] sm:text-[11px] font-semibold text-stone-500 hover:text-primary underline whitespace-nowrap px-1 cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>
        )}

        {/* Main Content Layout */}
        <div className={`grid grid-cols-1 ${isSplitOpen ? '' : 'lg:grid-cols-4'} gap-4 lg:gap-8 pt-3 sm:pt-5 min-w-0`}>
          {/* Desktop Filter Sidebar (Auto-collapses to Drawer when Left Panel is open) */}
          {!isSplitOpen && (
            <div className="hidden lg:block lg:col-span-1 min-w-0">
              <ProductFilters
                categories={categories}
                filterOptions={filterOptions}
                selectedFilters={{
                  category: selectedCategory,
                  fabric: selectedFabric,
                  color: selectedColor,
                  occasion: selectedOccasion,
                  minPrice,
                  maxPrice,
                }}
                onFilterChange={handleFilterChange}
                onResetFilters={handleResetFilters}
              />
            </div>
          )}

          {/* Product Grid Area */}
          <div className={`${isSplitOpen ? 'col-span-1' : 'lg:col-span-3'} space-y-8 min-w-0`}>
            {fetchError && products.length === 0 && !loading ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 sm:p-12 text-center shadow-sm max-w-lg mx-auto my-6">
                <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <h3 className="font-serif text-lg font-bold text-stone-800 mb-1">
                  Connecting to Saree Vault...
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto mb-5">
                  The live cloud backend or database is initializing. Please click below to refresh and load sarees.
                </p>
                <button
                  onClick={fetchProducts}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-secondary text-white rounded-lg text-xs font-bold transition shadow-md"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Sarees
                </button>
              </div>
            ) : (
              <ProductGrid
                products={products}
                loading={loading}
                emptyTitle="No Sarees Match Your Filters"
                emptyDescription="Try clearing some filter options or selecting another category."
              />
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center space-x-2 pt-8 border-t border-stone-200">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="p-2 rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-gold hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed transition"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {[...Array(totalPages)].map((_, idx) => {
                  const pageNum = idx + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-9 h-9 rounded-lg text-xs font-semibold transition ${
                        page === pageNum
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-white border border-stone-300 text-stone-700 hover:border-gold hover:text-primary'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="p-2 rounded-lg border border-stone-300 bg-white text-stone-600 hover:border-gold hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed transition"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Smooth Left-Side Filters Drawer (Starts strictly below Header — never covers logo/top bar) */}
      {createPortal(
        <AnimatePresence>
          {mobileDrawerOpen && (
            <div
              className={`fixed inset-x-0 bottom-0 z-[9990] flex justify-start ${isSplitOpen ? '' : 'lg:hidden'}`}
              style={{ top: `${headerBottom}px` }}
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 bg-black/40"
                onClick={() => setMobileDrawerOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-[280px] max-w-[82vw] h-full bg-[#FFFDF9] border-r border-gold/40 shadow-[12px_0_40px_rgba(66,16,30,0.22)] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex-1 overflow-y-auto no-scrollbar pb-4">
                  <ProductFilters
                    categories={categories}
                    filterOptions={filterOptions}
                    selectedFilters={{
                      category: selectedCategory,
                      fabric: selectedFabric,
                      color: selectedColor,
                      occasion: selectedOccasion,
                      minPrice,
                      maxPrice,
                    }}
                    onFilterChange={handleFilterChange}
                    onResetFilters={handleResetFilters}
                    isMobileDrawer={true}
                    onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
                  />
                </div>
                <div className="shrink-0 p-3 border-t border-gold/30 bg-[#FFFDF9] pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-light text-white text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer active:scale-98 transition"
                  >
                    Show {totalProducts} {totalProducts === 1 ? 'Saree' : 'Sarees'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

export default Shop;
