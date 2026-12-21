import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, Trash2 } from 'lucide-react';
import { formatPrice } from '../../utils/formatters.js';

const CartItem = ({ item, onUpdateQuantity, onRemove }) => {
  const product = item.product;
  if (!product) return null;

  const price = product.discountPrice || product.price;
  const image = (product.images && product.images[0]) || '';
  const itemTotal = price * item.quantity;

  return (
    <div className="flex items-start sm:items-center gap-3 sm:gap-4 py-3 sm:py-4 border-b border-stone-200 last:border-b-0">
      {/* Product Image */}
      <Link
        to={`/product/${product.slug}`}
        className="w-16 h-20 sm:w-20 sm:h-24 flex-shrink-0 bg-cream rounded-lg overflow-hidden border border-gold/30"
      >
        <img
          src={image}
          alt={product.name}
          className="w-full h-full object-cover object-top hover:scale-105 transition-transform"
        />
      </Link>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-xs sm:text-sm font-bold text-brandText hover:text-primary transition line-clamp-2 leading-snug"
        >
          {product.name}
        </Link>
        <p className="text-[11px] text-stone-500 mt-0.5 truncate">
          {product.fabric}{product.color ? ` • ${product.color}` : ''}
        </p>
        <p className="text-[11px] sm:text-xs font-bold text-primary mt-0.5">
          {formatPrice(price)} each
        </p>

        {/* Quantity and Controls on Mobile */}
        <div className="flex items-center justify-between gap-2 mt-2 sm:hidden">
          <div className="flex items-center border border-gold/40 bg-cream/60 rounded-lg">
            <button
              onClick={() => onUpdateQuantity(product._id, item.quantity - 1)}
              className="p-1.5 hover:bg-cream text-stone-700 disabled:opacity-40"
              disabled={item.quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-2.5 text-xs font-bold text-brandText">{item.quantity}</span>
            <button
              onClick={() => onUpdateQuantity(product._id, item.quantity + 1)}
              className="p-1.5 hover:bg-cream text-stone-700"
              aria-label="Increase quantity"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-black text-brandText">
              {formatPrice(itemTotal)}
            </span>
            <button
              onClick={() => onRemove(product._id)}
              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
              aria-label="Remove item"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Controls */}
      <div className="hidden sm:flex items-center space-x-6">
        <div className="flex items-center border border-stone-200 rounded-md bg-stone-50">
          <button
            onClick={() => onUpdateQuantity(product._id, item.quantity - 1)}
            className="p-1.5 hover:bg-cream text-stone-600"
            disabled={item.quantity <= 1}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-3 text-xs font-medium">{item.quantity}</span>
          <button
            onClick={() => onUpdateQuantity(product._id, item.quantity + 1)}
            className="p-1.5 hover:bg-cream text-stone-600"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-24 text-right">
          <span className="text-sm font-bold text-brandText">
            {formatPrice(itemTotal)}
          </span>
        </div>

        <button
          onClick={() => onRemove(product._id)}
          className="p-1.5 text-stone-400 hover:text-rose-600 transition"
          title="Remove Item"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default CartItem;

