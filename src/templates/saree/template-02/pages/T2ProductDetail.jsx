import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Heart,
  Minus,
  Plus,
  Shirt,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  Send,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
} from 'lucide-react';
import { productApi, reviewApi } from '../../../../services/api.js';
import { useCart } from '../../../../context/CartContext.jsx';
import { useWishlist } from '../../../../context/WishlistContext.jsx';
import { useAuth } from '../../../../context/AuthContext.jsx';
import { useTryOn } from '../../../../context/TryOnContext.jsx';
import { useStore } from '../../../../context/StoreContext.jsx';
import { formatPrice, calculateDiscount } from '../../../../utils/formatters.js';
import T2EditorialCarousel from '../components/T2EditorialCarousel.jsx';
import { getT2Link } from '../utils/t2Links.js';
import toast from 'react-hot-toast';

const T2ProductDetail = () => {
  const { identifier } = useParams();
  const navigate = useNavigate();
  const { store, isBoutiqueStore, isSareeStore } = useStore();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { tryOnProduct } = useTryOn();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const mobileSliderRef = useRef(null);
  const lightboxSliderRef = useRef(null);
  const lastTapRef = useRef(0);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const isTouchingRef = useRef(false);

  const imageCount =
    Array.isArray(product?.images) && product.images.length > 0 ? product.images.length : 1;

  const linkTo = (path) => getT2Link(store, isBoutiqueStore, path);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await productApi.getProduct(identifier);
        if (!active) return;
        if (res?.success && res.product) {
          setProduct(res.product);
          setSelectedImage(0);
          setQuantity(1);
          setLightboxOpen(false);
          const [relRes, revRes] = await Promise.all([
            productApi.getRelated(res.product._id).catch(() => ({ success: false })),
            reviewApi.getProductReviews(res.product._id).catch(() => ({ success: false })),
          ]);
          if (active) {
            if (relRes?.success) setRelated(relRes.products || []);
            if (revRes?.success) setReviews(revRes.reviews || []);
          }
        }
      } catch (err) {
        console.error('[T2ProductDetail] Error:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [identifier]);

  // Close zoom lightbox on Escape & lock scroll
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen]);

  // 3-second auto-slide across product images (pauses while swiping or in fullscreen)
  useEffect(() => {
    if (loading || !product || imageCount <= 1 || lightboxOpen) return;
    const timer = setInterval(() => {
      if (isTouchingRef.current) return;
      setSelectedImage((prev) => {
        const next = (prev + 1) % imageCount;
        const el = mobileSliderRef.current;
        if (el && el.clientWidth > 0) {
          el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
        }
        return next;
      });
    }, 3000);
    return () => clearInterval(timer);
  }, [loading, product, imageCount, lightboxOpen]);

  // Align fullscreen lightbox slider to currently selected image when opened
  useEffect(() => {
    if (!lightboxOpen) return;
    const el = lightboxSliderRef.current;
    if (el && el.clientWidth > 0) {
      el.scrollTo({ left: selectedImage * el.clientWidth, behavior: 'instant' });
    }
  }, [lightboxOpen]);

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-6 h-[400px] sm:h-[480px] lg:h-[560px] bg-[#F5F2EC] animate-pulse" />
        <div className="lg:col-span-6 space-y-4 pt-2">
          <div className="h-4 bg-[#F5F2EC] w-1/4 animate-pulse" />
          <div className="h-9 bg-[#F5F2EC] w-3/4 animate-pulse" />
          <div className="h-6 bg-[#F5F2EC] w-1/3 animate-pulse" />
          <div className="h-24 bg-[#F5F2EC] w-full animate-pulse" />
          <div className="h-12 bg-[#F5F2EC] w-full animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="py-24 text-center space-y-4 px-5">
        <h1 className="t2-heading text-[26px]">Piece Not Found</h1>
        <Link to={linkTo('/shop')} className="t2-btn-primary inline-block px-7 py-3">
          Return to Collections
        </Link>
      </div>
    );
  }

  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : ['https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80'];
  const inWishlist = isInWishlist(product._id);
  const effectivePrice = product.discountPrice || product.price;
  const discountLabel = calculateDiscount(product.price, product.discountPrice);

  const scrollLightboxTo = (idx) => {
    const safeIdx = (idx + images.length) % images.length;
    setSelectedImage(safeIdx);
    const el = lightboxSliderRef.current;
    if (el && el.clientWidth > 0) {
      el.scrollTo({ left: safeIdx * el.clientWidth, behavior: 'smooth' });
    }
    const mobileEl = mobileSliderRef.current;
    if (mobileEl && mobileEl.clientWidth > 0) {
      mobileEl.scrollTo({ left: safeIdx * mobileEl.clientWidth, behavior: 'instant' });
    }
  };
  const prevImage = () => scrollLightboxTo(selectedImage - 1);
  const nextImage = () => scrollLightboxTo(selectedImage + 1);

  const openLightboxAt = (idx) => {
    setSelectedImage(idx);
    setLightboxOpen(true);
  };

  // Double-tap detector for mobile touch (ignores single taps AND horizontal/vertical swipes)
  const handleTouchStartImg = (e) => {
    const t = e.touches?.[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };
  const handleTouchDoubleTap = (idx, e) => {
    const t = e.changedTouches?.[0];
    if (t) {
      const dx = Math.abs(t.clientX - touchStartRef.current.x);
      const dy = Math.abs(t.clientY - touchStartRef.current.y);
      if (dx > 12 || dy > 12) return;
    }
    const now = Date.now();
    const delta = now - lastTapRef.current;
    if (delta > 40 && delta < 320) {
      lastTapRef.current = 0;
      openLightboxAt(idx);
    } else {
      lastTapRef.current = now;
    }
  };

  const handleAddToCart = () => addToCart(product, quantity);
  const handleBuyNow = () => {
    addToCart(product, quantity);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in to submit a review.');
      navigate('/login');
      return;
    }
    if (!commentInput.trim()) return;
    try {
      setSubmittingReview(true);
      const res = await reviewApi.createReview({
        productId: product._id,
        rating: ratingInput,
        comment: commentInput.trim(),
      });
      if (res?.success) {
        toast.success('Review submitted!');
        setCommentInput('');
        const revRes = await reviewApi.getProductReviews(product._id);
        if (revRes?.success) setReviews(revRes.reviews || []);
      }
    } catch (err) {
      toast.error(err?.message || 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const relatedItems = related.map((p) => ({
    id: p._id || p.slug,
    product: p,
    title: p.name,
    image: p.images?.[0],
    topBadge: formatPrice(p.discountPrice || p.price),
    link: linkTo(`/product/${p.slug || p._id}`),
    ctaLabel: 'VIEW PIECE',
  }));

  const specs = [
    { label: 'Fabric', value: product.fabric },
    { label: 'Colour', value: product.color },
    { label: 'Occasion', value: product.occasion },
    { label: 'Length', value: product.sareeLength },
    { label: 'Blouse Piece', value: product.blouseDetails, full: true },
  ].filter((s) => s.value);

  return (
    <div className="w-full bg-white">
      {/* Compact Breadcrumb */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pt-5 pb-4">
        <nav className="text-[10.5px] uppercase tracking-[0.12em] flex flex-wrap items-center gap-1.5 sm:gap-2 text-[#9A7D43]">
          <Link to={linkTo('/')} className="hover:underline">Home</Link>
          <span>/</span>
          <Link to={linkTo('/shop')} className="hover:underline">Collections</Link>
          {product.category?.name && (
            <>
              <span>/</span>
              <Link
                to={linkTo(`/shop?category=${encodeURIComponent(product.category.slug)}`)}
                className="hover:underline"
              >
                {product.category.name}
              </Link>
            </>
          )}
          {product.subcategory?.name && (
            <>
              <span>/</span>
              <Link
                to={linkTo(
                  `/shop?category=${encodeURIComponent(product.category?.slug || '')}&subcategory=${encodeURIComponent(product.subcategory.slug)}`
                )}
                className="hover:underline"
              >
                {product.subcategory.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#1B243B] truncate max-w-[220px] sm:max-w-none">{product.name}</span>
        </nav>
      </div>

      {/* Balanced Above-The-Fold Product Detail Layout (Full-bleed image width on mobile) */}
      <section className="max-w-[1200px] mx-auto px-0 lg:px-8 pb-4 sm:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-10 items-start">
        {/* Left Column: Edge-to-edge full-width gallery on mobile; clean thumbnail + photo split on desktop */}
        <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3">
          {/* Thumbnails (hidden on narrow mobile where swipe + dots feel cleaner) */}
          {images.length > 1 && (
            <div className="hidden sm:flex sm:flex-col gap-2 overflow-x-auto sm:w-[70px] shrink-0 t2-no-scrollbar">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-full h-[82px] shrink-0 bg-[#FAF8F4] border p-0.5 overflow-hidden transition cursor-pointer ${
                    selectedImage === i
                      ? 'border-[#1B243B]'
                      : 'border-[#E5E1D8] opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Main Image Stage — full screen width on mobile, zero arrow/zoom button clutter */}
          <div className="relative flex-1 w-full bg-[#ECE6DC] lg:bg-[#FAF8F4] lg:border lg:border-[#EAE5DC] overflow-hidden">
            {/* Mobile Swipeable Full-Width Gallery (3s auto-slide + double-tap fullscreen) */}
            <div
              ref={mobileSliderRef}
              className="sm:hidden flex overflow-x-auto snap-x snap-mandatory t2-no-scrollbar w-full"
              onTouchStart={() => {
                isTouchingRef.current = true;
              }}
              onTouchEnd={() => {
                setTimeout(() => {
                  isTouchingRef.current = false;
                }, 400);
              }}
              onScroll={(e) => {
                const el = e.currentTarget;
                const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
                if (idx !== selectedImage && idx >= 0 && idx < images.length) {
                  setSelectedImage(idx);
                }
              }}
            >
              {images.map((img, i) => (
                <div key={i} className="w-full shrink-0 snap-center aspect-[3/4] bg-[#ECE6DC]">
                  <img
                    src={img}
                    alt={`${product.name} ${i + 1}`}
                    onDoubleClick={() => openLightboxAt(i)}
                    onTouchStart={handleTouchStartImg}
                    onTouchEnd={(e) => handleTouchDoubleTap(i, e)}
                    className="w-full h-full object-cover object-top select-none"
                    draggable={false}
                  />
                </div>
              ))}
            </div>

            {/* Desktop Clean Single Portrait Stage (double-click to open fullscreen) */}
            <div className="hidden sm:flex items-center justify-center w-full h-[480px] lg:h-[540px] xl:h-[580px] lg:max-h-[78vh] group">
              <img
                src={images[selectedImage]}
                alt={product.name}
                onDoubleClick={() => openLightboxAt(selectedImage)}
                title="Double-click to view full screen"
                className="w-full h-full object-cover object-top lg:object-contain lg:mix-blend-multiply lg:p-3 cursor-zoom-in transition-transform duration-500 group-hover:scale-[1.02] select-none"
                draggable={false}
              />
            </div>

            {/* Top-Right Wishlist Heart */}
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#E5E1D8] flex items-center justify-center shadow-sm transition active:scale-90 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 stroke-[1.6] ${
                  inWishlist ? 'fill-[#4E342E] text-[#4E342E]' : 'text-[#1B243B]'
                }`}
              />
            </button>

            {/* Minimal Bottom Dots on Mobile (only when multiple images exist) */}
            {images.length > 1 && (
              <div className="sm:hidden absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5 pointer-events-none">
                {images.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === selectedImage ? 'w-5 bg-white shadow' : 'w-1.5 bg-white/55'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Quiet Luxury Product Details Panel */}
        <div className="lg:col-span-6 space-y-3 sm:space-y-4 px-3.5 sm:px-6 lg:px-0">
          {/* Category, Title & Price */}
          <div className="space-y-2 border-b border-[#E5E1D8] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {product.category?.name && (
                <Link
                  to={linkTo(`/shop?category=${encodeURIComponent(product.category.slug)}`)}
                  className="text-[10.5px] uppercase tracking-[0.18em] text-[#6A6F3B] font-semibold hover:underline"
                >
                  {product.category.name}
                </Link>
              )}
              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.1em] text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  In Stock ({product.stock})
                </span>
              ) : (
                <span className="text-[10.5px] uppercase tracking-[0.1em] text-rose-700 font-semibold">
                  Out of Stock
                </span>
              )}
            </div>

            <h1 className="t2-serif text-[26px] sm:text-[32px] lg:text-[34px] text-[#1B243B] font-normal leading-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <span className="text-[22px] font-medium text-[#1B243B]">
                {formatPrice(effectivePrice)}
              </span>
              {product.discountPrice && product.discountPrice < product.price && (
                <>
                  <span className="text-[14px] text-[#5A5D66] line-through">
                    {formatPrice(product.price)}
                  </span>
                  {discountLabel && (
                    <span className="px-2 py-0.5 bg-[#FBF8EE] border border-[#E5E1D8] text-[10px] uppercase tracking-[0.12em] text-[#6A6F3B] font-semibold">
                      {discountLabel}
                    </span>
                  )}
                </>
              )}
            </div>
            <p className="text-[11px] text-[#5A5D66]">
              Inclusive of all taxes · SKU: {product.sku}
            </p>
          </div>

          {/* Quantity + Primary CTAs */}
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-[10.5px] uppercase tracking-[0.14em] font-semibold text-[#1B243B]">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#E5E1D8]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#FBF8EE] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-[12px] font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 20, q + 1))}
                  aria-label="Increase quantity"
                  className="w-9 h-9 flex items-center justify-center hover:bg-[#FBF8EE] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              className={`grid gap-2 pt-1 ${
                isSareeStore ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleAddToCart}
                className="t2-btn-outline h-11 px-1.5 text-[10px] sm:text-[11px] tracking-[0.06em] sm:tracking-[0.1em] whitespace-nowrap cursor-pointer disabled:opacity-40"
              >
                Add to Bag
              </button>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleBuyNow}
                className="t2-btn-primary h-11 px-1.5 text-[10px] sm:text-[11px] tracking-[0.06em] sm:tracking-[0.1em] whitespace-nowrap cursor-pointer disabled:opacity-40"
              >
                Buy Now
              </button>
              {isSareeStore && (
                <button
                  type="button"
                  onClick={() => tryOnProduct(product)}
                  title="Try It On — AI Fitting Room"
                  className="h-11 px-1.5 bg-[#18181b] hover:bg-[#27272a] text-white border border-[#D97706] text-[10px] sm:text-[11px] uppercase tracking-[0.06em] sm:tracking-[0.1em] font-semibold flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition active:scale-[0.99] cursor-pointer"
                >
                  <Shirt className="w-3.5 h-3.5 text-[#D97706] stroke-[1.9] shrink-0" />
                  <span>Try On</span>
                </button>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="pt-2.5 border-t border-[#E5E1D8] space-y-1.5">
            <h3 className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-[#1B243B]">
              Description
            </h3>
            <p className="text-[13px] text-[#3C4355] leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Compact Specifications Grid */}
          {specs.length > 0 && (
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 p-3 bg-[#FAF8F4] border border-[#EAE5DC] text-[12px]">
              {specs.map((s) => (
                <div key={s.label} className={s.full ? 'col-span-2' : ''}>
                  <span className="text-[9.5px] uppercase tracking-[0.14em] text-[#6A6F3B] font-semibold block">
                    {s.label}
                  </span>
                  <span className="font-medium text-[#1B243B]">{s.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Service Guarantees */}
          <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#E5E1D8] text-center text-[10px] uppercase tracking-[0.08em] text-[#5A5D66]">
            <div className="flex flex-col items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#6A6F3B] stroke-[1.4]" />
              <span>Free ₹1,999+</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#6A6F3B] stroke-[1.4]" />
              <span>Authentic</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <RotateCcw className="w-4 h-4 text-[#6A6F3B] stroke-[1.4]" />
              <span>Easy Returns</span>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section className="max-w-4xl mx-auto px-3.5 sm:px-8 py-4 sm:py-7 border-t border-[#E5E1D8] space-y-3">
        <div className="text-center">
          <h2 className="t2-heading text-[18px] sm:text-[22px]">
            Client Reviews ({reviews.length})
          </h2>
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="p-3 sm:p-5 border border-[#E5E1D8] space-y-2.5 bg-[#FBF8EE]/60"
        >
          <div className="flex items-center gap-3">
            <span className="text-[11px] uppercase tracking-[0.12em] font-semibold">Rating:</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingInput(star)}
                  aria-label={`Rate ${star} stars`}
                  className="cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 ${star <= ratingInput ? 'fill-[#9A7D43] text-[#9A7D43]' : 'text-[#C9C3B8]'
                      }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <textarea
            id="t2-review-comment"
            name="comment"
            rows={3}
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="Share your experience with this saree..."
            className="w-full p-3 border border-[#E5E1D8] bg-white text-[13px] focus:outline-none focus:border-[#1B243B]"
          />
          <button
            type="submit"
            disabled={submittingReview}
            className="t2-btn-primary px-6 py-2.5 inline-flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submittingReview ? 'Submitting...' : 'Submit Review'}</span>
          </button>
        </form>

        <div className="divide-y divide-[#E5E1D8]">
          {reviews.map((rev) => (
            <div key={rev._id} className="py-5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold uppercase tracking-[0.08em]">
                  {rev.user?.name || 'Verified Buyer'}
                </span>
                <div className="flex gap-0.5">
                  {[...Array(rev.rating || 5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-[#9A7D43] text-[#9A7D43]" />
                  ))}
                </div>
              </div>
              <p className="text-[13px] text-[#3C4355] leading-relaxed">{rev.comment}</p>
            </div>
          ))}
          {reviews.length === 0 && (
            <p className="text-center text-[12px] text-[#5A5D66] py-1.5">
              Be the first to review this piece.
            </p>
          )}
        </div>
      </section>

      {/* Related Sarees Carousel (with Try-On click parity) */}
      {relatedItems.length > 0 && (
        <T2EditorialCarousel heading="You May Also Like" items={relatedItems} />
      )}

      {/* True Edge-to-Edge Fullscreen Swipeable Lightbox (double-tap to open, × inside top-right) */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-[200] bg-black t2-animate-fade">
          {/* Close × inside top-right of the image */}
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close zoom view"
            className="fixed top-4 right-4 z-[220] w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition active:scale-95"
          >
            <X className="w-5 h-5 stroke-[1.8]" />
          </button>

          {/* Desktop mouse prev/next arrows */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevImage}
                aria-label="Previous image"
                className="hidden sm:flex fixed left-4 top-1/2 -translate-y-1/2 z-[220] w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 text-white items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={nextImage}
                aria-label="Next image"
                className="hidden sm:flex fixed right-4 top-1/2 -translate-y-1/2 z-[220] w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 text-white items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Horizontal finger-swipeable fullscreen slider */}
          <div
            ref={lightboxSliderRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
              if (idx !== selectedImage && idx >= 0 && idx < images.length) {
                setSelectedImage(idx);
              }
            }}
            className="flex w-full h-full overflow-x-auto snap-x snap-mandatory t2-no-scrollbar"
          >
            {images.map((img, i) => (
              <div
                key={i}
                className="w-full h-full shrink-0 snap-center flex items-center justify-center bg-black"
              >
                <img
                  src={img}
                  alt={`${product.name} ${i + 1}`}
                  className="w-full h-full object-cover object-top sm:object-contain select-none"
                  draggable={false}
                />
              </div>
            ))}
          </div>

          {/* Minimal bottom dots */}
          {images.length > 1 && (
            <div className="fixed inset-x-0 bottom-5 z-[220] flex items-center justify-center gap-1.5 pointer-events-none">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === selectedImage ? 'w-5 bg-white shadow' : 'w-1.5 bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default T2ProductDetail;
