import React, { useEffect, useState } from 'react';
import {
  MessageCircle,
  RefreshCw,
  Key,
  CheckCircle2,
  Clock,
  Link2,
  Unlink,
  X,
  FileText,
  Power,
  Send,
  AlertCircle,
  Eye,
  EyeOff,
  Edit3,
  ShieldCheck,
} from 'lucide-react';
import { whatsAiApi } from '../../services/api.js';
import toast from 'react-hot-toast';

const WhatsAiAdminPanel = () => {
  const [clients, setClients] = useState([]);
  const [meta, setMeta] = useState({
    baseUrl: '',
    partnerKeyConfigured: false,
    agencyConfigured: false,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  // Setup Modal State
  const [activeClient, setActiveClient] = useState(null);
  const [modalTab, setModalTab] = useState('whatsapp'); // whatsapp | templates | setup
  const [showCustomOverride, setShowCustomOverride] = useState(false);
  const [keyForm, setKeyForm] = useState({
    apiSharingKey: '',
    accessToken: '',
    referenceKey: '',
    whatsAiClientId: '',
    storeSlug: '',
    isEnabled: true,
  });
  const [waForm, setWaForm] = useState({
    whatsappPhoneNumberId: '',
    whatsappAccessToken: '',
    whatsappWabaId: '',
  });
  const [saving, setSaving] = useState(false);
  const [autofillLocked, setAutofillLocked] = useState(true);
  const [isEditingKeys, setIsEditingKeys] = useState(false);
  const [isEditingWa, setIsEditingWa] = useState(false);
  const [showSecrets, setShowSecrets] = useState({
    apiSharingKey: false,
    accessToken: false,
    referenceKey: false,
    whatsappAccessToken: false,
  });
  const [templates, setTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);

  const toggleSecret = (field) => {
    setShowSecrets((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const syncFormsFromClient = (client) => {
    const wa = client?.whatsAi || {};
    setKeyForm({
      apiSharingKey: wa.apiSharingKey || '',
      accessToken: wa.accessToken || '',
      referenceKey: wa.referenceKey || '',
      whatsAiClientId: wa.whatsAiClientId || '',
      storeSlug: wa.storeSlug || '',
      isEnabled: Boolean(wa.isEnabled),
    });
    setWaForm({
      whatsappPhoneNumberId: wa.whatsappPhoneNumberId || '',
      whatsappAccessToken: wa.whatsappAccessToken || '',
      whatsappWabaId: wa.whatsappWabaId || '',
    });
    setShowCustomOverride(Boolean(wa.usesCustomKeys));
    setIsEditingKeys(!wa.usesCustomKeys);
    setIsEditingWa(!wa.connected);
    setShowSecrets({
      apiSharingKey: false,
      accessToken: false,
      referenceKey: false,
      whatsappAccessToken: false,
    });
  };

  const loadClients = async () => {
    try {
      setLoading(true);
      const res = await whatsAiApi.adminListClients();
      if (res?.success) {
        setClients(res.clients || []);
        setMeta(
          res.meta || {
            baseUrl: '',
            partnerKeyConfigured: false,
            agencyConfigured: false,
          }
        );
      }
    } catch (err) {
      toast.error(err?.message || 'Could not load Whats AI clients');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const openSetupModal = (client, tab = 'whatsapp') => {
    setActiveClient(client);
    setModalTab(tab);
    setAutofillLocked(true);
    syncFormsFromClient(client);
    setTemplates([]);
    if (tab === 'templates' && client?.whatsAi?.clientReady) {
      loadClientTemplates(client._id);
    }
  };

  const loadClientTemplates = async (clientId) => {
    try {
      setTemplatesLoading(true);
      const res = await whatsAiApi.adminGetTemplates(clientId);
      setTemplates(res?.data?.templates || []);
    } catch (err) {
      toast.error(err?.message || 'Failed to load client templates');
    } finally {
      setTemplatesLoading(false);
    }
  };

  const updateClientRow = (clientId, whatsAi) => {
    setClients((prev) => prev.map((c) => (c._id === clientId ? { ...c, whatsAi } : c)));
    if (activeClient && activeClient._id === clientId) {
      setActiveClient((prev) => ({ ...prev, whatsAi }));
    }
  };

  const handleSync = async (client) => {
    try {
      setBusyId(client._id);
      const res = await whatsAiApi.adminSyncClient(client._id);
      if (res?.whatsAi) updateClientRow(client._id, res.whatsAi);
      toast.success(res?.message || 'Client synced to Whats AI');
    } catch (err) {
      toast.error(err?.message || 'Sync failed');
    } finally {
      setBusyId('');
    }
  };

  const handleRefreshStatus = async (client) => {
    try {
      setBusyId(client._id);
      const res = await whatsAiApi.adminCheckStatus(client._id);
      if (res?.whatsAi) updateClientRow(client._id, res.whatsAi);
      if (res?.warnings?.length) {
        toast(res.warnings[0], { icon: '⚠️' });
      } else {
        toast.success('Status refreshed');
      }
    } catch (err) {
      toast.error(err?.message || 'Status check failed');
    } finally {
      setBusyId('');
    }
  };

  const handleToggleEnabled = async (client) => {
    try {
      setBusyId(client._id);
      const next = !client?.whatsAi?.isEnabled;
      const res = await whatsAiApi.adminSaveConfig(client._id, { isEnabled: next });
      if (res?.whatsAi) updateClientRow(client._id, res.whatsAi);
      toast.success(next ? 'WhatsApp enabled for client' : 'WhatsApp disabled for client');
    } catch (err) {
      toast.error(err?.message || 'Could not update toggle');
    } finally {
      setBusyId('');
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!activeClient) return;
    try {
      setSaving(true);
      const payload = {
        isEnabled: keyForm.isEnabled,
        ...(keyForm.whatsAiClientId.trim() ? { whatsAiClientId: keyForm.whatsAiClientId.trim() } : {}),
        ...(keyForm.storeSlug.trim() ? { storeSlug: keyForm.storeSlug.trim() } : {}),
        ...(showCustomOverride && keyForm.apiSharingKey.trim()
          ? { apiSharingKey: keyForm.apiSharingKey.trim() }
          : {}),
        ...(showCustomOverride && keyForm.accessToken.trim()
          ? { accessToken: keyForm.accessToken.trim() }
          : {}),
        ...(showCustomOverride && keyForm.referenceKey.trim()
          ? { referenceKey: keyForm.referenceKey.trim() }
          : {}),
      };
      const res = await whatsAiApi.adminSaveConfig(activeClient._id, payload);
      if (res?.whatsAi) {
        updateClientRow(activeClient._id, res.whatsAi);
        setKeyForm({
          apiSharingKey: res.whatsAi.apiSharingKey || '',
          accessToken: res.whatsAi.accessToken || '',
          referenceKey: res.whatsAi.referenceKey || '',
          whatsAiClientId: res.whatsAi.whatsAiClientId || '',
          storeSlug: res.whatsAi.storeSlug || '',
          isEnabled: Boolean(res.whatsAi.isEnabled),
        });
        setIsEditingKeys(false);
      }
      if (res?.loginError) {
        toast.error(res.message, { duration: 5000 });
      } else {
        toast.success(res?.message || 'Settings saved');
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchBackToAgency = async () => {
    if (!activeClient) return;
    try {
      setSaving(true);
      const res = await whatsAiApi.adminSaveConfig(activeClient._id, { clearCustomKeys: true });
      if (res?.whatsAi) {
        updateClientRow(activeClient._id, res.whatsAi);
        setKeyForm((prev) => ({
          ...prev,
          apiSharingKey: '',
          accessToken: '',
          referenceKey: '',
        }));
        setShowCustomOverride(false);
      }
      toast.success(res?.message || 'Switched to Agency .env');
    } catch (err) {
      toast.error(err?.message || 'Could not switch to Agency .env');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectWhatsApp = async (e) => {
    e.preventDefault();
    if (!activeClient) return;
    try {
      setSaving(true);
      const res = await whatsAiApi.adminConnectWhatsApp(activeClient._id, waForm);
      if (res?.whatsAi) {
        updateClientRow(activeClient._id, res.whatsAi);
        setWaForm({
          whatsappPhoneNumberId: res.whatsAi.whatsappPhoneNumberId || '',
          whatsappAccessToken: res.whatsAi.whatsappAccessToken || waForm.whatsappAccessToken,
          whatsappWabaId: res.whatsAi.whatsappWabaId || '',
        });
        setIsEditingWa(false);
      }
      toast.success(res?.message || 'WhatsApp connected!');
    } catch (err) {
      toast.error(err?.message || 'Meta WhatsApp verification failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    if (!activeClient) return;
    try {
      setSaving(true);
      const res = await whatsAiApi.adminDisconnectWhatsApp(activeClient._id, true);
      if (res?.whatsAi) updateClientRow(activeClient._id, res.whatsAi);
      toast.success(res?.message || 'WhatsApp disconnected');
      setWaForm({ whatsappPhoneNumberId: '', whatsappAccessToken: '', whatsappWabaId: '' });
      setIsEditingWa(true);
    } catch (err) {
      toast.error(err?.message || 'Disconnect failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-stone-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-black text-stone-950 flex items-center gap-2">
            <MessageCircle className="w-7 h-7 text-emerald-600" />
            <span>WhatsApp AI Setup</span>
          </h1>
          <p className="text-xs text-stone-500 font-medium mt-1">
            Connected via one-time Agency .env keys — just Sync client & optionally connect their own Meta WhatsApp number.
          </p>
        </div>
        <button
          type="button"
          onClick={loadClients}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-xs font-bold text-stone-800 shadow-xs cursor-pointer self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Server Config Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Whats AI Backend URL</p>
            <p className="text-xs font-mono font-bold text-stone-900 truncate mt-0.5">{meta.baseUrl || 'Not Set'}</p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
            Connected
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Agency Admin Keys (.env)</p>
            <p className="text-xs font-medium text-stone-700 mt-0.5">
              {meta.agencyConfigured
                ? 'All 3 Agency Admin keys ready (auto x-client-id mode)'
                : 'Set WHATS_AI_PARTNER_KEY, WHATS_AI_ACCESS_TOKEN & WHATS_AI_REFERENCE_KEY in backend/.env'}
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 border ${
              meta.agencyConfigured
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {meta.agencyConfigured ? 'Ready' : 'Setup .env'}
          </span>
        </div>
      </div>

      {/* Clients Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-[10px] font-black uppercase tracking-wider text-stone-500">
                <th className="py-3 px-4">Client / Store</th>
                <th className="py-3 px-4">Whats AI Sync</th>
                <th className="py-3 px-4">Auth Mode</th>
                <th className="py-3 px-4">Own WhatsApp</th>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-400 font-medium">
                    Loading clients...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-400 font-medium">
                    No clients found.
                  </td>
                </tr>
              ) : (
                clients.map((client) => {
                  const wa = client.whatsAi || {};
                  const isBusy = busyId === client._id;
                  return (
                    <tr key={client._id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-stone-900">{client.storeName || client.name}</p>
                        <p className="text-[11px] text-stone-500">{client.email}</p>
                        {wa.whatsAiClientId && (
                          <span className="inline-block mt-0.5 text-[10px] font-mono text-stone-400">
                            id: {wa.whatsAiClientId}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {wa.syncStatus === 'active' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        ) : wa.syncStatus === 'pending' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
                            Not Synced
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {wa.usesCustomKeys ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <Key className="w-3 h-3" /> Custom Keys
                          </span>
                        ) : wa.agencyConfigured ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" /> Agency .env
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-rose-600">Setup .env</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {wa.connected ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Connected
                            </span>
                            {wa.whatsappPhoneNumberId && (
                              <p className="text-[10px] font-mono text-stone-400 mt-0.5">{wa.whatsappPhoneNumberId}</p>
                            )}
                          </div>
                        ) : wa.whatsappDisconnectedExplicitly ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Disconnected
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-stone-400">Agency Default</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleEnabled(client)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer disabled:opacity-50 ${
                            wa.isEnabled
                              ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                              : 'bg-stone-100 text-stone-600 border-stone-300 hover:bg-stone-200'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          <span>{wa.isEnabled ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                          <button
                            type="button"
                            disabled={isBusy || !meta.partnerKeyConfigured}
                            onClick={() => handleSync(client)}
                            title={meta.partnerKeyConfigured ? 'Sync client to Whats AI' : 'Add WHATS_AI_PARTNER_KEY in backend/.env first'}
                            className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold border border-stone-200 disabled:opacity-40 cursor-pointer"
                          >
                            Sync
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRefreshStatus(client)}
                            className="px-2 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 disabled:opacity-40 cursor-pointer"
                            title="Refresh live status"
                          >
                            <RefreshCw className={`w-3 h-3 ${isBusy ? 'animate-spin' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openSetupModal(client, 'whatsapp')}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[10px] font-black shadow-xs cursor-pointer"
                          >
                            Manage
                          </button>
                          {wa.clientReady && (
                            <button
                              type="button"
                              onClick={() => openSetupModal(client, 'templates')}
                              className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                              title="View Client Templates"
                            >
                              <FileText className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Setup Modal */}
      {activeClient && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveClient(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-stone-950 text-white flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-bold truncate">
                  {activeClient.storeName || activeClient.name}
                </h3>
                <p className="text-[11px] text-stone-400 truncate">{activeClient.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveClient(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-stone-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sub Tabs */}
            <div className="flex border-b border-stone-200 bg-stone-50 px-4">
              {[
                { id: 'whatsapp', label: 'Meta WhatsApp', icon: Link2 },
                { id: 'templates', label: 'Templates', icon: FileText },
                { id: 'setup', label: 'Agency / Settings', icon: Key },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setModalTab(t.id);
                    setAutofillLocked(true);
                    if (t.id === 'templates' && activeClient?.whatsAi?.clientReady) {
                      loadClientTemplates(activeClient._id);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition cursor-pointer ${
                    modalTab === t.id
                      ? 'border-amber-500 text-stone-950'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {/* TAB 1: META WHATSAPP (OWN NUMBER PER CLIENT) */}
              {modalTab === 'whatsapp' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Current Status</p>
                      <p className="text-xs font-bold text-stone-900 mt-0.5 truncate">
                        {activeClient?.whatsAi?.connected
                          ? `Connected${activeClient.whatsAi.whatsappPhoneNumberId ? ` (${activeClient.whatsAi.whatsappPhoneNumberId})` : ''}`
                          : activeClient?.whatsAi?.whatsappDisconnectedExplicitly
                          ? 'Disconnected (Sending disabled)'
                          : 'Using Agency Default (Connect own number below)'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {activeClient?.whatsAi?.connected && !isEditingWa && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingWa(true);
                            setAutofillLocked(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-950 hover:bg-stone-800 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                      {activeClient?.whatsAi?.connected && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleDisconnectWhatsApp}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold border border-rose-200 cursor-pointer"
                        >
                          <Unlink className="w-3.5 h-3.5" /> Disconnect
                        </button>
                      )}
                    </div>
                  </div>

                  {!activeClient?.whatsAi?.clientReady && !meta.partnerKeyConfigured ? (
                    <p className="text-xs text-rose-600 font-medium">
                      Configure the 3 Agency Admin env keys in backend/.env first.
                    </p>
                  ) : (
                    <form onSubmit={handleConnectWhatsApp} autoComplete="off" className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Meta Phone Number ID *
                        </label>
                        <input
                          key="meta-wa-phone-id"
                          id="meta_wa_phone_number_id"
                          name="meta_wa_phone_number_id"
                          type="text"
                          inputMode="numeric"
                          required
                          autoComplete="off"
                          data-lpignore="true"
                          data-1p-ignore="true"
                          readOnly={!isEditingWa || autofillLocked}
                          onFocus={() => {
                            if (isEditingWa) setAutofillLocked(false);
                          }}
                          onPointerDown={() => {
                            if (isEditingWa) setAutofillLocked(false);
                          }}
                          value={waForm.whatsappPhoneNumberId}
                          onChange={(e) => setWaForm({ ...waForm, whatsappPhoneNumberId: e.target.value })}
                          placeholder="Enter Meta Phone Number ID"
                          className={`w-full px-3 py-2 text-xs rounded-xl border font-mono focus:outline-none ${
                            isEditingWa
                              ? 'bg-white border-stone-300 focus:border-emerald-500 text-stone-900'
                              : 'bg-stone-50 border-stone-200 text-stone-700 cursor-default'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Meta System User Access Token *
                        </label>
                        <div className="relative">
                          <input
                            key="meta-wa-access-token"
                            id="meta_wa_system_token"
                            name="meta_wa_system_token"
                            type={showSecrets.whatsappAccessToken ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            data-lpignore="true"
                            data-1p-ignore="true"
                            readOnly={!isEditingWa || autofillLocked}
                            onFocus={() => {
                              if (isEditingWa) setAutofillLocked(false);
                            }}
                            onPointerDown={() => {
                              if (isEditingWa) setAutofillLocked(false);
                            }}
                            value={waForm.whatsappAccessToken}
                            onChange={(e) => setWaForm({ ...waForm, whatsappAccessToken: e.target.value })}
                            placeholder={
                              activeClient?.whatsAi?.hasAccessToken && !waForm.whatsappAccessToken
                                ? 'Saved on Whats AI (click Edit to save & view here)'
                                : 'Enter Meta Access Token'
                            }
                            className={`w-full pl-3 pr-10 py-2 text-xs rounded-xl border font-mono focus:outline-none ${
                              isEditingWa
                                ? 'bg-white border-stone-300 focus:border-emerald-500 text-stone-900'
                                : 'bg-stone-50 border-stone-200 text-stone-700 cursor-default'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => toggleSecret('whatsappAccessToken')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
                            title={showSecrets.whatsappAccessToken ? 'Hide token' : 'Show token'}
                          >
                            {showSecrets.whatsappAccessToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          WhatsApp Business Account (WABA) ID
                        </label>
                        <input
                          key="meta-wa-waba-id"
                          id="meta_wa_waba_id"
                          name="meta_wa_waba_id"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          data-lpignore="true"
                          data-1p-ignore="true"
                          readOnly={!isEditingWa || autofillLocked}
                          onFocus={() => {
                            if (isEditingWa) setAutofillLocked(false);
                          }}
                          onPointerDown={() => {
                            if (isEditingWa) setAutofillLocked(false);
                          }}
                          value={waForm.whatsappWabaId}
                          onChange={(e) => setWaForm({ ...waForm, whatsappWabaId: e.target.value })}
                          placeholder="Enter WABA ID (recommended)"
                          className={`w-full px-3 py-2 text-xs rounded-xl border font-mono focus:outline-none ${
                            isEditingWa
                              ? 'bg-white border-stone-300 focus:border-emerald-500 text-stone-900'
                              : 'bg-stone-50 border-stone-200 text-stone-700 cursor-default'
                          }`}
                        />
                      </div>

                      {isEditingWa ? (
                        <div className="flex items-center gap-2 pt-1">
                          {activeClient?.whatsAi?.connected && (
                            <button
                              type="button"
                              onClick={() => syncFormsFromClient(activeClient)}
                              className="px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="submit"
                            disabled={saving}
                            className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{saving ? 'Verifying with Meta...' : 'Save & Connect WhatsApp'}</span>
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] text-emerald-700 font-semibold text-center pt-1">
                          ✓ Credentials saved. Click <strong>Edit</strong> above to update them.
                        </p>
                      )}
                    </form>
                  )}

                  {/* Meta Webhook Reference Box */}
                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 text-[11px] text-emerald-950 space-y-1">
                    <p className="font-bold">Meta Webhook Setup (for Replies & Delivery Ticks)</p>
                    <p className="font-mono text-[10px] break-all">
                      Callback URL: <strong>{meta.baseUrl || 'https://w-a-backend.onrender.com'}/api/webhook</strong>
                    </p>
                    <p className="text-[10px] text-emerald-800">
                      Subscribe field: <strong>messages</strong> • Verify Token: match Whats AI&apos;s <code>WHATSAPP_VERIFY_TOKEN</code>
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 2: TEMPLATES (LIVE VIA x-client-id) */}
              {modalTab === 'templates' && (
                <div className="space-y-3">
                  {templatesLoading ? (
                    <p className="text-xs text-stone-500 text-center py-6">Loading templates...</p>
                  ) : templates.length === 0 ? (
                    <p className="text-xs text-stone-500 text-center py-6">
                      No templates assigned to this client yet.
                    </p>
                  ) : (
                    templates.map((tpl) => (
                      <div key={tpl._id} className="p-3 rounded-xl border border-stone-200 bg-stone-50/70">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-stone-900 truncate">{tpl.name}</p>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                              tpl.metaStatus === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : tpl.metaStatus === 'REJECTED'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {tpl.metaStatus}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 mt-1 line-clamp-2">{tpl.bodyPreview}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: AGENCY .ENV STATUS & OPTIONAL OVERRIDE */}
              {modalTab === 'setup' && (
                <form onSubmit={handleSaveConfig} autoComplete="off" className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-950 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <div>
                      <p className="font-bold">
                        {activeClient?.whatsAi?.usesCustomKeys
                          ? 'Using Custom Override Keys'
                          : 'Connected via Agency .env (Zero Repeat Keys)'}
                      </p>
                      <p className="text-emerald-800 mt-0.5">
                        {activeClient?.whatsAi?.usesCustomKeys
                          ? 'This client is overriding the shared Agency .env keys.'
                          : 'All requests automatically use your backend/.env Admin keys + x-client-id for this client.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Store Slug (for Order sync)
                      </label>
                      <input
                        type="text"
                        value={keyForm.storeSlug}
                        onChange={(e) => setKeyForm({ ...keyForm, storeSlug: e.target.value })}
                        placeholder="e.g. subh-lagan"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-stone-700 mb-1">
                        Whats AI Client ID (`x-client-id`)
                      </label>
                      <input
                        type="text"
                        value={keyForm.whatsAiClientId}
                        onChange={(e) => setKeyForm({ ...keyForm, whatsAiClientId: e.target.value })}
                        placeholder="Auto-filled on Sync"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={keyForm.isEnabled}
                      onChange={(e) => setKeyForm({ ...keyForm, isEnabled: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-stone-800">
                      Enable WhatsApp Marketing inside this client&apos;s panel
                    </span>
                  </label>

                  {/* Optional Custom Override Toggle */}
                  <div className="pt-2 border-t border-stone-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCustomOverride((v) => !v);
                          setAutofillLocked(true);
                        }}
                        className="text-[11px] font-bold text-stone-600 hover:text-stone-900 underline cursor-pointer"
                      >
                        {showCustomOverride ? 'Hide Custom Keys Override' : 'Optional: Custom Keys Override'}
                      </button>
                      {activeClient?.whatsAi?.usesCustomKeys && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleSwitchBackToAgency}
                          className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                        >
                          Switch Back to Agency .env
                        </button>
                      )}
                    </div>

                    {showCustomOverride && (
                      <div className="space-y-3 p-3 rounded-xl bg-stone-50 border border-stone-200">
                        <div className="flex items-start gap-2 text-[10px] text-amber-800">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                          <span>Leave blank unless this client needs separate Whats AI API Sharing credentials.</span>
                        </div>
                        {[
                          { field: 'apiSharingKey', label: 'Custom API Sharing Key' },
                          { field: 'accessToken', label: 'Custom Access Token' },
                          { field: 'referenceKey', label: 'Custom Reference Key' },
                        ].map(({ field, label }) => (
                          <div key={field}>
                            <label className="block text-[10px] font-bold text-stone-600 mb-1">{label}</label>
                            <div className="relative">
                              <input
                                type={showSecrets[field] ? 'text' : 'password'}
                                autoComplete="new-password"
                                data-lpignore="true"
                                data-1p-ignore="true"
                                readOnly={(!isEditingKeys && Boolean(activeClient?.whatsAi?.usesCustomKeys)) || autofillLocked}
                                onFocus={() => setAutofillLocked(false)}
                                onPointerDown={() => setAutofillLocked(false)}
                                value={keyForm[field]}
                                onChange={(e) => setKeyForm({ ...keyForm, [field]: e.target.value })}
                                placeholder={label}
                                className="w-full pl-3 pr-10 py-2 text-xs rounded-xl border border-stone-300 bg-white font-mono focus:outline-none focus:border-amber-500"
                              />
                              <button
                                type="button"
                                onClick={() => toggleSecret(field)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
                              >
                                {showSecrets[field] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveClient(null)}
                      className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-700 cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-stone-950 hover:bg-stone-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? 'Saving...' : 'Save Settings'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WhatsAiAdminPanel;
