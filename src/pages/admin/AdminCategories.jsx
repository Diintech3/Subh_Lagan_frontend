import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { categoryApi, adminApi, uploadApi } from '../../services/api.js';
import { invalidateT2CategoriesCache } from '../../templates/saree/template-02/utils/t2CategoriesCache.js';
import toast from 'react-hot-toast';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Loader2,
  RefreshCw,
  X,
  Package,
  CornerDownRight,
} from 'lucide-react';

const AdminCategories = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [modalMode, setModalMode] = useState('main'); // 'main' | 'sub' | 'edit'
  const [editingCat, setEditingCat] = useState(null);
  const [parentForSub, setParentForSub] = useState(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    image: '',
    status: 'active',
    firstSubcategoryName: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await categoryApi.getCategories({ includeInactive: 'true' });
      if (res?.success) {
        setCategories(res.categories || []);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const totalSubcategories = categories.reduce(
    (sum, c) => sum + (Array.isArray(c.subcategories) ? c.subcategories.length : 0),
    0
  );
  const totalProducts = categories.reduce((sum, c) => sum + (c.productCount || 0), 0);

  const openAddMain = () => {
    setModalMode('main');
    setEditingCat(null);
    setParentForSub(null);
    setForm({
      name: '',
      description: '',
      image: '',
      status: 'active',
      firstSubcategoryName: '',
    });
    setShowForm(true);
  };

  const openAddSub = (parentCat) => {
    setModalMode('sub');
    setEditingCat(null);
    setParentForSub(parentCat);
    setForm({
      name: '',
      description: '',
      image: '',
      status: 'active',
      firstSubcategoryName: '',
    });
    setShowForm(true);
  };

  const openEdit = (cat, parentCat = null) => {
    setModalMode('edit');
    setEditingCat(cat);
    setParentForSub(parentCat);
    setForm({
      name: cat.name || '',
      description: cat.description || '',
      image: cat.image || '',
      status: cat.status || 'active',
      firstSubcategoryName: '',
    });
    setShowForm(true);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('image', file);
      const res = await uploadApi.uploadImage(fd);
      if (res?.url) {
        setForm((prev) => ({ ...prev, image: res.url }));
        toast.success('Image uploaded!');
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error(modalMode === 'sub' ? 'Please enter sub-category name' : 'Please enter category name');
      return;
    }

    if (modalMode === 'main' && !form.firstSubcategoryName.trim()) {
      toast.error('Please enter at least one Sub-Category name (mandatory)');
      return;
    }

    try {
      setSaving(true);
      if (modalMode === 'edit' && editingCat?._id) {
        const res = await adminApi.updateCategory(editingCat._id, {
          name: form.name.trim(),
          description: form.description.trim(),
          image: form.image.trim() || editingCat.image,
          status: form.status,
        });
        if (res?.success) {
          toast.success(res.message || 'Updated successfully');
          setShowForm(false);
          setEditingCat(null);
          invalidateT2CategoriesCache();
          fetchCategories();
        }
      } else if (modalMode === 'sub' && parentForSub?._id) {
        const res = await adminApi.createCategory({
          name: form.name.trim(),
          parent: parentForSub._id,
          description: form.description.trim(),
          image: form.image.trim(),
          status: form.status,
        });
        if (res?.success) {
          toast.success(res.message || `Sub-category "${form.name.trim()}" added!`);
          setShowForm(false);
          invalidateT2CategoriesCache();
          fetchCategories();
        }
      } else {
        const res = await adminApi.createCategory({
          name: form.name.trim(),
          description: form.description.trim(),
          image: form.image.trim(),
          status: form.status,
          firstSubcategoryName: form.firstSubcategoryName.trim(),
        });
        if (res?.success) {
          toast.success(res.message || `"${form.name.trim()}" created!`);
          setShowForm(false);
          invalidateT2CategoriesCache();
          fetchCategories();
        }
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat, isSub = false) => {
    const label = isSub ? 'sub-category' : 'category';
    if (!window.confirm(`Delete ${label} "${cat.name}"?`)) return;

    try {
      const res = await adminApi.deleteCategory(cat._id);
      if (res?.success) {
        toast.success(res.message || 'Deleted successfully');
        invalidateT2CategoriesCache();
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.message || `Cannot delete ${label}`);
    }
  };

  const modalTitle =
    modalMode === 'edit'
      ? editingCat?.parent
        ? `Edit Sub-Category: ${editingCat.name}`
        : `Edit Category: ${editingCat?.name}`
      : modalMode === 'sub'
      ? 'Add Sub-Category'
      : 'Add Main Category';

  return (
    <AdminLayout title="Categories">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
          <div>
            <h1 className="font-serif text-2xl font-bold text-brandText flex items-center gap-2">
              <Layers className="w-5 h-5 text-gold" />
              Categories
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchCategories}
              className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openAddMain}
              className="px-4 py-2 rounded-lg bg-primary hover:bg-secondary text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-gold" />
              <span>Add Category</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 font-bold">
              Main Categories
            </p>
            <p className="font-serif text-2xl font-bold text-brandText mt-0.5">
              {categories.length}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 font-bold">
              Sub-Categories
            </p>
            <p className="font-serif text-2xl font-bold text-amber-700 mt-0.5">
              {totalSubcategories}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 font-bold">
              Products Assigned
            </p>
            <p className="font-serif text-2xl font-bold text-primary mt-0.5">
              {totalProducts}
            </p>
          </div>
        </div>

        {/* Categories Card Grid */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-stone-400 text-xs font-bold">
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-stone-400 text-xs">
            No categories yet. Click &quot;Add Category&quot; to create your first Main Category and Sub-Category.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
              return (
                <div
                  key={cat._id}
                  className="bg-white rounded-2xl border border-stone-200/90 hover:border-gold/70 shadow-sm overflow-hidden flex flex-col transition-all"
                >
                  {/* Top Header with Image (click anywhere to open category products page) */}
                  <div
                    onClick={() => navigate(`/admin/categories/${encodeURIComponent(cat.slug)}`)}
                    className="flex gap-3 p-4 border-b border-stone-100 cursor-pointer hover:bg-cream/40 transition"
                  >
                    <div className="relative w-20 h-24 rounded-xl bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                      <img
                        src={cat.image || 'https://via.placeholder.com/200'}
                        alt={cat.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-lg font-bold text-stone-900 truncate hover:text-primary transition">
                            {cat.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase shrink-0 ${
                              cat.status === 'inactive'
                                ? 'bg-stone-200 text-stone-700'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {cat.status || 'active'}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                          {cat.description || 'No description added'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary font-bold text-[11px]">
                          <Package className="w-3 h-3" />
                          <span>{cat.productCount || 0} products</span>
                        </span>
                        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="p-1.5 rounded-lg text-stone-600 hover:text-primary hover:bg-stone-100 transition cursor-pointer"
                            title="Edit Category"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat, false)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete Category"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sub-Categories Section */}
                  <div className="p-4 flex-1 flex flex-col gap-2.5 bg-stone-50/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-stone-600 flex items-center gap-1">
                        <CornerDownRight className="w-3 h-3 text-gold-dark" />
                        Sub-Categories ({subs.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => openAddSub(cat)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary hover:bg-secondary text-white text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-gold" />
                        Add Sub-Category
                      </button>
                    </div>

                    {subs.length === 0 ? (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-medium">
                        No sub-categories yet. Products cannot be added to <strong>{cat.name}</strong> until you add at least one sub-category.
                      </div>
                    ) : (
                      <ul className="space-y-1.5">
                        {subs.map((sub) => (
                          <li
                            key={sub._id}
                            onClick={() =>
                              navigate(
                                `/admin/categories/${encodeURIComponent(cat.slug)}?subcategory=${encodeURIComponent(sub.slug)}`
                              )
                            }
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white border border-stone-200/80 hover:border-primary/50 hover:bg-cream/30 text-xs cursor-pointer transition"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <img
                                src={sub.image || cat.image || 'https://via.placeholder.com/40'}
                                alt={sub.name}
                                className="w-7 h-7 rounded object-cover border border-stone-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-stone-800 truncate leading-tight">
                                  {sub.name}
                                </p>
                                <p className="text-[10px] text-stone-400">
                                  {sub.productCount || 0} products
                                  {sub.status === 'inactive' ? ' • Inactive' : ''}
                                </p>
                              </div>
                            </div>
                            <div className="inline-flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => openEdit(sub, cat)}
                                className="p-1.5 rounded text-stone-500 hover:text-primary hover:bg-stone-100 cursor-pointer"
                                title="Edit Sub-Category"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(sub, true)}
                                className="p-1.5 rounded text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Delete Sub-Category"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Category or Sub-Category Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowForm(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-stone-200 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif text-lg font-bold text-stone-900">{modalTitle}</h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalMode === 'sub' && parentForSub && (
              <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                Parent Category: <span className="font-bold">{parentForSub.name}</span>
              </div>
            )}

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                {modalMode === 'sub' || editingCat?.parent ? 'Sub-Category Name *' : 'Main Category Name *'}
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder={
                  modalMode === 'sub'
                    ? 'e.g. Katan Silk, Organza, Georgette...'
                    : 'e.g. Banarasi, Kanjivaram, Bridal...'
                }
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm"
              />
            </div>

            {modalMode === 'main' && (
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  First Sub-Category Name * <span className="text-[10px] text-rose-600 font-bold">(Required)</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.firstSubcategoryName}
                  onChange={(e) => setForm((p) => ({ ...p, firstSubcategoryName: e.target.value }))}
                  placeholder="e.g. Pure Katan Silk"
                  className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                />
                <p className="text-[10px] text-stone-400 mt-1">
                  Sub-category is mandatory — you can add more sub-categories anytime from the card.
                </p>
              </div>
            )}

            <div>
              <label className="block font-bold text-stone-700 mb-1">Description</label>
              <textarea
                rows="2"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Short description..."
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Image</label>
              <input
                type="file"
                ref={fileRef}
                onChange={handlePhotoUpload}
                accept="image/*"
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="Image URL or upload from gallery"
                  className="flex-1 p-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Upload</span>
                </button>
              </div>
              {form.image && (
                <div className="relative inline-block mt-2">
                  <img
                    src={form.image}
                    alt="Preview"
                    className="h-20 w-20 object-cover rounded-lg border border-stone-200"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, image: '' }))}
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
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full p-2.5 border border-stone-300 rounded-lg bg-white"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg border border-stone-300 font-bold text-stone-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-primary hover:bg-secondary text-white font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {modalMode === 'edit'
                    ? 'Save Changes'
                    : modalMode === 'sub'
                    ? 'Add Sub-Category'
                    : 'Create Category'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCategories;
