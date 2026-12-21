import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { categoryApi, adminApi, uploadApi } from '../../services/api.js';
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
} from 'lucide-react';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', image: '', status: 'active' });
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

  const totalProducts = categories.reduce((sum, c) => sum + (c.productCount || 0), 0);

  const openAdd = () => {
    setEditingCat(null);
    setForm({ name: '', description: '', image: '', status: 'active' });
    setShowForm(true);
  };

  const openEdit = (cat) => {
    setEditingCat(cat);
    setForm({
      name: cat.name || '',
      description: cat.description || '',
      image: cat.image || '',
      status: cat.status || 'active',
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
        toast.success('Category image uploaded!');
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
      toast.error('Please enter a category name');
      return;
    }

    try {
      setSaving(true);
      if (editingCat?._id) {
        const res = await adminApi.updateCategory(editingCat._id, {
          name: form.name.trim(),
          description: form.description.trim(),
          image: form.image.trim() || editingCat.image,
          status: form.status,
        });
        if (res?.success) {
          toast.success('Category updated successfully');
          setShowForm(false);
          setEditingCat(null);
          fetchCategories();
        }
      } else {
        const res = await adminApi.createCategory({
          name: form.name.trim(),
          description: form.description.trim(),
          image: form.image.trim(),
          status: form.status,
        });
        if (res?.success) {
          toast.success(`"${form.name.trim()}" category created!`);
          setShowForm(false);
          fetchCategories();
        }
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    const warn =
      (cat.productCount || 0) > 0
        ? `This category has ${cat.productCount} products. Move them first or delete anyway?`
        : `Delete category "${cat.name}"?`;
    if (!window.confirm(warn)) return;

    try {
      const res = await adminApi.deleteCategory(cat._id);
      if (res?.success) {
        toast.success('Category deleted');
        fetchCategories();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete category');
    }
  };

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
            <p className="text-xs text-brandText-muted">
              Create &amp; manage product categories. Every category created here appears in Add Product.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchCategories}
              className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-lg bg-primary hover:bg-secondary text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow transition"
            >
              <Plus className="w-4 h-4 text-gold" />
              <span>Add Category</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 rounded-xl bg-white border border-stone-200 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-stone-500 font-bold">
              Total Categories
            </p>
            <p className="font-serif text-2xl font-bold text-brandText mt-0.5">
              {categories.length}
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
            No categories yet. Click &quot;Add Category&quot; to create your first category.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="group bg-white rounded-2xl border border-stone-200/90 hover:border-gold/70 shadow-sm hover:shadow-md overflow-hidden flex flex-col transition-all"
              >
                {/* Cover Image */}
                <div className="relative h-48 bg-stone-100 overflow-hidden">
                  <img
                    src={cat.image || 'https://via.placeholder.com/400'}
                    alt={cat.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  <span
                    className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shadow-sm ${
                      cat.status === 'inactive'
                        ? 'bg-stone-800/85 text-stone-200'
                        : 'bg-emerald-600/95 text-white'
                    }`}
                  >
                    {cat.status || 'active'}
                  </span>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-base font-bold text-stone-900 truncate">
                      {cat.name}
                    </h3>
                    <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5 min-h-[2rem]">
                      {cat.description || 'No description added'}
                    </p>
                  </div>

                  {/* Product Count & Actions */}
                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                    <Link
                      to={`/client/products?category=${encodeURIComponent(cat.slug)}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 hover:bg-primary/20 text-primary font-bold text-[11px] transition"
                      title={`View ${cat.name} products`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>{cat.productCount || 0} products</span>
                    </Link>

                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="p-1.5 rounded-lg text-stone-600 hover:text-primary hover:bg-stone-100 transition"
                        title="Edit Category"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
                        title="Delete Category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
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
              <h3 className="font-serif text-lg font-bold text-stone-900">
                {editingCat ? 'Edit Category' : 'Add New Category'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Category Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Organza Silk, Paithani, Sweater..."
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Description</label>
              <textarea
                rows="2"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Short description for this category..."
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Category Image</label>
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
                  className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold flex items-center gap-1.5 shrink-0"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Upload</span>
                </button>
              </div>
              {form.image && (
                <img
                  src={form.image}
                  alt="Preview"
                  className="mt-2 h-20 w-20 object-cover rounded-lg border border-stone-200"
                />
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
                className="px-4 py-2 rounded-lg border border-stone-300 font-bold text-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-primary hover:bg-secondary text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingCat ? 'Save Changes' : 'Create Category'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCategories;
