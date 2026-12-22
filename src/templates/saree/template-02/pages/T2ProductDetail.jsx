import React, { useEffect, useState } from 'react';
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
  Maximize2,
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

  const prevImage = () => setSelectedImage((i) => (i - 1 + images.length) % images.length);
  const nextImage = () => setSelectedImage((i) => (i + 1) % images.length);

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
          <span>/</span>
          <span className="text-[#1B243B] truncate max-w-[220px] sm:max-w-none">{product.name}</span>
        </nav>
      </div>

      {/* Balanced Above-The-Fold Product Detail Layout */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-8 pb-12 sm:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
        {/* Left Column: Proportionally Capped Gallery Stage */}
        <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3">
          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex sm:flex-col gap-2 overflow-x-auto sm:w-[70px] shrink-0 t2-no-scrollbar">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-14 h-16 sm:w-full sm:h-[82px] shrink-0 bg-[#FAF8F4] border p-0.5 overflow-hidden transition cursor-pointer ${
                    selectedImage === i
                      ? 'border-[#1B243B]'
                      : 'border-[#E5E1D8] opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Main Image Stage — fits cleanly above the fold on desktop, laptop & mobile */}
          <div className="relative flex-1 bg-[#FAF8F4] border border-[#EAE5DC] h-[360px] sm:h-[450px] lg:h-[520px] xl:h-[560px] lg:max-h-[76vh] flex items-center justify-center overflow-hidden group">
            <img
              src={images[selectedImage]}
              alt={product.name}
              onClick={() => setLightboxOpen(true)}
              className="w-full h-full object-contain mix-blend-multiply p-2 sm:p-4 cursor-zoom-in transition-transform duration-500 group-hover:scale-[1.03]"
            />

            {/* Top-Right Wishlist Heart */}
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#E5E1D8] flex items-center justify-center shadow-sm transition active:scale-90 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 stroke-[1.6] ${inWishlist ? 'fill-[#4E342E] text-[#4E342E]' : 'text-[#1B243B]'
                  }`}
              />
            </button>

            {/* Zoom Preview Button (top-left so WhatsApp FAB never overlaps on mobile!) */}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Zoom product image"
              title="Click to zoom full screen"
              className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white/95 hover:bg-white border border-[#E5E1D8] text-[#1B243B] text-[10px] uppercase tracking-[0.1em] font-semibold shadow-sm transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 stroke-[1.6]" />
              <span className="hidden sm:inline">Zoom</span>
            </button>

            {/* Image Counter Badge (when multiple photos) */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  aria-label="Previous image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#E5E1D8] flex items-center justify-center text-[#1B243B] shadow-sm transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[1.6]" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Next image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-[#E5E1D8] flex items-center justify-center text-[#1B243B] shadow-sm transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 stroke-[1.6]" />
                </button>
                <span className="absolute bottom-3 left-3 px-2 py-1 bg-white/90 border border-[#E5E1D8] text-[10px] font-semibold text-[#1B243B] tracking-[0.08em]">
                  {selectedImage + 1} / {images.length}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Quiet Luxury Product Details Panel */}
        <div className="lg:col-span-6 space-y-5">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleAddToCart}
                className="t2-btn-outline h-11 cursor-pointer disabled:opacity-40"
              >
                Add To Bag
              </button>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleBuyNow}
                className="t2-btn-primary h-11 cursor-pointer disabled:opacity-40"
              >
                Buy Now (COD)
              </button>
            </div>

            {isSareeStore && (
              <button
                type="button"
                onClick={() => tryOnProduct(product)}
                className="w-full h-11 bg-[#18181b] hover:bg-[#27272a] text-white border border-[#D97706] text-[11px] uppercase tracking-[0.14em] font-semibold flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
              >
                <Shirt className="w-4 h-4 text-[#D97706] stroke-[1.8]" />
                <span>Try It On — AI Fitting Room</span>
              </button>
            )}
          </div>

          {/* Description */}
          <div className="pt-4 border-t border-[#E5E1D8] space-y-2">
            <h3 className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-[#1B243B]">
              Description
            </h3>
            <p className="text-[13px] text-[#3C4355] leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Compact Specifications Grid */}
          {specs.length > 0 && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 bg-[#FAF8F4] border border-[#EAE5DC] text-[12px]">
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
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E5E1D8] text-center text-[10px] uppercase tracking-[0.08em] text-[#5A5D66]">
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
      <section className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-12 border-t border-[#E5E1D8] space-y-6">
        <div className="text-center">
          <h2 className="t2-heading text-[20px] sm:text-[24px]">
            Client Reviews ({reviews.length})
          </h2>
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="p-5 sm:p-6 border border-[#E5E1D8] space-y-4 bg-[#FBF8EE]/60"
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
            <p className="text-center text-[12.5px] text-[#5A5D66] py-4">
              Be the first to review this piece.
            </p>
          )}
        </div>
      </section>

      {/* Related Sarees Carousel (with Try-On click parity) */}
      {relatedItems.length > 0 && (
        <T2EditorialCarousel heading="You May Also Like" items={relatedItems} />
      )}

      {/* Full-Screen Zoom Lightbox Preview */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4 sm:p-8 t2-animate-fade"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                aria-label="Next image"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <img
            src={images[selectedImage]}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] object-contain bg-white p-2 shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

export default T2ProductDetail;
