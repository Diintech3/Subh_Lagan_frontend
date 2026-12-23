import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { reviewApi } from '../../services/api.js';
import toast from 'react-hot-toast';
import { Star, Trash2, Search, RefreshCw, ExternalLink, MessageSquare } from 'lucide-react';

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [deletingId, setDeletingId] = useState(null);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const params = {};
      if (ratingFilter !== 'all') params.rating = ratingFilter;
      if (search.trim()) params.search = search.trim();
      const res = await reviewApi.getAllAdmin(params);
      if (res?.success) {
        setReviews(res.reviews || []);
        setAvgRating(res.avgRating || 0);
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchReviews, 220);
    return () => clearTimeout(timer);
  }, [search, ratingFilter]);

  const handleDelete = async (rev) => {
    if (!window.confirm(`Delete review by "${rev.userName || 'Customer'}"?`)) return;
    try {
      setDeletingId(rev._id);
      const res = await reviewApi.deleteAdmin(rev._id);
      if (res?.success) {
        toast.success('Review removed & rating updated!');
        fetchReviews();
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to delete review');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout title="Reviews">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
          <div>
            <h1 className="font-serif text-2xl font-bold text-brandText flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-gold" />
              Customer Reviews
            </h1>
            <p className="text-xs text-brandText-muted">
              Track and moderate product ratings &amp; feedback across your store.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchReviews}
            className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Total Reviews
            </p>
            <p className="font-serif text-2xl font-bold text-primary mt-0.5">{reviews.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Average Rating
            </p>
            <p className="font-serif text-2xl font-bold text-primary mt-0.5 flex items-center gap-1.5">
              <span>{avgRating ? avgRating.toFixed(1) : '—'}</span>
              <Star className="w-5 h-5 fill-gold text-gold" />
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm col-span-2 sm:col-span-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
              Filter by Star
            </p>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="mt-1 w-full p-1.5 text-xs font-semibold border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-primary"
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, product, or comment..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-primary"
          />
        </div>

        {/* Reviews List */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-stone-500">Loading reviews...</div>
          ) : reviews.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-stone-300 mx-auto" />
              <p className="text-sm font-bold text-stone-700">No reviews found</p>
              <p className="text-xs text-stone-500">
                Customer feedback submitted on product pages will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-cream/30 transition"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {rev.product?.images?.[0] ? (
                      <img
                        src={rev.product.images[0]}
                        alt={rev.product.name}
                        className="w-12 h-14 object-cover rounded border border-stone-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-14 bg-stone-100 rounded border border-stone-200 shrink-0" />
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-stone-900">
                          {rev.userName || rev.user?.name || 'Customer'}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'fill-gold text-gold' : 'text-stone-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-stone-400">
                          {rev.createdAt
                            ? new Date(rev.createdAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : ''}
                        </span>
                      </div>

                      {rev.product?.name && (
                        <Link
                          to={`/product/${rev.product.slug || rev.product._id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                        >
                          <span className="truncate max-w-[260px]">{rev.product.name}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </Link>
                      )}

                      <p className="text-xs text-stone-700 leading-relaxed">{rev.comment}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === rev._id}
                    onClick={() => handleDelete(rev)}
                    className="self-end sm:self-start px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{deletingId === rev._id ? 'Removing...' : 'Delete'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReviews;
