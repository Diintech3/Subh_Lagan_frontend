import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  RotateCcw,
  ShoppingBag,
  ImagePlus,
  Camera,
  Sparkles,
  Shirt,
  Coins,
  LogIn,
  PlusCircle,
  Minus,
  Plus,
  ArrowLeft,
} from 'lucide-react';
import { useTryOn } from '../../context/TryOnContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { tryOnApi, productApi } from '../../services/api.js';
import { formatPrice } from '../../utils/formatters.js';
import { openCashfreeCheckout } from '../../utils/cashfreeCheckout.js';
import { sareeLooks } from '../../data/curatedSarees.js';
import toast from 'react-hot-toast';

const FittingRoomPanel = () => {
  const {
    isOpen,
    panelMode,
    switchToTryOn,
    switchToProduct,
    closeTryOn,
    selectedProduct,
    setSelectedProduct,
    handleStartOver: contextStartOver,
    customUserPhoto,
    setCustomUserPhoto,
    isProcessing,
    setIsProcessing,
    processingStep,
    setProcessingStep,
  } = useTryOn();

  const { addToCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  const uploadedFileRef = useRef(null);
  const tryOnScrollRef = useRef(null);
  const quickViewScrollRef = useRef(null);
  const [isDraped, setIsDraped] = useState(false);
  const [generatedResultUrl, setGeneratedResultUrl] = useState(null);
  const [showSareePicker, setShowSareePicker] = useState(false);
  const [tryOnCredits, setTryOnCredits] = useState(null);
  const [creditPriceInr, setCreditPriceInr] = useState(5);
  const [cashfreeConfigured, setCashfreeConfigured] = useState(false);
  const [cashfreeEnv, setCashfreeEnv] = useState('sandbox');
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [topupLoading, setTopupLoading] = useState(false);
  const [productQty, setProductQty] = useState(1);
  const [catalogSarees, setCatalogSarees] = useState([]);
  const [headerBottom, setHeaderBottom] = useState(56);
  const [isMobileView, setIsMobileView] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  // Track mobile viewport & live header bottom (no body overflow lock so sticky header never jumps)
  useEffect(() => {
    const updateLayout = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobileView(mobile);
      if (mobile) {
        const headerEl = document.querySelector('header');
        if (headerEl) {
          setHeaderBottom(Math.max(0, Math.round(headerEl.getBoundingClientRect().bottom)));
        }
      }
    };
    if (isOpen) updateLayout();
    window.addEventListener('resize', updateLayout);
    window.addEventListener('scroll', updateLayout, { passive: true });
    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('scroll', updateLayout);
    };
  }, [isOpen]);

  // Load user's live Try-On credit balance when Fitting Room opens
  useEffect(() => {
    if (!isOpen || !isAuthenticated) {
      if (!isAuthenticated) setTryOnCredits(null);
      return;
    }
    let cancelled = false;
    tryOnApi
      .getBalance()
      .then((res) => {
        if (!cancelled && res?.success) {
          setTryOnCredits(res.tryOnCredits);
          if (res.creditPriceInr) setCreditPriceInr(res.creditPriceInr);
          setCashfreeConfigured(Boolean(res.cashfreeConfigured));
          if (res.cashfreeEnv) setCashfreeEnv(res.cashfreeEnv);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, isAuthenticated, user?._id]);

  // Initialize selected product if none was pre-selected
  useEffect(() => {
    if (isOpen && !selectedProduct && sareeLooks.length > 0) {
      const first = sareeLooks[0];
      const main = first.items?.find((it) => it.isMain) || first.items?.[0];
      setSelectedProduct({
        _id: main?.id || `look-${first.id}`,
        name: main?.name || first.lookTitle,
        fabric: first.tagline?.split('•')[0]?.trim() || 'Pure Katan Silk',
        price: main?.price || 19999,
        originalPrice: main?.originalPrice || 24999,
        image: main?.image || first.cropImage,
        drapedPreview: first.modelImage,
        slug: first.sareeSlug || '',
      });
    }
  }, [isOpen, selectedProduct, setSelectedProduct]);

  // Reset draped preview whenever user switches saree from right-side storefront
  useEffect(() => {
    setGeneratedResultUrl(null);
    setIsDraped(false);
    setProductQty(1);
  }, [selectedProduct?._id, selectedProduct?.name]);

  // Load full catalog once per open session so suggestions can be grouped by category
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const getCuratedFallback = () =>
      sareeLooks.map((look) => {
        const main = look.items?.find((it) => it.isMain) || look.items?.[0];
        return {
          _id: main?.id || `look-${look.id}`,
          name: main?.name || look.lookTitle,
          fabric: look.tagline?.split('•')[0]?.trim() || 'Pure Katan Silk',
          categoryName: look.tagline?.split('•')[0]?.trim() || 'Curated Sarees',
          categoryId: '',
          price: main?.price || 19999,
          originalPrice: main?.originalPrice || 24999,
          image: main?.image || look.cropImage,
          drapedPreview: look.modelImage,
          slug: look.sareeSlug || '',
        };
      });

    const loadCatalog = async () => {
      try {
        const res = await productApi.getProducts({ limit: 60 });
        if (!cancelled && res?.success && Array.isArray(res.products) && res.products.length > 0) {
          const mapped = res.products.map((p) => ({
            _id: p._id,
            name: p.name,
            fabric: p.fabric || p.category?.name || 'Pure Silk',
            categoryName: p.category?.name || 'Other Sarees',
            categoryId: p.category?._id || (typeof p.category === 'string' ? p.category : ''),
            price: p.discountPrice || p.price,
            originalPrice: p.discountPrice ? p.price : Math.round(p.price * 1.25),
            image: p.images?.[0] || '/models/model-1-crop.png',
            drapedPreview: p.images?.[0] || '/models/model-1.png',
            slug: p.slug,
          }));
          setCatalogSarees(mapped);
          return;
        }
      } catch {
        // Fallback to curated sarees
      }
      if (!cancelled) {
        setCatalogSarees(getCuratedFallback());
      }
    };

    loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Group catalog sarees by category: matching category FIRST, then each other category below
  const categoryGroups = useMemo(() => {
    if (!catalogSarees.length) return [];

    const groupMap = new Map();
    const seenIds = new Set();

    for (const item of catalogSarees) {
      const uniqueKey = item._id || item.slug || item.name;
      if (seenIds.has(uniqueKey)) continue;
      seenIds.add(uniqueKey);

      const label = (item.categoryName || 'Other Sarees').trim();
      if (!groupMap.has(label)) {
        groupMap.set(label, {
          name: label,
          categoryId: item.categoryId || '',
          items: [],
        });
      }
      groupMap.get(label).items.push(item);
    }

    const selId = selectedProduct?._id;
    const selSlug = selectedProduct?.slug;
    const selCatId = selectedProduct?.categoryId;
    const selCatName = (selectedProduct?.categoryName || '').trim().toLowerCase();
    const selText = `${selectedProduct?.categoryName || ''} ${selectedProduct?.fabric || ''} ${selectedProduct?.name || ''}`.toLowerCase();

    const groups = Array.from(groupMap.values());

    let matchIdx = -1;
    if (selCatId) {
      matchIdx = groups.findIndex((g) => g.categoryId && g.categoryId === selCatId);
    }
    if (matchIdx === -1 && selCatName) {
      matchIdx = groups.findIndex((g) => g.name.toLowerCase() === selCatName);
    }
    if (matchIdx === -1 && (selId || selSlug)) {
      matchIdx = groups.findIndex((g) =>
        g.items.some((it) => (selId && it._id === selId) || (selSlug && it.slug === selSlug))
      );
    }
    if (matchIdx === -1 && selText.trim()) {
      matchIdx = groups.findIndex((g) => {
        const gName = g.name.toLowerCase();
        return gName.length > 2 && selText.includes(gName);
      });
    }

    return groups
      .map((g, idx) => ({
        ...g,
        isCurrentCategory: idx === matchIdx,
      }))
      .sort((a, b) => Number(b.isCurrentCategory) - Number(a.isCurrentCategory));
  }, [
    catalogSarees,
    selectedProduct?._id,
    selectedProduct?.slug,
    selectedProduct?.categoryId,
    selectedProduct?.categoryName,
    selectedProduct?.fabric,
    selectedProduct?.name,
  ]);

  const scrollPanelToTop = () => {
    const target = panelMode === 'product' ? quickViewScrollRef.current : tryOnScrollRef.current;
    if (target && typeof target.scrollTo === 'function') {
      target.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSwitchDress = (item) => {
    setSelectedProduct(item);
    setGeneratedResultUrl(null);
    setIsDraped(false);
    requestAnimationFrame(() => {
      scrollPanelToTop();
    });
  };

  // Do NOT set body.overflow='hidden' on mobile — that breaks sticky <header> on scrolled pages!
  if (!isOpen) return null;

  // Active product to display
  const activeProduct = selectedProduct || {
    _id: 'saree-1',
    name: sareeLooks[0]?.items?.[0]?.name || 'Royal Crimson Banarasi Katan Silk Saree',
    fabric: 'Pure Katan Silk',
    price: sareeLooks[0]?.items?.[0]?.price || 19999,
    originalPrice: sareeLooks[0]?.items?.[0]?.originalPrice || 24999,
    image: sareeLooks[0]?.cropImage || '/models/model-1-crop.png',
    drapedPreview: sareeLooks[0]?.modelImage || '/models/model-1.png',
    slug: sareeLooks[0]?.sareeSlug || '',
  };

  // Handle Photo Upload directly from Gallery / Files
  const handleGalleryUpload = (e) => {
    e.stopPropagation();
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    // Reset input value so selecting the same file later still fires onChange
    const inputElement = e.target;

    // Check if valid image by type or extension (supports Android content URIs & iOS HEIC)
    const isImage =
      (file.type && file.type.startsWith('image/')) ||
      /\.(jpe?g|png|webp|gif|bmp|heic|heif|jfif|svg)$/i.test(file.name || '') ||
      !file.type; // Some mobile galleries pass empty MIME type

    if (!isImage) {
      toast.error('Please select an image file from your gallery');
      if (inputElement) inputElement.value = '';
      return;
    }

    uploadedFileRef.current = file;
    setGeneratedResultUrl(null);

    // 1. Instant display with Object URL (0ms, synchronous, zero memory overhead)
    try {
      const instantUrl = URL.createObjectURL(file);
      setCustomUserPhoto(instantUrl);
      setIsDraped(false);
      toast.success('Photo loaded! Tap "Generate" to drape saree ✨', {
        id: 'tryon-upload',
        duration: 3500,
      });
    } catch (err) {
      console.warn('URL.createObjectURL failed, falling back to FileReader:', err);
    }

    // 2. Also read via FileReader so the image persists as base64 data URL
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (result) {
        setCustomUserPhoto(result);
        setIsDraped(false);
      }
    };
    reader.onerror = (err) => {
      console.warn('FileReader error:', err);
    };

    try {
      reader.readAsDataURL(file);
    } catch (readErr) {
      console.warn('readAsDataURL threw:', readErr);
    }

    if (inputElement) {
      inputElement.value = '';
    }
  };

  // Select saree from curated list
  const handleSelectSaree = (look) => {
    const main = look.items?.find((it) => it.isMain) || look.items?.[0];
    setSelectedProduct({
      _id: main?.id || `look-${look.id}`,
      name: main?.name || look.lookTitle,
      fabric: look.tagline?.split('•')[0]?.trim() || 'Pure Katan Silk',
      price: main?.price || 19999,
      originalPrice: main?.originalPrice || 24999,
      image: main?.image || look.cropImage,
      drapedPreview: look.modelImage,
      slug: look.sareeSlug || '',
    });
    setGeneratedResultUrl(null);
    setIsDraped(false);
    setShowSareePicker(false);
    requestAnimationFrame(() => {
      scrollPanelToTop();
    });
    toast.success(`Selected "${main?.name || look.lookTitle}"! ✨`);
  };

  // Upload a custom saree image from gallery
  const handleCustomSareeUpload = (e) => {
    e.stopPropagation();
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    const isImage =
      (file.type && file.type.startsWith('image/')) ||
      /\.(jpe?g|png|webp|gif|bmp|heic|heif|jfif|svg)$/i.test(file.name || '') ||
      !file.type;

    if (!isImage) {
      toast.error('Please select an image file');
      return;
    }

    try {
      const objectUrl = URL.createObjectURL(file);
      setSelectedProduct({
        _id: 'custom-saree-' + Date.now(),
        name: file.name ? file.name.replace(/\.[^/.]+$/, '') : 'Custom Saree',
        fabric: 'Handcrafted Silk',
        price: 19999,
        originalPrice: 24999,
        image: objectUrl,
        drapedPreview: objectUrl,
        slug: '',
      });
      setIsDraped(false);
      setShowSareePicker(false);
      requestAnimationFrame(() => {
        scrollPanelToTop();
      });
      toast.success('Saree image updated! Tap Generate to drape ✨');
    } catch (err) {
      console.warn('Error loading custom saree:', err);
    }
  };

  const handleStartOver = () => {
    uploadedFileRef.current = null;
    setGeneratedResultUrl(null);
    setIsDraped(false);
    contextStartOver();
  };

  // Convert data URL / object URL to Blob if user photo was already loaded in context
  const getPhotoBlob = async () => {
    if (uploadedFileRef.current) return uploadedFileRef.current;
    if (!customUserPhoto) return null;
    const res = await fetch(customUserPhoto);
    return await res.blob();
  };

  // 1. "Generate" Action: Login check -> Gemini Human Check -> FitRoom AI Try-On -> Credit Deduction
  const handleGenerate = async () => {
    if (!isAuthenticated) {
      toast('Please login first to claim your 5 Free Virtual Trials!', { icon: '🔐' });
      closeTryOn();
      navigate('/login');
      return;
    }

    if (tryOnCredits !== null && tryOnCredits < 1) {
      setShowTopupModal(true);
      return;
    }

    if (!customUserPhoto) {
      toast('Please upload your photo first to generate trial!', {
        icon: '📸',
      });
      fileInputRef.current?.click();
      return;
    }

    setIsProcessing(true);
    setProcessingStep('Verifying person & generating AI outfit fit (10–25s)...');

    try {
      const photoBlob = await getPhotoBlob();
      const formData = new FormData();
      formData.append('image', photoBlob, uploadedFileRef.current?.name || 'user-photo.jpg');
      formData.append('productName', activeProduct?.name || 'Saree Virtual Trial');
      formData.append('productId', activeProduct?._id || '');
      formData.append('productSlug', activeProduct?.slug || '');
      formData.append('fabric', activeProduct?.fabric || 'Pure Silk');
      formData.append('price', String(activeProduct?.price || 0));
      formData.append('originalPrice', String(activeProduct?.originalPrice || activeProduct?.price || 0));
      formData.append('clothType', 'full_set');

      const sareeSrc = activeProduct?.image || activeProduct?.drapedPreview || '';
      if (sareeSrc.startsWith('http://') || sareeSrc.startsWith('https://')) {
        formData.append('clothImageUrl', sareeSrc);
      } else if (sareeSrc) {
        const clothRes = await fetch(sareeSrc);
        const clothBlob = await clothRes.blob();
        formData.append('clothImage', clothBlob, 'saree.png');
      }

      const res = await tryOnApi.generate(formData);
      if (typeof res?.tryOnCredits === 'number') {
        setTryOnCredits(res.tryOnCredits);
      }

      if (res?.resultImageUrl) {
        setGeneratedResultUrl(res.resultImageUrl);
      }

      setIsProcessing(false);
      setIsDraped(true);
      window.dispatchEvent(new CustomEvent('sls:looks-updated'));
      toast.success(
        `Saved to Your Dresses! (${res?.tryOnCredits ?? ''} credits left)`,
        { id: 'generate-success', duration: 3500 }
      );
    } catch (err) {
      setIsProcessing(false);
      const msg = err?.message || 'Could not generate virtual trial';
      const lowerMsg = msg.toLowerCase();
      if (
        lowerMsg.includes('free trial credits are over') ||
        lowerMsg.includes('add credits to continue')
      ) {
        setTryOnCredits(0);
        setShowTopupModal(true);
      }
      toast.error(msg, { id: 'generate-error', duration: 4500 });
    }
  };

  // Recharge credits via Cashfree Sandbox/Live PG (falls back cleanly if keys not configured yet)
  const handleRechargePack = async (creditsCount) => {
    try {
      setTopupLoading(true);
      if (cashfreeConfigured) {
        const orderRes = await tryOnApi.createCashfreeOrder(creditsCount);
        if (orderRes?.paymentSessionId) {
          await openCashfreeCheckout({
            paymentSessionId: orderRes.paymentSessionId,
            mode: orderRes.mode || cashfreeEnv,
          });
          const verifyRes = await tryOnApi.verifyCashfreeOrder(orderRes.orderId);
          if (verifyRes?.success) {
            setTryOnCredits(verifyRes.tryOnCredits);
            setShowTopupModal(false);
            toast.success(verifyRes.message || `+${creditsCount} credits added!`);
            return;
          }
        }
      }
      const res = await tryOnApi.topupTest(creditsCount);
      if (res?.success) {
        setTryOnCredits(res.tryOnCredits);
        setShowTopupModal(false);
        toast.success(`+${creditsCount} Test Credits added! Balance: ${res.tryOnCredits}`);
      }
    } catch (err) {
      toast.error(err?.message || 'Could not complete credit recharge');
    } finally {
      setTopupLoading(false);
    }
  };

  // 2. "Buy" Action: Adds to Cart and Navigates to Checkout
  const handleBuy = () => {
    if (!activeProduct) {
      toast.error('Please select a saree to buy');
      return;
    }

    addToCart(
      {
        _id: activeProduct._id,
        name: `${activeProduct.name} (Virtual Fitting)`,
        price: activeProduct.originalPrice || activeProduct.price,
        discountPrice: activeProduct.price,
        images: [activeProduct.image || activeProduct.drapedPreview],
        fabric: activeProduct.fabric || 'Pure Handloom Silk',
        color: 'Royal Festive',
      },
      1
    );

    toast.success(`"${activeProduct.name}" added! Opening checkout...`, {
      icon: '🛍️',
    });

    closeTryOn();
    navigate('/checkout');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fitting Room"
      style={isMobileView ? { top: `${headerBottom}px` } : undefined}
      onClick={() => {
        if (isMobileView) closeTryOn();
      }}
      className="fixed inset-x-0 bottom-0 z-[9990] bg-[#FFFDF9] md:bg-black/45 md:backdrop-blur-xs lg:static lg:inset-auto lg:z-auto lg:w-[340px] xl:w-[370px] lg:h-full lg:bg-[#FFFDF9] lg:backdrop-blur-none lg:border-r lg:border-gold/30 lg:p-0 text-brandText flex flex-col md:items-center md:justify-start md:p-4 lg:items-stretch lg:justify-start overflow-hidden shrink-0 animate-fadeIn"
    >
      {/* Full-Height Below-Header Panel on Mobile, Clean Card on Tablet, Fixed Left Panel on Desktop */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full md:max-w-md lg:max-w-none lg:h-full bg-[#FFFDF9] rounded-none md:rounded-2xl lg:rounded-none md:border md:border-gold/35 lg:border-0 md:shadow-luxury-hover lg:shadow-none flex flex-col overflow-hidden"
      >
        {/* Native Hidden File Input */}
        <input
          id="fitting-room-file-input"
          type="file"
          ref={fileInputRef}
          onChange={handleGalleryUpload}
          onClick={(e) => e.stopPropagation()}
          accept="image/*"
          className="sr-only"
        />
        {/* Slim Normal Sub-Header (Light Cream — never competes with Main Site Header) */}
        <header className="shrink-0 z-30 w-full bg-cream border-b border-gold/30 px-3.5 py-2 flex items-center justify-between gap-2">
          <h3 className="font-serif text-sm font-bold text-primary tracking-tight truncate">
            {panelMode === 'product' ? 'Quick View' : 'Try-On'}
          </h3>

          <div className="flex items-center gap-1.5 shrink-0">
            {panelMode === 'tryon' && isAuthenticated && (
              <button
                type="button"
                onClick={() => setShowTopupModal(true)}
                className="px-2 py-0.5 rounded-full bg-white hover:bg-gold/15 border border-gold/50 text-primary text-[10px] font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                title="Add Credits"
              >
                <Coins className="w-3 h-3 text-gold-dark shrink-0" />
                <span>{tryOnCredits !== null ? `${tryOnCredits} Credits` : '...'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={closeTryOn}
              className="p-1 rounded-full text-stone-500 hover:text-primary hover:bg-gold/15 transition active:scale-95 cursor-pointer"
              title="Close"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ========================================================= */}
        {/* MODE A: FIXED TOP CARD + SCROLLABLE SAME CATEGORY SAREES  */}
        {/* ========================================================= */}
        {panelMode === 'product' ? (
          <main className="flex-1 min-h-0 flex flex-col bg-[#FFFDF9] overflow-hidden">
            {/* Top: Fixed Selected Saree Card */}
            <div className="shrink-0 p-3.5 pb-3 border-b border-gold/25 bg-cream/60">
              <div className="rounded-2xl border border-gold/35 bg-white p-3 space-y-3 shadow-sm">
                <div className="flex gap-3">
                  <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl overflow-hidden bg-cream border border-gold/30 shrink-0">
                    <img
                      src={activeProduct?.image || activeProduct?.drapedPreview}
                      alt={activeProduct?.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full mb-1">
                        {activeProduct?.categoryName || activeProduct?.fabric || 'Pure Silk'}
                      </span>
                      <h4 className="font-serif text-sm sm:text-base font-bold text-brandText leading-snug line-clamp-2">
                        {activeProduct?.name}
                      </h4>
                      <p className="text-[11px] text-brandText-light truncate mt-0.5">
                        {activeProduct?.fabric || 'Pure Handloom Silk'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <div className="min-w-0">
                        <span className="text-base sm:text-lg font-extrabold text-primary">
                          {formatPrice(activeProduct?.price)}
                        </span>
                        {activeProduct?.originalPrice > activeProduct?.price && (
                          <span className="text-[11px] text-stone-400 line-through ml-1.5">
                            {formatPrice(activeProduct.originalPrice)}
                          </span>
                        )}
                      </div>

                      <div className="inline-flex items-center rounded-lg border border-gold/40 bg-cream shrink-0">
                        <button
                          type="button"
                          onClick={() => setProductQty((q) => Math.max(1, q - 1))}
                          className="p-1.5 text-brandText-muted hover:text-primary cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-bold text-brandText">{productQty}</span>
                        <button
                          type="button"
                          onClick={() => setProductQty((q) => q + 1)}
                          className="p-1.5 text-brandText-muted hover:text-primary cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={switchToTryOn}
                    className="py-2.5 px-2.5 rounded-xl bg-gradient-to-r from-[#C6A15B] to-[#9E7E3C] hover:from-[#b5914d] hover:to-[#8c6e32] text-white text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition whitespace-nowrap"
                  >
                    <Shirt className="w-3.5 h-3.5 shrink-0" />
                    <span>Virtual Trial</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(
                        {
                          _id: activeProduct._id,
                          name: activeProduct.name,
                          price: activeProduct.originalPrice || activeProduct.price,
                          discountPrice: activeProduct.price,
                          images: [activeProduct.image || activeProduct.drapedPreview],
                          fabric: activeProduct.fabric || 'Pure Silk',
                        },
                        productQty
                      );
                      closeTryOn();
                      navigate('/checkout');
                    }}
                    className="py-2.5 px-2.5 rounded-xl bg-primary hover:bg-primary-light text-white text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-gold-light shrink-0" />
                    <span>Order Now</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom: Smoothly Scrollable Category-Grouped Sarees */}
            <div className="flex-1 min-h-0 flex flex-col px-3.5 pt-3 pb-4 overflow-hidden">
              <div className="flex items-center justify-between shrink-0 px-0.5 mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary truncate pr-2">
                  Browse By Category
                </span>
                <span className="text-[10px] font-semibold text-gold-dark shrink-0">
                  Scroll • Tap
                </span>
              </div>

              <div ref={quickViewScrollRef} className="flex-1 min-h-0 overflow-y-auto pr-1 pb-2 space-y-4 scrollbar-thin">
                {categoryGroups.map((group) => (
                  <div key={group.name} className="space-y-2">
                    <div className="flex items-center justify-between px-0.5 border-b border-gold/25 pb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary truncate pr-2">
                        {group.name}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                          group.isCurrentCategory
                            ? 'bg-primary/10 text-primary border border-primary/20'
                            : 'bg-cream text-gold-dark border border-gold/30'
                        }`}
                      >
                        {group.isCurrentCategory ? `Same Category • ${group.items.length}` : group.items.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {group.items.map((item) => {
                        const isCurrent = item._id === activeProduct?._id;
                        return (
                          <button
                            key={item._id}
                            type="button"
                            onClick={() => handleSwitchDress(item)}
                            className={`p-2 rounded-xl border text-left flex flex-col transition cursor-pointer ${
                              isCurrent
                                ? 'bg-cream border-primary ring-1 ring-primary shadow-sm'
                                : 'bg-white border-stone-200 hover:border-gold hover:shadow-sm'
                            }`}
                          >
                            <div className="w-full aspect-[3/4] rounded-lg overflow-hidden bg-cream mb-1.5">
                              <img
                                src={item.image || item.drapedPreview}
                                alt={item.name}
                                className="w-full h-full object-cover object-top"
                                loading="lazy"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-brandText truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] font-extrabold text-primary mt-0.5">
                                {formatPrice(item.price)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </main>
        ) : (
        /* ========================================================= */
        /* MODE B: CLEAN EDGE-TO-EDGE AI FITTING ROOM (SCROLLABLE)   */
        /* ========================================================= */
        <main ref={tryOnScrollRef} className="flex-1 min-h-0 w-full px-3.5 py-3 flex flex-col gap-3 overflow-y-auto overscroll-contain no-scrollbar bg-[#FFFDF9] pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          
          {/* ========================================================= */}
          {/* UPPER SIDE: FULL-FIT UPLOAD BOX / EDGE-TO-EDGE PREVIEW    */}
          {/* ========================================================= */}
          <section aria-label="Upload User Photo" className="w-full shrink-0">
            {!customUserPhoto ? (
              <label
                htmlFor="fitting-room-file-input"
                className="w-full aspect-[4/5] max-h-[340px] mx-auto rounded-2xl border-2 border-dashed border-gold bg-cream hover:bg-cream-dark/60 transition-all duration-300 p-5 text-center cursor-pointer group shadow-xs flex flex-col items-center justify-center space-y-2.5"
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary-dark text-gold-light flex items-center justify-center shadow-md group-hover:scale-105 transition-transform border border-gold/40">
                  <ImagePlus className="w-7 h-7" />
                </div>

                <div>
                  <h4 className="font-serif text-base sm:text-lg font-bold text-primary">
                    Upload Photo
                  </h4>
                  <p className="text-[11px] text-brandText-muted font-medium mt-0.5">
                    Tap to choose from Gallery
                  </p>
                </div>
              </label>
            ) : (
              /* Full Edge-to-Edge Portrait Preview — Zero Blurred Side Bars */
              <div className="relative w-full aspect-[3/4] max-h-[360px] mx-auto rounded-2xl overflow-hidden bg-cream border border-gold/40 shadow-md">
                <img
                  src={isDraped ? (generatedResultUrl || activeProduct?.drapedPreview || customUserPhoto) : customUserPhoto}
                  alt="Try-On Preview"
                  onError={(e) => {
                    console.error('Image load error in preview:', e);
                  }}
                  className="w-full h-full object-cover object-center"
                />

                {/* Upper Left Status Badge */}
                <div className="absolute top-2.5 left-2.5 z-20 px-2.5 py-1 rounded-full bg-primary/90 backdrop-blur-xs text-[10px] font-bold text-white border border-gold/40 shadow-sm flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${isDraped ? 'bg-gold-light animate-pulse' : 'bg-emerald-400'}`} />
                  <span>{isDraped ? 'Saved to Your Dresses ✓' : 'Your Photo'}</span>
                </div>

                {/* Upper Right "Change" Button */}
                <label
                  htmlFor="fitting-room-file-input"
                  className="absolute top-2.5 right-2.5 z-20 py-1 px-2.5 rounded-full bg-white/95 hover:bg-white text-[10px] font-bold text-primary border border-gold/60 shadow-sm flex items-center gap-1 transition active:scale-95 cursor-pointer"
                  title="Change Photo"
                >
                  <Camera className="w-3.5 h-3.5 text-gold-dark" />
                  <span>Change</span>
                </label>

                {/* Processing Overlay when Generating */}
                {isProcessing && (
                  <div className="absolute inset-0 z-30 bg-primary-dark/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center text-white space-y-2 animate-fadeIn">
                    <div className="w-9 h-9 rounded-full border-3 border-gold-light border-t-transparent animate-spin"></div>
                    <p className="text-xs font-serif font-bold text-gold-light">
                      {processingStep || 'Draping Saree with AI...'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* ========================================================= */}
          {/* SELECTED SAREE CARD + GENERATE / BUY ACTIONS              */}
          {/* ========================================================= */}
          <section aria-label="Trial Actions" className="w-full shrink-0 space-y-2.5">
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-gold/35 shadow-xs">
              <div className="w-10 h-12 rounded-lg overflow-hidden bg-cream border border-gold/30 shrink-0">
                <img
                  src={activeProduct?.image || activeProduct?.drapedPreview}
                  alt={activeProduct?.name || 'Selected Saree'}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-serif text-xs font-bold text-brandText truncate">
                  {activeProduct?.name || 'Selected Saree'}
                </p>
                <p className="text-xs font-black text-primary mt-0.5">
                  {formatPrice(activeProduct?.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSareePicker(true)}
                className="py-1 px-2.5 rounded-lg bg-cream hover:bg-cream-dark text-[10px] font-bold text-primary border border-gold/50 shrink-0 flex items-center gap-1 transition active:scale-95 cursor-pointer"
                title="Upload or Pick Saree"
              >
                <Shirt className="w-3 h-3 text-gold-dark" />
                <span>Picker</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isProcessing}
                className="w-full py-2.5 px-2.5 rounded-xl bg-gradient-to-r from-[#C6A15B] to-[#9E7E3C] hover:from-[#b5914d] hover:to-[#8c6e32] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98 cursor-pointer disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap"
                title="Generate AI Virtual Trial"
              >
                <Sparkles className="w-3.5 h-3.5 flex-shrink-0 text-cream" />
                <span>{isProcessing ? 'Draping...' : isDraped ? 'Re-Drape' : 'Generate'}</span>
              </button>

              <button
                type="button"
                onClick={handleBuy}
                className="w-full py-2.5 px-2.5 rounded-xl bg-primary hover:bg-primary-light text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm border border-gold/40 transition active:scale-98 cursor-pointer whitespace-nowrap"
                title={`Buy ${activeProduct.name}`}
              >
                <ShoppingBag className="w-3.5 h-3.5 flex-shrink-0 text-gold-light" />
                <span className="truncate">Buy • {formatPrice(activeProduct.price)}</span>
              </button>
            </div>
          </section>

          {/* ========================================================= */}
          {/* SCROLLABLE CATEGORY-GROUPED SAREES TO TRY RIGHT BELOW     */}
          {/* ========================================================= */}
          {categoryGroups.length > 0 && (
            <section aria-label="More Sarees to Try" className="w-full pt-2.5 border-t border-gold/25 shrink-0 space-y-4">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  More Sarees to Try
                </span>
                <span className="text-[10px] font-medium text-gold-dark">
                  Tap to switch
                </span>
              </div>
              {categoryGroups.map((group) => (
                <div key={group.name} className="space-y-2">
                  <div className="flex items-center justify-between px-0.5 border-b border-gold/25 pb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary truncate pr-2">
                      {group.name}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                        group.isCurrentCategory
                          ? 'bg-primary/10 text-primary border border-primary/20'
                          : 'bg-cream text-gold-dark border border-gold/30'
                      }`}
                    >
                      {group.isCurrentCategory ? `Same Category • ${group.items.length}` : group.items.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {group.items.map((item) => {
                      const isCurrent = item._id === activeProduct?._id;
                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => handleSwitchDress(item)}
                          className={`p-1.5 rounded-xl border text-left flex flex-col transition cursor-pointer ${
                            isCurrent
                              ? 'bg-cream border-primary ring-1 ring-primary shadow-xs'
                              : 'bg-white border-stone-200 hover:border-gold'
                          }`}
                        >
                          <div className="w-full aspect-[3/4] rounded-lg overflow-hidden bg-cream mb-1">
                            <img
                              src={item.image || item.drapedPreview}
                              alt={item.name}
                              className="w-full h-full object-cover object-top"
                              loading="lazy"
                            />
                          </div>
                          <p className="text-[10px] font-bold text-brandText truncate">
                            {item.name}
                          </p>
                          <p className="text-[10px] font-extrabold text-primary">
                            {formatPrice(item.price)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          )}

        </main>
        )}
      </div>

      {/* ========================================================= */}
      {/* SAREE PICKER MODAL: SELECT OR UPLOAD ANY SAREE DESIGN     */}
      {/* ========================================================= */}
      {showSareePicker && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10000] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
          onClick={() => setShowSareePicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FFFDF9] border border-gold/35 rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Modal Header */}
            <div className="p-4 border-b border-gold/35 flex items-center justify-between bg-primary text-white">
              <div className="flex items-center gap-2">
                <Shirt className="w-5 h-5 text-gold-light" />
                <div>
                  <h4 className="font-serif text-base sm:text-lg font-bold text-white leading-tight">
                    Change Saree Design
                  </h4>
                  <p className="text-[11px] text-cream-dark/85">
                    Pick from collection or upload custom saree
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSareePicker(false)}
                className="p-1.5 rounded-full text-gold-light hover:text-white hover:bg-white/10 transition active:scale-95 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scroll Content */}
            <div className="p-4 overflow-y-auto space-y-3.5 max-h-[65vh]">
              {/* Option 1: Upload Custom Saree from Gallery */}
              <label
                htmlFor="custom-saree-upload-input"
                className="w-full p-3.5 rounded-2xl border-2 border-dashed border-gold bg-cream hover:bg-cream-dark/60 transition flex items-center gap-3.5 cursor-pointer group active:scale-98"
              >
                <div className="w-12 h-12 rounded-full bg-primary text-gold-light flex items-center justify-center shadow-md flex-shrink-0 group-hover:scale-105 transition-transform">
                  <ImagePlus className="w-6 h-6" />
                </div>
                <div className="min-w-0 text-left">
                  <p className="text-xs sm:text-sm font-bold text-primary">
                    Upload Saree Photo from Gallery
                  </p>
                  <p className="text-[10px] sm:text-xs text-brandText-muted mt-0.5">
                    Tap to upload any saree image to drape
                  </p>
                </div>
              </label>
              <input
                id="custom-saree-upload-input"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleCustomSareeUpload}
                onClick={(e) => e.stopPropagation()}
              />

              {/* Option 2: Curated Sarees List */}
              <div className="pt-1">
                <p className="text-[11px] uppercase tracking-wider font-bold text-primary mb-2 px-1">
                  Royal Curated Sarees ({sareeLooks.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                  {sareeLooks.map((look) => {
                    const main = look.items?.find((it) => it.isMain) || look.items?.[0];
                    const isSelected =
                      activeProduct?._id === main?.id ||
                      activeProduct?.name === main?.name ||
                      activeProduct?.image === (main?.image || look.cropImage);

                    return (
                      <button
                        key={look.id}
                        type="button"
                        onClick={() => handleSelectSaree(look)}
                        className={`p-2 rounded-2xl border text-left flex items-center gap-2.5 transition active:scale-98 cursor-pointer ${
                          isSelected
                            ? 'bg-cream border-primary shadow-sm ring-1 ring-primary'
                            : 'bg-white border-stone-200 hover:border-gold'
                        }`}
                      >
                        <div className="w-12 h-14 rounded-xl overflow-hidden bg-cream flex-shrink-0 border border-gold/25">
                          <img
                            src={main?.image || look.cropImage}
                            alt={main?.name || look.lookTitle}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-serif font-bold text-brandText truncate">
                            {main?.name || look.lookTitle}
                          </p>
                          <p className="text-[11px] text-primary font-bold mt-0.5">
                            {formatPrice(main?.price || 19999)}
                          </p>
                          {isSelected && (
                            <span className="text-[9px] font-bold text-emerald-700 flex items-center gap-0.5 mt-0.5">
                              ✓ Selected
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* ADD CREDITS MODAL (TEST MODE - FREE TOP-UP)               */}
      {/* ========================================================= */}
      {showTopupModal && (
        <div
          className="fixed inset-0 lg:left-[340px] xl:left-[370px] z-[10002] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowTopupModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#FFFDF9] border border-gold/40 rounded-3xl p-5 sm:p-6 shadow-2xl text-brandText space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gold/30 pb-3">
              <div>
                <h4 className="font-serif text-lg font-bold text-primary flex items-center gap-2">
                  <Coins className="w-5 h-5 text-gold-dark" />
                  <span>Add Try-On Credits</span>
                </h4>
                <p className="text-[11px] text-brandText-muted mt-0.5">
                  {cashfreeConfigured
                    ? `Cashfree ${cashfreeEnv === 'production' ? 'Live' : 'Sandbox'} • ₹${creditPriceInr}/credit`
                    : `Cashfree Sandbox ready (add keys in backend/.env) • ₹0 Test fallback active`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTopupModal(false)}
                className="p-1.5 rounded-full text-stone-500 hover:text-primary hover:bg-cream cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-cream border border-gold/35 flex items-center justify-between text-xs">
              <span className="text-brandText-muted font-medium">Your Current Balance</span>
              <span className="font-bold text-primary text-sm">
                {tryOnCredits ?? 0} Credits
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[5, 10, 20].map((pack) => (
                <button
                  key={pack}
                  type="button"
                  disabled={topupLoading}
                  onClick={() => handleRechargePack(pack)}
                  className="p-3 rounded-2xl bg-white hover:bg-cream border border-stone-200 hover:border-gold transition text-center space-y-1 cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  <div className="font-serif text-xl font-bold text-primary">+{pack}</div>
                  <div className="text-[10px] text-brandText-light">Credits</div>
                  <div className="text-[10px] font-bold text-emerald-700">
                    {cashfreeConfigured ? `₹${pack * creditPriceInr}` : `FREE (₹${pack * creditPriceInr} Test)`}
                  </div>
                </button>
              ))}
            </div>

            <p className="text-[11px] text-brandText-light text-center">
              Every new user gets 5 free joining bonus credits. In Test Mode, top-up packs add credits instantly at ₹0.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FittingRoomPanel;
