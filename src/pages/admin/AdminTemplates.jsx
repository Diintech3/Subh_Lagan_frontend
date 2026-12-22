import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { storeApi, templateApi } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import toast from 'react-hot-toast';
import {
  LayoutTemplate,
  Eye,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  ExternalLink,
  X,
  Star,
} from 'lucide-react';

const AdminTemplates = () => {
  const { setStore } = useStore();
  const [myStore, setMyStore] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [switching, setSwitching] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const storeRes = await storeApi.getMyStore();
      const loadedStore = storeRes?.store || null;
      setMyStore(loadedStore);

      const storeType = loadedStore?.storeType || 'saree';
      const tplRes = await templateApi.getTemplates({ storeType });
      if (tplRes?.success) {
        setTemplates(tplRes.templates || []);
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to load website templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const currentKey = (myStore?.activeTemplateKey || 'saree-t1').toLowerCase();
  const baseStorePath = myStore?.isDefault ? '/' : `/store/${myStore?.slug || 'subh-lagan'}`;

  const handleConfirmSwitch = async () => {
    if (!myStore?._id || !confirmTarget) return;
    try {
      setSwitching(true);
      const res = await storeApi.updateStoreTemplate(myStore._id, confirmTarget.key);
      if (res?.success && res.store) {
        setMyStore(res.store);
        setStore(res.store);
        try {
          localStorage.setItem('active_store_data', JSON.stringify(res.store));
        } catch {
          // ignore storage errors
        }
        sessionStorage.removeItem('sls_preview_template');
        toast.success(`Store switched to "${confirmTarget.name}"!`);
        setConfirmTarget(null);
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to switch template');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <AdminLayout title="Website Templates">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
          <div>
            <h1 className="font-serif text-2xl font-bold text-brandText flex items-center gap-2">
              <LayoutTemplate className="w-6 h-6 text-gold" />
              Website Templates
            </h1>
            <p className="text-xs text-brandText-muted mt-0.5">
              Choose a storefront design for{' '}
              <strong className="text-primary">{myStore?.name || 'your store'}</strong>.
              Preview safely with your live products before switching.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={baseStorePath}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-white border border-stone-200 hover:border-gold text-stone-700 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Live Store
            </a>
            <button
              type="button"
              onClick={fetchData}
              className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Zero Data Loss Guarantee Banner */}
        <div className="p-4 rounded-xl bg-cream border border-gold/40 flex flex-wrap items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs text-stone-700 leading-relaxed">
            <strong className="text-primary">100% Safe Template Switching:</strong> Changing your
            template only updates your storefront&apos;s visual design. All your{' '}
            <strong>products, categories, banners, orders, customers, cart, wishlist &amp; AI Virtual Try-On</strong>{' '}
            stay completely safe and shared across both templates.
          </div>
        </div>

        {/* Templates Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-96 bg-white rounded-2xl border border-stone-200 animate-pulse"
              />
            ))}
          </div>
        ) : templates.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center space-y-2">
            <LayoutTemplate className="w-10 h-10 text-stone-300 mx-auto" />
            <p className="text-sm font-bold text-stone-700">No templates available right now</p>
            <p className="text-xs text-stone-500">
              Please contact your administrator to enable templates for your store type.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {templates.map((tpl) => {
              const isActive = tpl.key.toLowerCase() === currentKey;
              const previewUrl = `${baseStorePath}?previewTemplate=${encodeURIComponent(tpl.key)}`;

              return (
                <div
                  key={tpl._id || tpl.key}
                  className={`bg-white rounded-2xl overflow-hidden flex flex-col transition-all ${
                    isActive
                      ? 'border-2 border-primary shadow-lg shadow-primary/10'
                      : 'border border-stone-200 shadow-sm hover:border-gold hover:shadow-md'
                  }`}
                >
                  {/* Visual Preview */}
                  <div className="relative h-64 bg-stone-100 overflow-hidden group">
                    {tpl.previewImage ? (
                      <img
                        src={tpl.previewImage}
                        alt={tpl.name}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400">
                        <LayoutTemplate className="w-12 h-12" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                    {/* Status Badges */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {isActive && (
                        <span className="px-2.5 py-1 rounded-full bg-primary text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-md">
                          <CheckCircle2 className="w-3.5 h-3.5 text-gold" />
                          Currently Active
                        </span>
                      )}
                      {tpl.isDefault && !isActive && (
                        <span className="px-2.5 py-1 rounded-full bg-gold text-stone-950 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow">
                          <Star className="w-3 h-3 fill-current" />
                          Default
                        </span>
                      )}
                    </div>

                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-stone-900 text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Live Preview
                    </a>
                  </div>

                  {/* Content */}
                  <div className="p-5 flex-1 flex flex-col gap-3">
                    <div>
                      <h2 className="font-serif text-xl font-bold text-stone-900">{tpl.name}</h2>
                      <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>

                    {Array.isArray(tpl.tags) && tpl.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-full bg-cream text-primary border border-gold/30 text-[10px] font-bold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="mt-auto pt-4 border-t border-stone-100 flex items-center gap-2.5">
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2.5 px-3 rounded-xl border border-stone-200 hover:border-gold text-stone-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Eye className="w-4 h-4" />
                        Preview with My Products
                      </a>

                      {isActive ? (
                        <button
                          type="button"
                          disabled
                          className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-default"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Active
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(tpl)}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow transition active:scale-[0.98]"
                        >
                          <Sparkles className="w-4 h-4 text-gold" />
                          Use This Template
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmTarget && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-gold/40 shadow-2xl overflow-hidden">
            <div className="p-5 bg-[#2B0A13] text-white flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">Confirm Template Switch</h3>
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="text-white/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-stone-700">
              <p className="leading-relaxed">
                Switch your storefront{' '}
                <strong className="text-primary">{myStore?.name}</strong> to{' '}
                <strong className="text-stone-900">{confirmTarget.name}</strong>?
              </p>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-1">
                <p className="font-bold">Nothing will be deleted or changed:</p>
                <p>✓ All products, dynamic categories &amp; inventory stay intact</p>
                <p>✓ Orders, customers, banners &amp; AI Virtual Try-On stay intact</p>
                <p>✓ You can switch back to Template 01 anytime in 1 click</p>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmTarget(null)}
                  disabled={switching}
                  className="px-4 py-2 rounded-lg border border-stone-200 text-stone-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={switching}
                  onClick={handleConfirmSwitch}
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-dark text-white font-bold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-gold" />
                  {switching ? 'Switching...' : 'Confirm & Activate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminTemplates;
