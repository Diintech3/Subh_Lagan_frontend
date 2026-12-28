import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { productApi, categoryApi, adminApi, uploadApi } from '../../services/api.js';
import { formatPrice } from '../../utils/formatters.js';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Sparkles,
  ExternalLink,
  PackagePlus,
  Layers,
  RotateCcw,
  Upload,
  Loader2,
  ArrowLeft,
} from 'lucide-react';

const AdminProducts = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const requestedCategory = searchParams.get('category');
  const requestedSubcategory = searchParams.get('subcategory');
  const requestedEditId = searchParams.get('edit');

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(
    requestedTab === 'add' ? 'all' : requestedCategory || 'all'
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState(
    requestedTab === 'add' ? 'all' : requestedSubcategory || 'all'
  );
  const [stockFilter, setStockFilter] = useState('all');

  // Default to 'inventory' so all uploaded sarees are immediately visible!
  const [activeTab, setActiveTab] = useState(
    requestedTab === 'add' || requestedEditId ? 'add' : 'inventory'
  );
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);

  // Sync category/subcategory filter if URL changes (only in inventory view)
  useEffect(() => {
    if (requestedTab === 'add' || requestedEditId) return;
    if (requestedCategory) {
      setSelectedCategory(requestedCategory);
      setActiveTab('inventory');
    }
    setSelectedSubcategory(requestedSubcategory || 'all');
  }, [requestedCategory, requestedSubcategory, requestedTab, requestedEditId]);

  // Form State (Title, Category, Price, Discount Price, Stock, Specs, Description, Highlights)
  const initialForm = {
    name: '',
    category: '',
    subcategory: '',
    price: '',
    discountPrice: '',
    stock: '10',
    fabric: 'Pure Silk',
    color: '',
    occasion: '',
    sareeLength: '5.5 Meters',
    blouseDetails: '0.8 Meters Running Blouse Piece Included',
    description: '',
    isBestSeller: false,
    isNewArrival: true,
    isBridal: false,
    isFeatured: false,
  };
  const [formData, setFormData] = useState(initialForm);

  // Multi-Photo Gallery Upload State (up to 5 photos per product)
  const MAX_IMAGES = 5;
  const [images, setImages] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  const fetchCategories = async () => {
    try {
      const res = await categoryApi.getCategories();
      if (res.success && res.categories) {
        setCategories(res.categories);
        if (!requestedEditId && !formData.category && res.categories.length > 0) {
          const pickedCat =
            (requestedTab === 'add' && requestedCategory
              ? res.categories.find(
                  (c) => c._id === requestedCategory || c.slug === requestedCategory
                )
              : null) || res.categories[0];
          const pickedSub =
            (requestedTab === 'add' && requestedSubcategory
              ? pickedCat.subcategories?.find(
                  (s) => s._id === requestedSubcategory || s.slug === requestedSubcategory
                )
              : null) || pickedCat.subcategories?.[0];
          setFormData((prev) => ({
            ...prev,
            category: pickedCat._id,
            subcategory: pickedSub?._id || '',
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = { limit: 100 };
      if (search.trim()) params.search = search.trim();
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (selectedSubcategory !== 'all') params.subcategory = selectedSubcategory;

      if (user && user.storeName) {
        params.store = user.storeName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
      } else {
        params.store = 'subh-lagan';
      }

      const res = await productApi.getProducts(params);
      if (res.success) {
        let list = res.products;
        if (stockFilter === 'low') {
          list = list.filter((p) => p.stock <= 5);
        } else if (stockFilter === 'out') {
          list = list.filter((p) => p.stock === 0);
        }
        setProducts(list);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to fetch saree products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, selectedSubcategory, stockFilter]);

  // Open specific product straight into Edit Form when ?edit=<id> is passed (e.g. from /admin/categories/:slug)
  useEffect(() => {
    if (!requestedEditId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await productApi.getProduct(requestedEditId);
        if (!cancelled && res?.success && res.product) {
          handleOpenEdit(res.product);
        }
      } catch (err) {
        if (!cancelled) toast.error(err.message || 'Could not load product for editing');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [requestedEditId]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    const firstCat = categories[0];
    setFormData({
      ...initialForm,
      category: firstCat?._id || '',
      subcategory: firstCat?.subcategories?.[0]?._id || '',
    });
    setImages([]);
    setActiveTab('add');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEdit = (prod) => {
    setEditingProduct(prod);
    const catId = prod.category?._id || prod.category || '';
    const subId = prod.subcategory?._id || prod.subcategory || '';
    setFormData({
      name: prod.name || '',
      category: catId,
      subcategory: subId,
      price: prod.price || '',
      discountPrice: prod.discountPrice || '',
      stock: prod.stock !== undefined && prod.stock !== null ? String(prod.stock) : '10',
      fabric: prod.fabric || 'Pure Silk',
      color: prod.color || '',
      occasion: prod.occasion || '',
      sareeLength: prod.sareeLength || '5.5 Meters',
      blouseDetails: prod.blouseDetails || '',
      description: prod.description || '',
      isBestSeller: Boolean(prod.isBestSeller),
      isNewArrival: Boolean(prod.isNewArrival),
      isBridal: Boolean(prod.isBridal),
      isFeatured: Boolean(prod.isFeatured),
    });
    setImages(Array.isArray(prod.images) ? prod.images.filter(Boolean).slice(0, MAX_IMAGES) : []);
    setActiveTab('add');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingProduct(null);
    const firstCat = categories[0];
    setFormData({
      ...initialForm,
      category: firstCat?._id || '',
      subcategory: firstCat?.subcategories?.[0]?._id || '',
    });
    setImages([]);
  };

  const handleFileUpload = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} photos allowed per product.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const filesToUpload = selectedFiles.slice(0, remaining);
    if (selectedFiles.length > remaining) {
      toast(`Only ${remaining} more photo${remaining === 1 ? '' : 's'} added (max ${MAX_IMAGES}).`);
    }

    try {
      setUploadingImage(true);
      const uploadedUrls = [];
      for (const file of filesToUpload) {
        const fd = new FormData();
        fd.append('image', file);
        const res = await uploadApi.uploadImage(fd);
        if (res && res.url) {
          uploadedUrls.push(res.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setImages((prev) => [...prev, ...uploadedUrls].slice(0, MAX_IMAGES));
        toast.success(
          `${uploadedUrls.length} photo${uploadedUrls.length === 1 ? '' : 's'} uploaded successfully!`
        );
      }
    } catch (err) {
      toast.error('Upload failed: ' + (err.message || 'Error'));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSetCoverImage = (idx) => {
    if (idx === 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [picked] = next.splice(idx, 1);
      next.unshift(picked);
      return next;
    });
    toast.success('Main cover photo updated!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price || !formData.category || !formData.subcategory) {
      toast.error('Title, Price, Main Category, and Sub-Category are all required');
      return;
    }

    try {
      setSaving(true);
      const chosenCat = categories.find(c => c._id === formData.category || c.slug === formData.category);
      const catSlug = chosenCat?.slug || '';

      const categoryFallbacks = {
        'banarasi': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80',
        'kanjivaram': 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1000&q=80',
        'bridal-couture': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80',
        'pure-silk': 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=1000&q=80',
      };
      const fallbackImg = chosenCat?.image || categoryFallbacks[catSlug] || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80';
      const finalImages = images.length > 0 ? images : [fallbackImg];

      const parsedStock = formData.stock === '' ? 10 : Math.max(0, Number(formData.stock));
      const payload = {
        name: formData.name,
        category: formData.category,
        subcategory: formData.subcategory,
        price: Number(formData.price),
        discountPrice: formData.discountPrice ? Number(formData.discountPrice) : undefined,
        sku: editingProduct?.sku || `SLS-${Date.now().toString(36).toUpperCase()}`,
        stock: Number.isNaN(parsedStock) ? 10 : parsedStock,
        fabric: (formData.fabric || '').trim() || editingProduct?.fabric || 'Pure Silk',
        color: (formData.color || '').trim(),
        occasion: (formData.occasion || '').trim(),
        sareeLength: (formData.sareeLength || '').trim(),
        blouseDetails: (formData.blouseDetails || '').trim(),
        description: (formData.description || '').trim() || editingProduct?.description || `${formData.name} - Handcrafted luxury saree collection`,
        images: finalImages,
        isBestSeller: Boolean(formData.isBestSeller),
        isNewArrival: Boolean(formData.isNewArrival),
        isBridal: Boolean(formData.isBridal),
        isFeatured: Boolean(formData.isFeatured),
        storeSlug: (!user?.storeName || user.storeName.toLowerCase().includes('subh lagan') || user.email?.includes('subhlagan') || user.role === 'admin' || user.role === 'superadmin')
          ? 'subh-lagan'
          : (user.storeSlug || user.storeName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')),
        storeName: (!user?.storeName || user.storeName.toLowerCase().includes('subh lagan') || user.email?.includes('subhlagan'))
          ? 'Subh Lagan Sarees'
          : (user.storeName || 'Subh Lagan Sarees'),
      };

      if (editingProduct) {
        const res = await adminApi.updateProduct(editingProduct._id, payload);
        if (res.success) {
          toast.success('Saree product updated successfully');
          setEditingProduct(null);
          const firstCat = categories[0];
          setFormData({
            ...initialForm,
            category: firstCat?._id || '',
            subcategory: firstCat?.subcategories?.[0]?._id || '',
          });
          setImages([]);
          fetchProducts();
          setActiveTab('inventory');
        }
      } else {
        const res = await adminApi.createProduct(payload);
        if (res.success) {
          toast.success('New saree product published successfully');
          const firstCat = categories[0];
          setFormData({
            ...initialForm,
            category: firstCat?._id || '',
            subcategory: firstCat?.subcategories?.[0]?._id || '',
          });
          setImages([]);
          fetchProducts();
          setActiveTab('inventory');
        }
      }
    } catch (err) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove "${name}" from the catalog?`)) {
      return;
    }
    try {
      const res = await adminApi.deleteProduct(id);
      if (res.success) {
        toast.success('Product deleted successfully');
        fetchProducts();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete product');
    }
  };

  return (
    <AdminLayout title="Products">
      <div className="space-y-5">
        {/* ADD / EDIT PRODUCT FORM */}
        {activeTab === 'add' && (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-[#2B0A13] via-[#3E101D] to-[#2B0A13] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 bg-gold/20 text-gold text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full mb-1 border border-gold/30">
                  <Sparkles className="w-3 h-3 text-gold" />
                  Product Form
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-cream">
                  {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add Product'}
                </h2>
                <p className="text-xs text-stone-300 mt-0.5">
                  Enter product title, choose category, set pricing &amp; stock, and upload photo.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                {editingProduct && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-cream rounded-lg text-xs font-bold border border-white/20 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-gold" />
                    Add New Instead
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setActiveTab('inventory');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gold hover:bg-gold-light text-primary rounded-lg text-xs font-extrabold transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Products
                </button>
              </div>
            </div>

            {/* Direct Form */}
            <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-5 text-xs">
              {/* Row 1: Name, Main Category & Sub-Category (mandatory) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Saree Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Royal Crimson Banarasi Katan Silk Saree"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Main Category *
                  </label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => {
                      const nextCatId = e.target.value;
                      const found = categories.find((c) => c._id === nextCatId);
                      setFormData({
                        ...formData,
                        category: nextCatId,
                        subcategory: found?.subcategories?.[0]?._id || '',
                      });
                    }}
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white text-sm font-medium"
                  >
                    <option value="" disabled>
                      Select Category
                    </option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Sub-Category *
                  </label>
                  {(() => {
                    const activeCatObj = categories.find((c) => c._id === formData.category);
                    const subList = activeCatObj?.subcategories || [];
                    if (formData.category && subList.length === 0) {
                      return (
                        <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-[11px] text-amber-900">
                          No sub-category yet for <strong>{activeCatObj?.name}</strong>.{' '}
                          <a href="/admin/categories" className="font-bold underline text-primary">
                            Create one first
                          </a>
                        </div>
                      );
                    }
                    return (
                      <select
                        required
                        value={formData.subcategory}
                        onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                        className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white text-sm font-medium"
                      >
                        <option value="" disabled>
                          Select Sub-Category
                        </option>
                        {subList.map((sub) => (
                          <option key={sub._id} value={sub._id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    );
                  })()}
                </div>
              </div>

              {/* Row 2: Price, Selling Price, Stock & Fabric */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    MRP Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="24999"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.discountPrice}
                    onChange={(e) => setFormData({ ...formData, discountPrice: e.target.value })}
                    placeholder="19999"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    placeholder="10"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Fabric / Material
                  </label>
                  <input
                    type="text"
                    value={formData.fabric}
                    onChange={(e) => setFormData({ ...formData, fabric: e.target.value })}
                    placeholder="e.g. Pure Katan Silk"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>
              </div>

              {/* Row 2.4: Additional Dynamic Specifications */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Colour
                  </label>
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="e.g. Emerald Green"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Occasion
                  </label>
                  <input
                    type="text"
                    value={formData.occasion}
                    onChange={(e) => setFormData({ ...formData, occasion: e.target.value })}
                    placeholder="e.g. Bridal, Festive"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Saree Length
                  </label>
                  <input
                    type="text"
                    value={formData.sareeLength}
                    onChange={(e) => setFormData({ ...formData, sareeLength: e.target.value })}
                    placeholder="e.g. 5.5 Meters"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Blouse Piece Details
                  </label>
                  <input
                    type="text"
                    value={formData.blouseDetails}
                    onChange={(e) => setFormData({ ...formData, blouseDetails: e.target.value })}
                    placeholder="e.g. 0.8m Silk Blouse Included"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                  />
                </div>
              </div>

              {/* Row 2.5: Description */}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Product Description
                </label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe weave, zari work, blouse piece, and occasion..."
                  className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-medium"
                />
              </div>

              {/* Row 2.6: Homepage Highlight Checkboxes */}
              <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-3.5">
                <p className="font-semibold text-stone-800 mb-2">
                  Homepage Highlights (Optional)
                </p>
                <div className="flex flex-wrap gap-4 text-xs">
                  {[
                    { key: 'isBestSeller', label: 'Best Seller' },
                    { key: 'isNewArrival', label: 'New Arrival' },
                    { key: 'isBridal', label: 'Bridal Couture' },
                    { key: 'isFeatured', label: 'Trending / Featured' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="inline-flex items-center gap-2 cursor-pointer font-semibold text-stone-700"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(formData[item.key])}
                        onChange={(e) =>
                          setFormData({ ...formData, [item.key]: e.target.checked })
                        }
                        className="w-4 h-4 rounded accent-primary cursor-pointer"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Row 3: Multi-Photo Upload from Gallery (up to 5 photos) */}
              <div className="bg-stone-50/80 p-4 rounded-xl border border-stone-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block font-semibold text-stone-800">
                    Saree Photos (Up to {MAX_IMAGES} Photos)
                  </label>
                  <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    {images.length} / {MAX_IMAGES} uploaded
                  </span>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  multiple
                  className="hidden"
                />

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className={`relative rounded-xl overflow-hidden bg-white border ${
                          idx === 0 ? 'border-primary ring-1 ring-primary/30' : 'border-stone-200'
                        } shadow-sm flex flex-col`}
                      >
                        <div className="relative aspect-[3/4] bg-stone-100">
                          <img
                            src={url}
                            alt={`Product photo ${idx + 1}`}
                            className="w-full h-full object-cover object-top"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-primary text-white text-[9px] font-bold uppercase tracking-wider shadow">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer"
                            title="Remove photo"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        {idx !== 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetCoverImage(idx)}
                            className="py-1.5 text-[10px] font-bold text-primary hover:bg-primary/5 border-t border-stone-100 transition cursor-pointer"
                          >
                            Set as Cover
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {images.length < MAX_IMAGES && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-primary hover:bg-secondary text-white font-bold text-xs rounded-xl shadow-sm transition active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      {uploadingImage ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-gold" />
                          <span>Uploading Photos...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 text-gold" />
                          <span>
                            {images.length === 0 ? 'Upload Photos from Gallery' : 'Add More Photos'}
                          </span>
                        </>
                      )}
                    </button>
                    <span className="text-[11px] text-stone-500">
                      Select 1 to {MAX_IMAGES - images.length} more photo{MAX_IMAGES - images.length === 1 ? '' : 's'} (first photo becomes Cover)
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setFormData({
                      ...initialForm,
                      category: categories[0]?._id || '',
                    });
                    setImages([]);
                  }}
                  className="px-4 py-2.5 border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50 font-medium"
                >
                  Clear Form
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-primary hover:bg-secondary text-white rounded-lg font-bold shadow-md flex items-center gap-2 text-xs uppercase tracking-wider transition-all"
                >
                  {saving && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {editingProduct ? 'Save Product Changes' : '✨ Publish Saree Product'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: INVENTORY & CATALOG LIST */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            {/* Header Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-stone-200/80 shadow-sm">
              <div className="flex-1 flex flex-wrap items-center gap-3">
                {/* Search Input */}
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Search by name, SKU..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                {/* Category Dropdown */}
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedCategory(val);
                    setSelectedSubcategory('all');
                    const next = new URLSearchParams(searchParams);
                    if (val === 'all') next.delete('category');
                    else next.set('category', val);
                    next.delete('subcategory');
                    setSearchParams(next, { replace: true });
                  }}
                  className="py-2 px-3 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                {/* Sub-Category Dropdown (shown when a Main Category is selected) */}
                {selectedCategory !== 'all' && (() => {
                  const activeCat = categories.find((c) => c.slug === selectedCategory);
                  const subs = activeCat?.subcategories || [];
                  if (subs.length === 0) return null;
                  return (
                    <select
                      value={selectedSubcategory}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedSubcategory(val);
                        const next = new URLSearchParams(searchParams);
                        if (val === 'all') next.delete('subcategory');
                        else next.set('subcategory', val);
                        setSearchParams(next, { replace: true });
                      }}
                      className="py-2 px-3 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                    >
                      <option value="all">All {activeCat?.name} Sub-Categories</option>
                      {subs.map((sub) => (
                        <option key={sub._id} value={sub.slug}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  );
                })()}

                {/* Stock Filter */}
                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value)}
                  className="py-2 px-3 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                >
                  <option value="all">All Stock Status</option>
                  <option value="low">Low Stock (≤ 5)</option>
                  <option value="out">Out of Stock (0)</option>
                </select>
              </div>

              <button
                onClick={handleOpenAdd}
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-secondary text-white font-extrabold px-4 py-2.5 rounded-lg text-xs tracking-wider uppercase transition-all shadow-md shrink-0"
              >
                <Plus className="w-4 h-4 text-white stroke-[3]" />
                Add Product
              </button>
            </div>

            {/* Product Table */}
            <div className="bg-white rounded-xl border border-stone-200/90 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-700 uppercase tracking-wider font-extrabold border-b border-stone-200">
                    <tr>
                      <th className="py-3.5 px-4 font-extrabold">Saree & SKU</th>
                      <th className="py-3.5 px-4 font-extrabold">Category</th>
                      <th className="py-3.5 px-4 font-extrabold">Price / Discount</th>
                      <th className="py-3.5 px-4 font-extrabold">Stock Status</th>
                      <th className="py-3.5 px-4 font-extrabold">Highlights</th>
                      <th className="py-3.5 px-4 text-right font-extrabold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-medium">
                    {loading ? (
                      <tr>
                        <td colSpan="6" className="py-12 text-center text-stone-400 font-bold">
                          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                          Loading saree inventory...
                        </td>
                      </tr>
                    ) : products.length > 0 ? (
                      products.map((prod) => (
                        <tr key={prod._id} className="hover:bg-stone-50/80 transition-colors">
                          {/* Saree & SKU */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={prod.images?.[0] || 'https://via.placeholder.com/60'}
                                alt={prod.name}
                                className="w-12 h-14 object-cover rounded shadow-sm border border-stone-200 shrink-0"
                              />
                              <div>
                                <p className="font-extrabold text-stone-950 text-sm max-w-[220px] truncate leading-tight">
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

                          {/* Category */}
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-stone-900 text-xs block">
                              {prod.category?.name || 'Unassigned'}
                            </span>
                            {prod.subcategory?.name ? (
                              <span className="text-[10px] font-semibold text-primary">
                                {prod.subcategory.name}
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-amber-700">
                                Needs Sub-Category
                              </span>
                            )}
                          </td>

                          {/* Price */}
                          <td className="py-3.5 px-4">
                            <p className="font-extrabold text-stone-950 text-xs">
                              {formatPrice(prod.discountPrice || prod.price)}
                            </p>
                            {prod.discountPrice && (
                              <p className="text-[10px] text-stone-400 line-through">
                                {formatPrice(prod.price)}
                              </p>
                            )}
                          </td>

                          {/* Stock */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-1 rounded text-xs font-extrabold ${
                                prod.stock <= 0
                                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                  : prod.stock <= 5
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                              }`}
                            >
                              {prod.stock <= 0 ? 'Out of Stock' : `${prod.stock} in stock`}
                            </span>
                          </td>

                          {/* Highlights */}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1 max-w-[160px]">
                              {prod.isBridal && (
                                <span className="px-2 py-0.5 rounded bg-primary text-white text-[10px] font-extrabold uppercase">
                                  Bridal
                                </span>
                              )}
                              {prod.isBestSeller && (
                                <span className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-extrabold uppercase">
                                  Best Seller
                                </span>
                              )}
                              {prod.isFeatured && (
                                <span className="px-2 py-0.5 rounded bg-gold text-primary text-[10px] font-extrabold uppercase">
                                  Featured
                                </span>
                              )}
                              {prod.isNewArrival && (
                                <span className="px-2 py-0.5 rounded bg-blue-700 text-white text-[10px] font-extrabold uppercase">
                                  New
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEdit(prod)}
                                title="Edit Saree Details"
                                className="p-1.5 text-stone-600 hover:text-primary hover:bg-stone-100 rounded transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(prod._id, prod.name)}
                                title="Remove from Catalog"
                                className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="py-12 text-center text-stone-400">
                          No sarees match your current search and filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminProducts;
