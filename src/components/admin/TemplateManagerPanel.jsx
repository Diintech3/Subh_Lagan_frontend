import React, { useEffect, useState } from 'react';
import {
  LayoutTemplate,
  Plus,
  Edit3,
  Trash2,
  Star,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Store as StoreIcon,
  RefreshCw,
  X,
  Save,
  Eye,
} from 'lucide-react';
import { templateApi, storeApi } from '../../services/api.js';
import toast from 'react-hot-toast';

const STORE_TYPES = [
  { key: 'all', label: 'All Types' },
  { key: 'saree', label: 'E-Commerce (Saree / Clothing)' },
  { key: 'hair', label: 'Salon / Hair' },
  { key: 'jewellery', label: 'Jewellers' },
  { key: 'general', label: 'General' },
];

const EMPTY_FORM = {
  key: '',
  name: '',
  description: '',
  storeType: 'saree',
  previewImage: '',
  tags: '',
  status: 'active',
  isDefault: false,
  isAvailableForClients: true,
  sortOrder: 0,
  version: '1.0.0',
};

const TemplateManagerPanel = () => {
  const [templates, setTemplates] = useState([]);
  const [stores, setStores] = useState([]);
  const [typeFilter, setTypeFilter] = useState('saree');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Per-store assignment dropdown state
  const [pendingAssign, setPendingAssign] = useState({});

  const loadData = async () => {
    try {
      setLoading(true);
      const [tplRes, storeRes] = await Promise.all([
        templateApi.getTemplates({ includeAll: 'true' }),
        storeApi.getStores(),
      ]);
      if (tplRes?.success) setTemplates(tplRes.templates || []);
      if (storeRes?.success) {
        const list = storeRes.stores || [];
        setStores(list);
        const map = {};
        list.forEach((s) => {
          map[s._id] = s.activeTemplateKey || 'saree-t1';
        });
        setPendingAssign(map);
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTemplates =
    typeFilter === 'all'
      ? templates
      : templates.filter((t) => t.storeType === typeFilter);

  const filteredStores =
    typeFilter === 'all'
      ? stores
      : stores.filter((s) => (s.storeType || 'saree') === typeFilter);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      storeType: typeFilter === 'all' ? 'saree' : typeFilter,
      sortOrder: filteredTemplates.length + 1,
    });
    setModalOpen(true);
  };

  const openEdit = (tpl) => {
    setEditing(tpl);
    setForm({
      key: tpl.key || '',
      name: tpl.name || '',
      description: tpl.description || '',
      storeType: tpl.storeType || 'saree',
      previewImage: tpl.previewImage || '',
      tags: Array.isArray(tpl.tags) ? tpl.tags.join(', ') : '',
      status: tpl.status || 'active',
      isDefault: Boolean(tpl.isDefault),
      isAvailableForClients: tpl.isAvailableForClients !== false,
      sortOrder: tpl.sortOrder || 0,
      version: tpl.version || '1.0.0',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        const res = await templateApi.updateTemplate(editing._id, form);
        if (res?.success) {
          toast.success('Template updated successfully');
          setModalOpen(false);
          await loadData();
        }
      } else {
        const res = await templateApi.createTemplate(form);
        if (res?.success) {
          toast.success('Template created successfully');
          setModalOpen(false);
          await loadData();
        }
      }
    } catch (err) {
      toast.error(err?.message || 'Could not save template');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (tpl) => {
    const nextStatus = tpl.status === 'active' ? 'inactive' : 'active';
    try {
      setBusyId(tpl._id);
      const res = await templateApi.updateTemplate(tpl._id, { status: nextStatus });
      if (res?.success) {
        toast.success(`${tpl.name} marked ${nextStatus}`);
        await loadData();
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to update status');
    } finally {
      setBusyId('');
    }
  };

  const handleToggleClientAvailability = async (tpl) => {
    try {
      setBusyId(tpl._id);
      const res = await templateApi.updateTemplate(tpl._id, {
        isAvailableForClients: !tpl.isAvailableForClients,
      });
      if (res?.success) {
        toast.success(
          !tpl.isAvailableForClients
            ? 'Template visible to shop owners'
            : 'Template hidden from shop owners'
        );
        await loadData();
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to update visibility');
    } finally {
      setBusyId('');
    }
  };

  const handleSetDefault = async (tpl) => {
    try {
      setBusyId(tpl._id);
      const res = await templateApi.setDefaultTemplate(tpl._id);
      if (res?.success) {
        toast.success(res.message || 'Default template updated');
        await loadData();
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to set default');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (tpl) => {
    if (!window.confirm(`Delete template "${tpl.name}"? Stores using it will fall back to default.`)) {
      return;
    }
    try {
      setBusyId(tpl._id);
      const res = await templateApi.deleteTemplate(tpl._id);
      if (res?.success) {
        toast.success('Template deleted');
        await loadData();
      }
    } catch (err) {
      toast.error(err?.message || 'Delete failed');
    } finally {
      setBusyId('');
    }
  };

  const handleAssignToStore = async (store) => {
    const templateKey = pendingAssign[store._id] || 'saree-t1';
    try {
      setBusyId(store._id);
      const res = await storeApi.updateStoreTemplate(store._id, templateKey);
      if (res?.success) {
        toast.success(`${store.name} → ${templateKey}`);
        await loadData();
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to assign template');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-gold-dark" />
            Template Management
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Manage storefront designs per business type (E-Commerce, Salon, Jewellers) & assign templates to shops.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-bold flex items-center gap-1.5 shadow transition"
          >
            <Plus className="w-4 h-4" />
            Add Template
          </button>
        </div>
      </div>

      {/* Store Type Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STORE_TYPES.map((st) => {
          const count =
            st.key === 'all'
              ? templates.length
              : templates.filter((t) => t.storeType === st.key).length;
          return (
            <button
              key={st.key}
              type="button"
              onClick={() => setTypeFilter(st.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
                typeFilter === st.key
                  ? 'bg-[#2B0A13] text-gold border-gold/40 shadow'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-gold/40'
              }`}
            >
              <span>{st.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  typeFilter === st.key ? 'bg-gold/20 text-gold' : 'bg-stone-100 text-stone-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-stone-500 bg-white rounded-2xl border border-stone-200">
          Loading templates...
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="py-14 text-center bg-white rounded-2xl border border-dashed border-stone-300 space-y-2">
          <LayoutTemplate className="w-8 h-8 text-stone-300 mx-auto" />
          <p className="text-sm font-bold text-stone-700">No templates added for this type yet</p>
          <p className="text-xs text-stone-500">
            Currently focusing on E-Commerce (Saree / Clothing). Add templates for other types anytime.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTemplates.map((tpl) => {
            const isBusy = busyId === tpl._id;
            return (
              <div
                key={tpl._id}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col"
              >
                {/* Preview Image */}
                <div className="relative h-48 bg-stone-100 overflow-hidden">
                  {tpl.previewImage ? (
                    <img
                      src={tpl.previewImage}
                      alt={tpl.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                      <LayoutTemplate className="w-10 h-10" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {tpl.isDefault && (
                      <span className="px-2 py-0.5 rounded-full bg-gold text-stone-950 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow">
                        <Star className="w-3 h-3 fill-current" />
                        Default
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow ${
                        tpl.status === 'active'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-700 text-white'
                      }`}
                    >
                      {tpl.status}
                    </span>
                  </div>

                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white font-mono text-[10px]">
                    {tpl.key}
                  </span>
                </div>

                {/* Info */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-base font-bold text-stone-900">
                        {tpl.name}
                      </h3>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-stone-100 text-stone-600 shrink-0">
                        {tpl.storeType}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                      {tpl.description || 'No description provided.'}
                    </p>
                  </div>

                  {Array.isArray(tpl.tags) && tpl.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {tpl.tags.map((tag, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-cream text-primary font-semibold border border-gold/25"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-stone-100 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">
                        Shops using: <strong className="text-stone-900">{tpl.storesUsingCount || 0}</strong>
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleClientAvailability(tpl)}
                        className={`font-bold underline ${
                          tpl.isAvailableForClients ? 'text-emerald-700' : 'text-stone-400'
                        }`}
                      >
                        {tpl.isAvailableForClients ? 'Visible to Clients' : 'Hidden from Clients'}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <a
                        href={`/?previewTemplate=${encodeURIComponent(tpl.key)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </a>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEdit(tpl)}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>

                      {!tpl.isDefault && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSetDefault(tpl)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold flex items-center gap-1 border border-amber-200"
                          >
                            <Star className="w-3 h-3" />
                            Set Default
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(tpl)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                              tpl.status === 'active'
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {tpl.status === 'active' ? (
                              <>
                                <XCircle className="w-3 h-3" /> Deactivate
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Activate
                              </>
                            )}
                          </button>
                        </>
                      )}

                      {!tpl.isDefault && tpl.key !== 'saree-t1' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(tpl)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 ml-auto"
                          title="Delete Template"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Assign Template to Individual Shops */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-stone-900 flex items-center gap-2">
              <StoreIcon className="w-4 h-4 text-gold-dark" />
              Assign Template to Individual Shops
            </h3>
            <p className="text-xs text-stone-500">
              Each shop can only receive active templates matching its store type.
            </p>
          </div>
          <span className="text-xs font-bold text-stone-500">
            {filteredStores.length} shop{filteredStores.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Shop</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Current Active</th>
                <th className="py-3 px-4">Assign Template</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredStores.map((s) => {
                const st = s.storeType || 'saree';
                const compatible = templates.filter(
                  (t) => t.storeType === st && t.status === 'active'
                );
                const selectedKey = pendingAssign[s._id] || s.activeTemplateKey || 'saree-t1';
                const changed = selectedKey !== (s.activeTemplateKey || 'saree-t1');
                const storeUrl = s.isDefault ? '/' : `/store/${s.slug}`;

                return (
                  <tr key={s._id} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4">
                      <div className="font-bold text-stone-900">{s.name}</div>
                      <div className="text-[11px] text-stone-500 font-mono">/{s.slug}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 uppercase text-[10px] font-bold">
                        {st}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[11px] font-bold text-primary">
                        {s.activeTemplateKey || 'saree-t1'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={selectedKey}
                        onChange={(e) =>
                          setPendingAssign((prev) => ({ ...prev, [s._id]: e.target.value }))
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-800 focus:outline-none focus:border-gold"
                        disabled={compatible.length === 0}
                      >
                        {compatible.length === 0 ? (
                          <option value={s.activeTemplateKey || 'saree-t1'}>
                            No active templates for {st}
                          </option>
                        ) : (
                          compatible.map((t) => (
                            <option key={t.key} value={t.key}>
                              {t.name} ({t.key})
                            </option>
                          ))
                        )}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={storeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-primary hover:border-gold"
                          title="Open Live Shop"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          disabled={!changed || busyId === s._id}
                          onClick={() => handleAssignToStore(s)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                            changed
                              ? 'bg-primary text-white hover:bg-primary-dark'
                              : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                          }`}
                        >
                          <Save className="w-3 h-3" />
                          {busyId === s._id ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredStores.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-stone-400">
                    No shops found for this business type.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg border border-stone-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-[#2B0A13] text-white flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">
                {editing ? 'Edit Template' : 'Add New Template'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-white/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Template Key *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editing)}
                    value={form.key}
                    onChange={(e) => setForm((p) => ({ ...p, key: e.target.value }))}
                    placeholder="e.g. saree-t3"
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg font-mono disabled:bg-stone-100"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Store Type *</label>
                  <select
                    value={form.storeType}
                    disabled={Boolean(editing)}
                    onChange={(e) => setForm((p) => ({ ...p, storeType: e.target.value }))}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg disabled:bg-stone-100"
                  >
                    <option value="saree">E-Commerce (Saree / Clothing)</option>
                    <option value="hair">Salon / Hair</option>
                    <option value="jewellery">Jewellers</option>
                    <option value="general">General</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Display Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Minimal Bridal Lookbook (Template 03)"
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Short description of layout & style..."
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Preview Image URL</label>
                <input
                  type="text"
                  value={form.previewImage}
                  onChange={(e) => setForm((p) => ({ ...p, previewImage: e.target.value }))}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={form.tags}
                    onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
                    placeholder="Editorial, Minimal, New"
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Status</label>
                  <select
                    value={form.status}
                    disabled={editing?.isDefault}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg disabled:bg-stone-100"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isAvailableForClients}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, isAvailableForClients: e.target.checked }))
                    }
                  />
                  <span className="font-bold text-stone-700">Available for Shop Owners</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
                  />
                  <span className="font-bold text-stone-700">Set as Default</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-stone-200 text-stone-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white font-bold"
                >
                  {saving ? 'Saving...' : editing ? 'Update Template' : 'Create Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplateManagerPanel;
