import React, { useEffect, useState, useCallback } from 'react';
import { whatsAiApi } from '../../services/api.js';
import toast from 'react-hot-toast';
import {
  Zap,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Users,
  ShieldCheck,
  Power,
  X,
  Save,
  Megaphone,
  History,
  Crown,
  Repeat,
  UserPlus,
  UserX,
} from 'lucide-react';

const SEGMENT_OPTIONS = [
  { value: 'trigger_user', label: 'Trigger User Only (1-to-1)' },
  { value: 'new_users', label: 'New Users (0 orders)' },
  { value: 'all_customers', label: 'All Registered Customers' },
  { value: 'repeat_buyers', label: 'Repeat Buyers (2+ orders)' },
  { value: 'vip_buyers', label: 'VIP / High-Spenders' },
  { value: 'inactive_users', label: 'Inactive / Win-Back (30d+)' },
];

const BROADCAST_SEGMENTS = SEGMENT_OPTIONS.filter((s) => s.value !== 'trigger_user');

const VAR_SOURCES = [
  { value: 'customer.name', label: 'Customer Name' },
  { value: 'customer.phone', label: 'Customer Phone' },
  { value: 'store.name', label: 'Store Name' },
  { value: 'order.number', label: 'Order Number' },
  { value: 'order.total', label: 'Order Total (₹)' },
  { value: 'order.status', label: 'Order Status' },
  { value: 'product.name', label: 'Product Name' },
  { value: 'product.price', label: 'Product Price (₹)' },
  { value: 'promo.code', label: 'Promo Code' },
  { value: 'promo.discount', label: 'Promo Discount' },
  { value: 'template.name', label: 'Template Name' },
];

const extractVarKeys = (bodyText = '') => {
  const matches = String(bodyText || '').match(/\{\{(\d+)\}\}/g) || [];
  return [...new Set(matches.map((m) => m.replace(/[^\d]/g, '')))].sort((a, b) => Number(a) - Number(b));
};

const getRuleBadge = (rule) => {
  if (!rule.templateName) {
    return { text: 'NO TEMPLATE', cls: 'bg-stone-100 text-stone-600 border-stone-200' };
  }
  if (rule.templateStatusSnapshot !== 'APPROVED') {
    return { text: `PENDING (${rule.templateStatusSnapshot || 'META'})`, cls: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  if (rule.isEnabled) {
    return { text: 'ACTIVE', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  return { text: 'READY (OFF)', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
};

const WhatsAiAutomationsTab = ({ templates = [], onRefreshTemplates }) => {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [subView, setSubView] = useState('rules'); // rules | queue | broadcast | logs
  const [rules, setRules] = useState([]);
  const [segments, setSegments] = useState({
    all_customers: 0,
    new_users: 0,
    repeat_buyers: 0,
    vip_buyers: 0,
    inactive_users: 0,
    optedOut: 0,
  });
  const [queue, setQueue] = useState([]);
  const [logs, setLogs] = useState([]);
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [testPhone, setTestPhone] = useState('');
  const [testingId, setTestingId] = useState(null);
  const [queueBusyId, setQueueBusyId] = useState(null);

  const [manualForm, setManualForm] = useState({
    title: '',
    templateName: '',
    templateLanguage: 'en_US',
    targetSegment: 'all_customers',
  });
  const [broadcasting, setBroadcasting] = useState(false);

  const approvedTemplates = templates.filter((t) => t.metaStatus === 'APPROVED');
  const pendingQueueCount = queue.filter((q) => q.status === 'pending').length;

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const res = await whatsAiApi.getAutomationOverview();
      if (res?.success) {
        setRules(res.rules || []);
        setSegments(res.segments || {});
        setQueue(res.queue || []);
        setLogs(res.logs || []);
      }
    } catch (err) {
      toast.error(err?.message || 'Could not load automations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSyncTemplates = async () => {
    try {
      setSyncing(true);
      const res = await whatsAiApi.syncAutomationTemplates();
      if (res?.success) {
        toast.success(res.message || 'Templates synced!');
        if (res.rules) setRules(res.rules);
        if (res.queue) setQueue(res.queue);
        if (onRefreshTemplates) await onRefreshTemplates();
      }
    } catch (err) {
      toast.error(err?.message || 'Template sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const openEditor = (rule) => {
    setEditingRuleId(rule._id);
    setDraft({
      templateName: rule.templateName || '',
      templateLanguage: rule.templateLanguage || 'en_US',
      templateStatusSnapshot: rule.templateStatusSnapshot || 'UNMAPPED',
      templateBodyPreview: rule.templateBodyPreview || '',
      deliveryMode: rule.deliveryMode || 'queue',
      targetSegment: rule.targetSegment || 'all_customers',
      newUserDays: rule.newUserDays || 7,
      repeatMinOrders: rule.repeatMinOrders || 2,
      vipMinSpend: rule.vipMinSpend || 15000,
      inactiveDays: rule.inactiveDays || 30,
      maxPromoPerDay: rule.maxPromoPerDay || 1,
      variableMappings: Array.isArray(rule.variableMappings) ? [...rule.variableMappings] : [],
    });
  };

  const handleSelectTemplateForDraft = (tplName) => {
    const found = templates.find((t) => t.name === tplName);
    if (!found) {
      setDraft((prev) => ({
        ...prev,
        templateName: '',
        templateStatusSnapshot: 'UNMAPPED',
        templateBodyPreview: '',
      }));
      return;
    }
    const varKeys = extractVarKeys(found.bodyText);
    const nextVars = varKeys.map((k) => {
      const existing = (draft?.variableMappings || []).find((m) => String(m.key) === String(k));
      return existing || { key: k, source: 'customer.name', fallback: 'Customer' };
    });
    setDraft((prev) => ({
      ...prev,
      templateName: found.name,
      templateLanguage: found.language || 'en_US',
      templateStatusSnapshot: found.metaStatus || 'PENDING',
      templateBodyPreview: found.bodyText || '',
      variableMappings: nextVars.length ? nextVars : prev.variableMappings,
    }));
  };

  const handleSaveRule = async (ruleId) => {
    try {
      setSavingId(ruleId);
      const res = await whatsAiApi.updateAutomationRule(ruleId, draft);
      if (res?.success && res.rule) {
        setRules((prev) => prev.map((r) => (r._id === ruleId ? res.rule : r)));
        setEditingRuleId(null);
        setDraft(null);
        toast.success(res.message || 'Rule updated');
      }
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleRule = async (rule) => {
    try {
      setSavingId(rule._id);
      const res = await whatsAiApi.updateAutomationRule(rule._id, {
        isEnabled: !rule.isEnabled,
      });
      if (res?.success && res.rule) {
        setRules((prev) => prev.map((r) => (r._id === rule._id ? res.rule : r)));
        toast.success(res.rule.isEnabled ? `"${rule.label}" turned ON` : `"${rule.label}" paused`);
      }
    } catch (err) {
      toast.error(err?.message || 'Cannot toggle rule yet');
    } finally {
      setSavingId(null);
    }
  };

  const handleTestSend = async (ruleId) => {
    const clean = testPhone.replace(/\D/g, '').slice(-10);
    if (clean.length !== 10) {
      toast.error('Enter a valid 10-digit WhatsApp number to test');
      return;
    }
    try {
      setTestingId(ruleId);
      const res = await whatsAiApi.testAutomationRule(ruleId, clean);
      toast.success(res?.message || 'Test message sent!');
      loadOverview();
    } catch (err) {
      toast.error(err?.message || 'Test send failed');
    } finally {
      setTestingId(null);
    }
  };

  const handleApproveQueue = async (item) => {
    try {
      setQueueBusyId(item._id);
      const res = await whatsAiApi.approveAutomationQueueItem(item._id, {});
      toast.success(res?.message || 'Broadcast launched!');
      await loadOverview();
    } catch (err) {
      toast.error(err?.message || 'Broadcast failed');
    } finally {
      setQueueBusyId(null);
    }
  };

  const handleDismissQueue = async (itemId) => {
    try {
      setQueueBusyId(itemId);
      await whatsAiApi.dismissAutomationQueueItem(itemId);
      toast.success('Dismissed');
      await loadOverview();
    } catch (err) {
      toast.error(err?.message || 'Dismiss failed');
    } finally {
      setQueueBusyId(null);
    }
  };

  const handleManualBroadcast = async (e) => {
    e.preventDefault();
    if (!manualForm.templateName) {
      toast.error('Please select an APPROVED template first');
      return;
    }
    try {
      setBroadcasting(true);
      const res = await whatsAiApi.broadcastToSegmentNow(manualForm);
      toast.success(res?.message || 'Broadcast completed!');
      setManualForm((p) => ({ ...p, title: '' }));
      await loadOverview();
      setSubView('queue');
    } catch (err) {
      toast.error(err?.message || 'Broadcast failed');
    } finally {
      setBroadcasting(false);
    }
  };

  const segmentCards = [
    { label: 'All Customers', value: segments.all_customers || 0, icon: Users, color: 'text-primary bg-cream' },
    { label: 'New Users (7d)', value: segments.new_users || 0, icon: UserPlus, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Repeat Buyers', value: segments.repeat_buyers || 0, icon: Repeat, color: 'text-blue-700 bg-blue-50' },
    { label: 'VIP Buyers', value: segments.vip_buyers || 0, icon: Crown, color: 'text-amber-700 bg-amber-50' },
    { label: 'Inactive (30d+)', value: segments.inactive_users || 0, icon: UserX, color: 'text-stone-600 bg-stone-100' },
  ];

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-gold/30 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            <h3 className="font-serif text-lg font-bold text-primary">
              Smart Automation & Audience Control
            </h3>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            All rules start <span className="font-bold text-stone-700">OFF / Waiting for Template</span>. Once Meta marks a template{' '}
            <span className="font-bold text-emerald-700">APPROVED</span>, map it below, send a test, and turn ON.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSyncTemplates}
          disabled={syncing}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-light text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Checking Meta...' : 'Sync Approved Templates'}</span>
        </button>
      </div>

      {/* Live Audience Segment Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {segmentCards.map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-stone-200/80 p-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-stone-500 truncate">{c.label}</span>
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${c.color}`}>
                <c.icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="text-xl font-extrabold text-stone-900 mt-1">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Zero-template notice */}
      {approvedTemplates.length === 0 && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">No Meta-APPROVED templates found yet</p>
            <p className="text-[11px] text-amber-700 mt-0.5">
              Your automation rules & audience segments are fully ready. Create templates in the{' '}
              <span className="font-bold">Templates</span> tab — once Meta approves them, click{' '}
              <span className="font-bold">Sync Approved Templates</span> above.
            </p>
          </div>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {[
          { id: 'rules', label: 'Rules', icon: Zap, count: rules.length },
          { id: 'queue', label: 'Approval Queue', icon: Clock, count: pendingQueueCount },
          { id: 'broadcast', label: 'Segment Broadcast', icon: Megaphone },
          { id: 'logs', label: 'Send Logs', icon: History, count: logs.length },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubView(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
              subView === t.id
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
            {typeof t.count === 'number' && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none font-bold ${
                  subView === t.id ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-700'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ================= RULES ================= */}
      {subView === 'rules' && (
        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-xl border border-stone-200 p-8 text-center text-xs text-stone-400">
              Loading automation rules...
            </div>
          ) : (
            rules.map((rule) => {
              const badge = getRuleBadge(rule);
              const isEditing = editingRuleId === rule._id;

              return (
                <div
                  key={rule._id}
                  className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden"
                >
                  <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-sm text-stone-900">{rule.label}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                          {badge.text}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-600">
                          {rule.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cream text-primary">
                          {rule.deliveryMode === 'auto' ? 'Instant Auto' : 'Approval Queue'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1">{rule.description}</p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500 mt-2">
                        <span>
                          Template:{' '}
                          <strong className="text-stone-800">{rule.templateName || 'Not mapped yet'}</strong>
                        </span>
                        <span>
                          Audience:{' '}
                          <strong className="text-stone-800">
                            {SEGMENT_OPTIONS.find((s) => s.value === rule.targetSegment)?.label || rule.targetSegment}
                          </strong>
                        </span>
                        <span>
                          Sent: <strong className="text-emerald-700">{rule.totalSent || 0}</strong> | Failed:{' '}
                          <strong className="text-rose-600">{rule.totalFailed || 0}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingRuleId(null) : openEditor(rule))}
                        className="px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-700 cursor-pointer"
                      >
                        {isEditing ? 'Close' : 'Configure'}
                      </button>
                      <button
                        type="button"
                        disabled={savingId === rule._id}
                        onClick={() => handleToggleRule(rule)}
                        title={
                          rule.templateStatusSnapshot !== 'APPROVED'
                            ? 'Map an APPROVED template first'
                            : rule.isEnabled
                            ? 'Pause rule'
                            : 'Turn ON rule'
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                          rule.isEnabled
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{rule.isEnabled ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Inline Editor */}
                  {isEditing && draft && (
                    <div className="border-t border-stone-200 bg-cream/30 p-4 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="font-bold text-stone-700 block mb-1">WhatsApp Template</label>
                          <select
                            value={draft.templateName}
                            onChange={(e) => handleSelectTemplateForDraft(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
                          >
                            <option value="">-- Not Mapped (Wait) --</option>
                            {templates.map((t) => (
                              <option key={t._id || t.name} value={t.name}>
                                {t.name} ({t.metaStatus})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="font-bold text-stone-700 block mb-1">Target Audience</label>
                          <select
                            value={draft.targetSegment}
                            onChange={(e) => setDraft((p) => ({ ...p, targetSegment: e.target.value }))}
                            className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
                          >
                            {SEGMENT_OPTIONS.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="font-bold text-stone-700 block mb-1">Delivery Mode</label>
                          <select
                            value={draft.deliveryMode}
                            onChange={(e) => setDraft((p) => ({ ...p, deliveryMode: e.target.value }))}
                            className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
                          >
                            <option value="queue">Approval Queue (Recommended for Offers)</option>
                            <option value="auto">Instant Auto-Send (Welcome / Orders)</option>
                          </select>
                        </div>

                        <div>
                          <label className="font-bold text-stone-700 block mb-1">VIP Spend Threshold (₹)</label>
                          <input
                            type="number"
                            min={1000}
                            value={draft.vipMinSpend}
                            onChange={(e) => setDraft((p) => ({ ...p, vipMinSpend: Number(e.target.value) }))}
                            className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-stone-700 block mb-1">Repeat Buyer Min Orders</label>
                          <input
                            type="number"
                            min={1}
                            value={draft.repeatMinOrders}
                            onChange={(e) => setDraft((p) => ({ ...p, repeatMinOrders: Number(e.target.value) }))}
                            className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-stone-700 block mb-1">Daily Promo Cap / User</label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={draft.maxPromoPerDay}
                            onChange={(e) => setDraft((p) => ({ ...p, maxPromoPerDay: Number(e.target.value) }))}
                            className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      {draft.templateBodyPreview && (
                        <div className="bg-white border border-stone-200 rounded-lg p-3 text-xs text-stone-700">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                            Template Preview
                          </span>
                          <p className="whitespace-pre-wrap">{draft.templateBodyPreview}</p>
                        </div>
                      )}

                      {draft.variableMappings?.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[11px] font-bold text-stone-700 block">
                            Variable Mapping ({'{{1}}'}, {'{{2}}'}, ...)
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {draft.variableMappings.map((vm, idx) => (
                              <div key={vm.key} className="flex items-center gap-2 text-xs">
                                <span className="px-2 py-1.5 rounded bg-stone-200 font-bold text-stone-700 shrink-0">
                                  {`{{${vm.key}}}`}
                                </span>
                                <select
                                  value={vm.source}
                                  onChange={(e) => {
                                    const next = [...draft.variableMappings];
                                    next[idx] = { ...next[idx], source: e.target.value };
                                    setDraft((p) => ({ ...p, variableMappings: next }));
                                  }}
                                  className="flex-1 px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg focus:outline-none"
                                >
                                  {VAR_SOURCES.map((vs) => (
                                    <option key={vs.value} value={vs.value}>
                                      {vs.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Actions + Test Send */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-200">
                        <div className="flex items-center gap-2">
                          <input
                            type="tel"
                            maxLength={10}
                            value={testPhone}
                            onChange={(e) => setTestPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="Test WhatsApp (10 digits)"
                            className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs w-44 focus:outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            disabled={testingId === rule._id || rule.templateStatusSnapshot !== 'APPROVED'}
                            onClick={() => handleTestSend(rule._id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-45 cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>{testingId === rule._id ? 'Sending...' : 'Test'}</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingRuleId(null)}
                            className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingId === rule._id}
                            onClick={() => handleSaveRule(rule._id)}
                            className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-primary hover:bg-primary-light text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{savingId === rule._id ? 'Saving...' : 'Save Rule'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ================= APPROVAL QUEUE ================= */}
      {subView === 'queue' && (
        <div className="space-y-3">
          {queue.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-stone-500">
              No queued broadcasts yet. New offers, trending sarees, and newly approved templates will appear here for your approval before sending.
            </div>
          ) : (
            queue.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-stone-900">{item.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                        item.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : item.status === 'sent'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : item.status === 'dismissed'
                          ? 'bg-stone-100 text-stone-500 border-stone-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  {item.summary && <p className="text-xs text-stone-500 mt-1">{item.summary}</p>}
                  <div className="flex flex-wrap gap-3 text-[11px] text-stone-500 mt-2">
                    <span>Template: <strong className="text-stone-800">{item.templateName || '—'}</strong></span>
                    <span>Audience: <strong className="text-stone-800">{item.targetSegment?.replace(/_/g, ' ')}</strong></span>
                    {item.status === 'sent' && (
                      <span>
                        Result: <strong className="text-emerald-700">{item.sentCount} sent</strong> /{' '}
                        {item.skippedCount} skipped / {item.failedCount} failed
                      </span>
                    )}
                  </div>
                </div>
                {item.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={queueBusyId === item._id}
                      onClick={() => handleDismissQueue(item._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Dismiss
                    </button>
                    <button
                      type="button"
                      disabled={queueBusyId === item._id}
                      onClick={() => handleApproveQueue(item)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{queueBusyId === item._id ? 'Sending...' : 'Approve & Send'}</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ================= SEGMENT BROADCAST ================= */}
      {subView === 'broadcast' && (
        <form onSubmit={handleManualBroadcast} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-xs text-xs">
          <div>
            <h4 className="font-serif text-base font-bold text-primary">Send Approved Template to Audience Segment</h4>
            <p className="text-stone-500 mt-0.5">
              Choose any verified Meta template and launch straight to All Customers, New Users, Repeat Buyers, VIPs, or Inactive users.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-bold text-stone-700 block mb-1">Campaign Label</label>
              <input
                type="text"
                value={manualForm.title}
                onChange={(e) => setManualForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Festive Bridal Offer"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">APPROVED Template *</label>
              <select
                required
                value={manualForm.templateName}
                onChange={(e) => {
                  const found = approvedTemplates.find((t) => t.name === e.target.value);
                  setManualForm((p) => ({
                    ...p,
                    templateName: e.target.value,
                    templateLanguage: found?.language || 'en_US',
                  }));
                }}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
              >
                <option value="">-- Select Approved Template --</option>
                {approvedTemplates.map((t) => (
                  <option key={t._id || t.name} value={t.name}>
                    {t.name} ({t.language || 'en_US'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-stone-700 block mb-1">Target Segment *</label>
              <select
                value={manualForm.targetSegment}
                onChange={(e) => setManualForm((p) => ({ ...p, targetSegment: e.target.value }))}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:border-primary"
              >
                {BROADCAST_SEGMENTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label} ({segments[s.value] || 0})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-stone-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Opted-out ({segments.optedOut || 0}) & daily-capped users auto-skipped
            </span>
            <button
              type="submit"
              disabled={broadcasting || approvedTemplates.length === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-light text-white font-bold uppercase tracking-wider disabled:opacity-45 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{broadcasting ? 'Sending...' : 'Launch Broadcast'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ================= SEND LOGS ================= */}
      {subView === 'logs' && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto shadow-xs">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-stone-500">No automation send logs yet.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2.5">Recipient</th>
                  <th className="px-4 py-2.5">Event</th>
                  <th className="px-4 py-2.5">Template</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td className="px-4 py-2.5 font-medium text-stone-800 whitespace-nowrap">
                      {l.recipientName || 'Customer'}
                      <div className="text-[10px] text-stone-400">+{l.recipientPhone}</div>
                    </td>
                    <td className="px-4 py-2.5 text-stone-600 whitespace-nowrap">{l.eventType}</td>
                    <td className="px-4 py-2.5 text-stone-700 whitespace-nowrap">{l.templateName}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          l.status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700'
                            : l.status === 'skipped'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[11px] text-stone-500 max-w-xs truncate">{l.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default WhatsAiAutomationsTab;
