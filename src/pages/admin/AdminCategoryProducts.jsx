import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { categoryApi, productApi, adminApi, uploadApi } from '../../services/api.js';
import { invalidateT2CategoriesCache } from '../../templates/saree/template-02/utils/t2CategoriesCache.js';
import { formatPrice } from '../../utils/formatters.js';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  Package,
  Upload,
  Loader2,
  X,
} from 'lucide-react';

const AdminCategoryProducts = () => {
  const { categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const selectedSubSlug = searchParams.get('subcategory') || '';

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');

  // Quick Add Sub-Category modal state (opens blank — no parent image prefill)
  const [showSubModal, setShowSubModal] = useState(false);
  const [subForm, setSubForm] = useState({ name: '', description: '', image: '', status: 'active' });
  const [savingSub, setSavingSub] = useState(false);
  const [uploadingSubImg, setUploadingSubImg] = useState(false);
  const subFileRef = useRef(null);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await categoryApi.getCategories({ includeInactive: 'true' });
      if (res?.success) {
        setCategories(res.categories || []);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load categories');
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const activeCategory = categories.find((c) => c.slug === categorySlug) || null;
  const subcategories = Array.isArray(activeCategory?.subcategories)
    ? activeCategory.subcategories
    : [];
  const activeSubcategory = subcategories.find((s) => s.slug === selectedSubSlug) || null;

  const fetchProducts = useCallback(async () => {
    try {
      setLoadingProducts(true);
      const params = {
        limit: 100,
        category: categorySlug,
      };
      if (selectedSubSlug) params.subcategory = selectedSubSlug;
      if (search.trim()) params.search = search.trim();
      if (user && user.storeName) {
        params.store = user.storeName
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-')
          .replace(/-+/g, '-');
      } else {
        params.store = 'subh-lagan';
      }

      const res = await productApi.getProducts(params);
      if (res?.success) {
        let list = res.products || [];
        if (stockFilter === 'low') list = list.filter((p) => p.stock <= 5);
        else if (stockFilter === 'out') list = list.filter((p) => p.stock === 0);
        setProducts(list);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load products');
    } finally {
      setLoadingProducts(false);
    }
  }, [categorySlug, selectedSubSlug, search, stockFilter, user]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchProducts();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  const handleSelectSubcategory = (subSlug) => {
    const next = new URLSearchParams(searchParams);
    if (!subSlug || subSlug === selectedSubSlug) next.delete('subcategory');
    else next.set('subcategory', subSlug);
    setSearchParams(next, { replace: true });
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove "${name}" from the catalog?`)) {
      return;
    }
    try {
      const res = await adminApi.deleteProduct(id);
      if (res?.success) {
        toast.success('Product deleted successfully');
        fetchProducts();
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete product');
    }
  };

  const openAddSubModal = () => {
    setSubForm({ name: '', description: '', image: '', status: 'active' });
    setShowSubModal(true);
  };

  const handleSubPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingSubImg(true);
      const fd = new FormData();
      fd.append('image', file);
      const res = await uploadApi.uploadImage(fd);
      if (res?.url) {
        setSubForm((p) => ({ ...p, image: res.url }));
        toast.success('Image uploaded!');
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploadingSubImg(false);
      if (subFileRef.current) subFileRef.current.value = '';
    }
  };

  const handleSaveSub = async (e) => {
    e.preventDefault();
    if (!activeCategory?._id) {
      toast.error('Parent category not found');
      return;
    }
    if (!subForm.name.trim()) {
      toast.error('Please enter sub-category name');
      return;
    }
    try {
      setSavingSub(true);
      const res = await adminApi.createCategory({
        name: subForm.name.trim(),
        parent: activeCategory._id,
        description: subForm.description.trim(),
        image: subForm.image.trim(),
        status: subForm.status,
      });
      if (res?.success) {
        toast.success(res.message || `Sub-category "${subForm.name.trim()}" added!`);
        setShowSubModal(false);
        setSubForm({ name: '', description: '', image: '', status: 'active' });
        invalidateT2CategoriesCache();
        await fetchCategories();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to add sub-category');
    } finally {
      setSavingSub(false);
    }
  };

  const addProductLink = (() => {
    const qs = new URLSearchParams({ tab: 'add' });
    if (activeCategory?._id) qs.set('category', activeCategory._id);
    if (activeSubcategory?._id) qs.set('subcategory', activeSubcategory._id);
    return `/admin/products?${qs.toString()}`;
  })();

  return (
    <AdminLayout title={activeCategory?.name || 'Category Products'}>
      <div className="space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/admin/categories"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 text-xs font-bold transition shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </Link>
            <div className="min-w-0">
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-brandText truncate flex items-center gap-2">
                <span>{activeCategory?.name || categorySlug}</span>
                {activeSubcategory && (
                  <>
                    <span className="text-stone-400 font-sans text-base">›</span>
                    <span className="text-primary">{activeSubcategory.name}</span>
                  </>
                )}
              </h1>
            </div>
          </div>

          <Link
            to={addProductLink}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-secondary text-white text-xs font-extrabold uppercase tracking-wider shadow transition shrink-0"
          >
            <Plus className="w-4 h-4 text-gold" />
            <span>Add Product</span>
          </Link>
        </div>

        {/* Sub-Category Filter Row + Add Sub-Category Button */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => handleSelectSubcategory('')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition shrink-0 cursor-pointer ${
              !selectedSubSlug
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-300 hover:border-stone-900'
            }`}
          >
            All {activeCategory?.name || ''} ({activeCategory?.productCount || 0})
          </button>

          {subcategories.map((sub) => {
            const isAct = selectedSubSlug === sub.slug;
            return (
              <button
                key={sub._id}
                type="button"
                onClick={() => handleSelectSubcategory(sub.slug)}
                className={`inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap transition shrink-0 cursor-pointer ${
                  isAct
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-primary'
                }`}
              >
                <img
                  src={sub.image || activeCategory?.image || 'https://via.placeholder.com/30'}
                  alt={sub.name}
                  className="w-5 h-5 rounded-full object-cover object-top"
                />
                <span>{sub.name}</span>
                <span className={isAct ? 'text-white/80' : 'text-stone-400'}>
                  ({sub.productCount || 0})
                </span>
              </button>
            );
          })}

          {activeCategory?._id && (
            <button
              type="button"
              onClick={openAddSubModal}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-dashed border-primary text-primary hover:bg-primary hover:text-white text-xs font-bold whitespace-nowrap transition shrink-0 cursor-pointer ml-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Sub-Category</span>
            </button>
          )}
        </div>

        {/* Search & Stock Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-stone-200/80 shadow-sm">
          <div className="flex-1 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Search products in this category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="py-2 px-3 text-xs border border-stone-300 rounded-lg bg-white"
            >
              <option value="all">All Stock Status</option>
              <option value="low">Low Stock (≤ 5)</option>
              <option value="out">Out of Stock (0)</option>
            </select>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 self-center sm:self-auto shrink-0">
            <Package className="w-3.5 h-3.5 text-primary" />
            {products.length} {products.length === 1 ? 'product' : 'products'}
          </span>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-700 uppercase tracking-wider font-extrabold border-b border-stone-200">
                <tr>
                  <th className="py-3 px-4">Product &amp; SKU</th>
                  <th className="py-3 px-4">Category / Sub-Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-medium">
                {loadingProducts ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-stone-400 font-bold">
                      <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Loading products...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-stone-500">
                      <p className="font-bold text-stone-700">
                        No products found in {activeSubcategory?.name || activeCategory?.name || 'this category'}.
                      </p>
                      <Link
                        to={addProductLink}
                        className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-lg bg-primary hover:bg-secondary text-white text-xs font-bold"
                      >
                        <Plus className="w-3.5 h-3.5 text-gold" />
                        Add First Product
                      </Link>
                    </td>
                  </tr>
                ) : (
                  products.map((prod) => (
                    <tr key={prod._id} className="hover:bg-stone-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.images?.[0] || 'https://via.placeholder.com/60'}
                            alt={prod.name}
                            className="w-12 h-14 object-cover object-top rounded border border-stone-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-extrabold text-stone-950 text-sm max-w-[240px] truncate leading-tight">
                              {prod.name}
                            </p>
                            <p className="text-[11px] font-mono font-bold text-stone-500 mt-0.5">
                              {prod.sku}
                            </p>
                            <a
                              href={`/product/${prod.slug || prod._id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-bold text-primary hover:text-gold inline-flex items-center gap-0.5 mt-0.5"
                            >
                              Live View <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-bold text-stone-900 block">
                          {prod.category?.name || 'Unassigned'}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            prod.subcategory?.name ? 'text-primary' : 'text-amber-700'
                          }`}
                        >
                          {prod.subcategory?.name || 'Needs Sub-Category'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-extrabold text-stone-950">
                          {formatPrice(prod.discountPrice || prod.price)}
                        </p>
                        {prod.discountPrice && (
                          <p className="text-[10px] text-stone-400 line-through">
                            {formatPrice(prod.price)}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            prod.stock === 0
                              ? 'bg-rose-50 text-rose-700'
                              : prod.stock <= 5
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {prod.stock} in stock
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/products?edit=${encodeURIComponent(prod._id)}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white text-[11px] font-bold transition cursor-pointer"
                            title="Edit Product"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod._id, prod.name)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Sub-Category Modal */}
      {showSubModal && activeCategory && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowSubModal(false)}
        >
          <form
            onSubmit={handleSaveSub}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-stone-200 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif text-lg font-bold text-stone-900">
                Add Sub-Category
              </h3>
              <button
                type="button"
                onClick={() => setShowSubModal(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Sub-Category Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={subForm.name}
                onChange={(e) => setSubForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Bridal, Party Wear, Organza..."
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Description</label>
              <textarea
                rows="2"
                value={subForm.description}
                onChange={(e) => setSubForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Short description..."
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Image</label>
              <input
                type="file"
                ref={subFileRef}
                onChange={handleSubPhotoUpload}
                accept="image/*"
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={subForm.image}
                  onChange={(e) => setSubForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="Image URL or upload from gallery"
                  className="flex-1 p-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  disabled={uploadingSubImg}
                  onClick={() => subFileRef.current?.click()}
                  className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {uploadingSubImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload</span>
                </button>
              </div>
              {subForm.image && (
                <div className="relative inline-block mt-2">
                  <img
                    src={subForm.image}
                    alt="Preview"
                    className="h-20 w-20 object-cover rounded-lg border border-stone-200"
                  />
                  <button
                    type="button"
                    onClick={() => setSubForm((p) => ({ ...p, image: '' }))}
                    title="Remove image"
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-stone-900 hover:bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Status</label>
              <select
                value={subForm.status}
                onChange={(e) => setSubForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full p-2.5 border border-stone-300 rounded-lg bg-white"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowSubModal(false)}
                className="px-4 py-2 rounded-lg border border-stone-300 font-bold text-stone-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSub}
                className="px-5 py-2 rounded-lg bg-primary hover:bg-secondary text-white font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {savingSub && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Add Sub-Category</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCategoryProducts;
