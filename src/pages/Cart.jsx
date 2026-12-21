import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils/formatters.js';

import CartItem from '../components/cart/CartItem.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Breadcrumb from '../components/common/Breadcrumb.jsx';
import { ShoppingBag, ArrowRight, ShieldCheck, Truck, Sparkles } from 'lucide-react';

const Cart = () => {
  const { items, subtotal, totalQuantity, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const freeDeliveryThreshold = 1999;
  const isFreeDelivery = subtotal >= freeDeliveryThreshold;
  const deliveryFee = isFreeDelivery || items.length === 0 ? 0 : 99;
  const grandTotal = subtotal + deliveryFee;
  const amountNeededForFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100));

  if (!items || items.length === 0) {
    return (
      <div className="bg-cream/20 min-h-screen py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumb items={[{ label: 'Shopping Cart' }]} />
          <EmptyState
            icon={ShoppingBag}
            title="Cart is Empty"
            description="Explore our handwoven sarees to adorn your celebrations."
            buttonText="Explore Sarees"
            buttonLink="/shop"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream/20 min-h-screen pb-32 lg:pb-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4">
        <div className="hidden sm:block">
          <Breadcrumb items={[{ label: 'Cart' }]} />
        </div>

        <div className="flex items-baseline justify-between pb-3 border-b border-stone-200 mt-1 sm:mt-2 gap-2">
          <h1 className="font-serif text-xl sm:text-3xl font-bold text-primary">
            Bag <span className="text-sm sm:text-lg font-sans font-semibold text-stone-500">({totalQuantity})</span>
          </h1>
          <button
            onClick={clearCart}
            className="text-[11px] sm:text-xs font-semibold text-stone-500 hover:text-rose-600 transition underline whitespace-nowrap"
          >
            Clear Bag
          </button>
        </div>

        {/* Free Delivery Progress Banner */}
        <div className="mt-4 p-3 sm:p-4 rounded-xl bg-white border border-gold/40 shadow-xs">
          <div className="flex items-center space-x-2 text-[11px] sm:text-xs font-semibold text-primary mb-1.5">
            <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold flex-shrink-0" />
            <span>
              {isFreeDelivery
                ? 'Free Pan-India Delivery Unlocked'
                : `Add ${formatPrice(amountNeededForFreeDelivery)} for Free Delivery`}
            </span>
          </div>
          <div className="w-full h-1.5 sm:h-2 bg-stone-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500 rounded-full"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Main Grid: Cart Items & Order Summary (items-start prevents blank stretching!) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 items-start gap-4 sm:gap-8 mt-4 sm:mt-7">
          {/* Cart Items List */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-3.5 sm:p-6 border border-stone-200/80 shadow-sm">
            <div className="divide-y divide-stone-100">
              {items.map((item) => (
                <CartItem
                  key={item.product?._id || item._id}
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeFromCart}
                />
              ))}
            </div>

            <div className="pt-4 sm:pt-6 flex justify-between items-center text-[11px] sm:text-xs gap-2">
              <Link
                to="/shop"
                className="text-primary hover:text-gold-dark font-bold uppercase tracking-wider flex items-center space-x-1"
              >
                <span>← Continue Shopping</span>
              </Link>
              <span className="text-stone-400">All prices incl. GST</span>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-stone-200/80 shadow-sm space-y-3.5 sm:space-y-4">
              <h2 className="font-serif text-lg font-bold text-brandText border-b border-stone-100 pb-3">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal ({totalQuantity} items):</span>
                  <span className="font-semibold text-brandText">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping Fee:</span>
                  <span className="font-semibold text-brandText">
                    {deliveryFee === 0 ? <strong className="text-emerald-700">FREE</strong> : formatPrice(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-500">
                  <span>Payment Method:</span>
                  <span className="font-medium text-primary">Cash on Delivery (COD)</span>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 flex justify-between items-baseline">
                <span className="font-serif text-base font-bold text-primary">Total Amount:</span>
                <span className="font-sans text-xl font-bold text-primary">
                  {formatPrice(grandTotal)}
                </span>
              </div>

              <button
                onClick={() => navigate('/checkout')}
                className="hidden lg:flex w-full py-3.5 px-4 bg-primary hover:bg-primary-light text-white text-xs font-bold uppercase tracking-widest rounded-xl shadow-md hover:shadow-lg transition items-center justify-center space-x-2"
              >
                <span>Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="bg-cream/60 rounded-xl p-3 border border-gold/30 text-[11px] text-stone-600 flex items-start space-x-2">
                <ShieldCheck className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
                <span>
                  Cash on Delivery. No advance payment required.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Checkout Bar (above MobileBottomNav) */}
      <div className="lg:hidden fixed bottom-16 left-0 right-0 z-30 bg-[#FFFDF9]/98 backdrop-blur-md border-t border-gold/40 shadow-[0_-6px_20px_rgba(66,16,30,0.12)] px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block leading-none">
            Total ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})
          </span>
          <span className="font-sans text-lg font-black text-primary leading-tight">
            {formatPrice(grandTotal)}
          </span>
        </div>
        <button
          onClick={() => navigate('/checkout')}
          className="px-5 py-2.5 bg-primary hover:bg-primary-light text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md flex items-center gap-1.5 shrink-0 active:scale-95 transition"
        >
          <span>Checkout</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default Cart;

