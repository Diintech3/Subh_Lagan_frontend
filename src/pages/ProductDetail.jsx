import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productApi, reviewApi } from '../services/api.js';
import { formatPrice, calculateDiscount } from '../utils/formatters.js';
import { useCart } from '../context/CartContext.jsx';
import { useWishlist } from '../context/WishlistContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTryOn } from '../context/TryOnContext.jsx';

import ProductGallery from '../components/product/ProductGallery.jsx';
import ReviewCard from '../components/product/ReviewCard.jsx';
import ProductGrid from '../components/product/ProductGrid.jsx';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

import {
  Heart,
  ShoppingBag,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  CheckCircle,
  Plus,
  Minus,
  Sparkles,
  Send,
  Scissors,
  Palette,
  Award,
  Calendar,
  Shirt,
  ArrowLeft,
} from 'lucide-react';
import toast from 'react-hot-toast';

const ProductDetail = () => {
  const { identifier } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  // Review Form state
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const { tryOnProduct } = useTryOn();

  useEffect(() => {
    const fetchProductDetails = async () => {
      setLoading(true);
      try {
        const res = await productApi.getProduct(identifier);
        if (res.success && res.product) {
          setProduct(res.product);

          const [relRes, revRes] = await Promise.all([
            productApi.getRelated(res.product._id),
            reviewApi.getProductReviews(res.product._id),
          ]);
          if (relRes.success) setRelated(relRes.products || []);
          if (revRes.success) setReviews(revRes.reviews || []);
        }
      } catch (error) {
        console.error('Error fetching product details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProductDetails();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [identifier]);

  if (loading) {
    return <LoadingSpinner text="Fetching saree details..." />;
  }

  if (!product) {
    return (
      <div className="text-center py-20">
        <h2 className="font-serif text-2xl font-bold text-primary">Saree Not Found</h2>
        <Link to="/shop" className="mt-4 inline-block px-5 py-2 bg-primary text-white text-xs font-semibold rounded-md">
          Browse All Sarees
        </Link>
      </div>
    );
  }

  const effectivePrice = product.discountPrice || product.price;
  const discountLabel = calculateDiscount(product.price, product.discountPrice);
  const inWishlist = isInWishlist(product._id);

  const handleAddToCart = () => {
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!commentInput.trim()) {
      toast.error('Please enter your review');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await reviewApi.createReview({
        productId: product._id,
        rating: ratingInput,
        comment: commentInput.trim(),
      });
      if (res.success) {
        toast.success(res.message);
        setCommentInput('');
        const revRes = await reviewApi.getProductReviews(product._id);
        if (revRes.success) setReviews(revRes.reviews || []);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="bg-cream/20 min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-4">
        {/* Mobile Clean Back Bar (replaces cramped truncated breadcrumb) */}
        <div className="flex sm:hidden items-center justify-between gap-2 pb-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-gold/40 text-[11px] font-bold text-primary shadow-xs active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            className={`p-1.5 rounded-full border shadow-xs transition active:scale-90 ${
              inWishlist
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-stone-600 border-gold/40'
            }`}
            aria-label={inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
          >
            <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Desktop Breadcrumb */}
        <div className="hidden sm:block">
          <Breadcrumb
            items={[
              { label: 'Shop', link: '/shop' },
              { label: product.category?.name || 'Sarees', link: `/shop?category=${product.category?.slug || ''}` },
              ...(product.subcategory?.name
                ? [
                    {
                      label: product.subcategory.name,
                      link: `/shop?category=${encodeURIComponent(product.category?.slug || '')}&subcategory=${encodeURIComponent(product.subcategory.slug)}`,
                    },
                  ]
                : []),
              { label: product.name },
            ]}
          />
        </div>

        {/* Top Product Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 lg:gap-12 pt-1 sm:pt-3">
          {/* Left Column: Gallery */}
          <div>
            <ProductGallery images={product.images} productName={product.name} />
          </div>

          {/* Right Column: Information & Actions */}
          <div className="space-y-3 sm:space-y-5">
            <div>
              {/* Category, Rating */}
              <div className="flex items-center justify-between gap-2 mb-0.5 sm:mb-1">
                <span className="uppercase tracking-wider font-bold text-gold-dark text-[10px] sm:text-[11px] truncate">
                  {product.category?.name || 'Collection'}
                </span>
                <div className="flex items-center text-amber-500 font-bold text-[11px] sm:text-xs shrink-0">
                  {reviews.length > 0 ? (
                    <>
                      <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current mr-0.5 sm:mr-1" />
                      <span>{product.ratings || 4.8}</span>
                      <span className="text-stone-400 font-normal ml-1">({reviews.length})</span>
                    </>
                  ) : (
                    <span className="text-stone-400 font-medium text-[10px] sm:text-[11px]">No reviews yet</span>
                  )}
                </div>
              </div>

              {/* Title (Mobile-first scale) */}
              <h1 className="font-serif text-lg sm:text-2xl lg:text-3xl font-bold text-brandText leading-snug">
                {product.name}
              </h1>

              {/* Stock Status Badge */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-stone-500 mt-1 sm:mt-2">
                <span className="font-mono text-stone-600">SKU: {product.sku}</span>
                <span className="text-stone-300">•</span>
                <span className="flex items-center text-emerald-700 font-semibold">
                  <CheckCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1" />
                  {product.stock > 0 ? 'Ready to Dispatch' : 'Out of Stock'}
                </span>
              </div>
            </div>

            {/* Price Area */}
            <div className="p-2.5 sm:p-3.5 bg-white rounded-xl border border-gold/30 sm:border-stone-200 shadow-xs flex items-baseline flex-wrap gap-2 sm:gap-3">
              <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-primary font-sans">
                {formatPrice(effectivePrice)}
              </span>
              {product.discountPrice && (
                <>
                  <span className="text-xs sm:text-sm text-stone-400 line-through font-sans">
                    {formatPrice(product.price)}
                  </span>
                  <span className="px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 rounded border border-emerald-200">
                    {discountLabel}
                  </span>
                </>
              )}
            </div>

            {/* Quantity & Inline Action Buttons (Right below Price, ABOVE Description) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-stone-600">Quantity</span>
                <div className="flex items-center border border-gold/40 sm:border-stone-300 rounded-lg bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-1.5 hover:bg-cream text-stone-600 disabled:opacity-40 cursor-pointer"
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-xs font-bold text-brandText">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-1.5 hover:bg-cream text-stone-600 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-[auto_1fr_1fr] lg:flex lg:flex-row gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => tryOnProduct(product)}
                  className="py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl bg-cream hover:bg-cream-dark border border-gold/60 text-primary text-[11px] sm:text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer whitespace-nowrap"
                  title="Try this Saree in AI Fitting Room"
                >
                  <Shirt className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-dark shrink-0" />
                  <span>Try On</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="lg:flex-1 py-2.5 sm:py-3 px-2.5 sm:px-5 rounded-xl bg-primary hover:bg-primary-light text-white text-[11px] sm:text-xs font-bold uppercase tracking-wide shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-light shrink-0" />
                  <span>Add Bag</span>
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="lg:flex-1 py-2.5 sm:py-3 px-2.5 sm:px-5 rounded-xl bg-gradient-to-r from-[#C6A15B] to-[#9E7E3C] hover:from-[#b5914d] hover:to-[#8c6e32] text-white text-[11px] sm:text-xs font-bold uppercase tracking-wide shadow-sm flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cream shrink-0" />
                  <span>Buy Now</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  className={`hidden sm:flex p-3 rounded-xl border transition items-center justify-center cursor-pointer active:scale-95 shrink-0 ${
                    inWishlist
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white border-stone-300 text-stone-700 hover:text-primary hover:border-gold'
                  }`}
                  title={inWishlist ? 'In Wishlist' : 'Add to Wishlist'}
                >
                  <Heart className={`w-4 h-4 shrink-0 ${inWishlist ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            {/* Short Description */}
            <p className="text-[11px] sm:text-xs text-stone-600 leading-relaxed pt-1">
              {product.description}
            </p>

            {/* Visual Specs Icons Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              <div className="p-2 sm:p-2.5 bg-white rounded-xl border border-stone-200 text-center flex flex-col items-center min-w-0">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold mb-0.5 sm:mb-1" />
                <span className="text-[9px] sm:text-[10px] text-stone-400 uppercase">Fabric</span>
                <strong className="text-[10px] sm:text-[11px] text-brandText truncate w-full">{product.fabric}</strong>
              </div>

              <div className="p-2 sm:p-2.5 bg-white rounded-xl border border-stone-200 text-center flex flex-col items-center min-w-0">
                <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold mb-0.5 sm:mb-1" />
                <span className="text-[9px] sm:text-[10px] text-stone-400 uppercase">Color</span>
                <strong className="text-[10px] sm:text-[11px] text-brandText truncate w-full">{product.color}</strong>
              </div>

              <div className="p-2 sm:p-2.5 bg-white rounded-xl border border-stone-200 text-center flex flex-col items-center min-w-0">
                <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold mb-0.5 sm:mb-1" />
                <span className="text-[9px] sm:text-[10px] text-stone-400 uppercase">Length</span>
                <strong className="text-[10px] sm:text-[11px] text-brandText truncate w-full">{product.sareeLength || '5.5 M'}</strong>
              </div>

              <div className="p-2 sm:p-2.5 bg-white rounded-xl border border-stone-200 text-center flex flex-col items-center min-w-0">
                <Scissors className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold mb-0.5 sm:mb-1" />
                <span className="text-[9px] sm:text-[10px] text-stone-400 uppercase">Blouse</span>
                <strong className="text-[10px] sm:text-[11px] text-brandText truncate w-full">Included (0.8M)</strong>
              </div>
            </div>

            {/* Visual Trust Pillars with Icons */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-stone-200 text-center">
              <div className="flex flex-col items-center p-2 rounded-lg bg-white border border-stone-100">
                <Truck className="w-4 h-4 text-gold mb-1" />
                <span className="text-[10px] font-bold text-brandText">Free Shipping</span>
              </div>
              <div className="flex flex-col items-center p-2 rounded-lg bg-white border border-stone-100">
                <ShieldCheck className="w-4 h-4 text-gold mb-1" />
                <span className="text-[10px] font-bold text-brandText">Cash on Delivery</span>
              </div>
              <div className="flex flex-col items-center p-2 rounded-lg bg-white border border-stone-100">
                <RotateCcw className="w-4 h-4 text-gold mb-1" />
                <span className="text-[10px] font-bold text-brandText">7-Day Exchange</span>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section (Compact & Honest) */}
        <div className="mt-8 sm:mt-14 pt-6 sm:pt-8 border-t border-stone-200">
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-base sm:text-xl font-bold text-primary">
                Customer Reviews {reviews.length > 0 && <span className="text-sm font-sans font-semibold text-stone-500">({reviews.length})</span>}
              </h3>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="px-3 py-1 rounded-lg bg-cream hover:bg-gold/25 border border-gold/50 text-[11px] font-bold text-primary transition whitespace-nowrap shrink-0"
                >
                  Write a Review
                </Link>
              )}
            </div>

            {/* Review form (logged-in users) */}
            {isAuthenticated && (
              <form onSubmit={handleReviewSubmit} className="bg-white p-3.5 sm:p-4 rounded-xl border border-gold/40 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-brandText">Your Rating</span>
                  <div className="flex space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRatingInput(star)}
                        className="text-amber-500 cursor-pointer"
                      >
                        <Star className={`w-4 h-4 ${star <= ratingInput ? 'fill-current' : 'text-stone-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows="2"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Share your experience with this saree..."
                  required
                  className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-gold"
                ></textarea>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 bg-primary hover:bg-primary-light text-white text-xs font-semibold rounded-lg shadow transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{submittingReview ? 'Submitting...' : 'Post Review'}</span>
                  <Send className="w-3 h-3" />
                </button>
              </form>
            )}

            {/* Review Cards or Clean Compact Empty Card */}
            {reviews.length === 0 ? (
              <div className="bg-white/80 rounded-xl border border-stone-200/80 px-4 py-4 text-center">
                <p className="text-[11px] sm:text-xs text-stone-500">
                  No reviews yet. Be the first to share how this saree looks!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {reviews.map((rev) => (
                  <ReviewCard key={rev._id} review={rev} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related Sarees Grid */}
        {related.length > 0 && (
          <div className="mt-10 sm:mt-16 pt-6 sm:pt-8 border-t border-stone-200">
            <h3 className="font-serif text-lg sm:text-xl font-bold text-primary mb-4 sm:mb-6">
              You May Also Adore
            </h3>
            <ProductGrid products={related} />
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;
