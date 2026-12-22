import React, { useEffect, useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { whatsAiApi, productApi } from '../../services/api.js';
import toast from 'react-hot-toast';
import {
  MessageCircle,
  Megaphone,
  FileText,
  FileSpreadsheet,
  Download,
  Users,
  Inbox,
  Plus,
  Send,
  RefreshCw,
  Trash2,
  Upload,
  CheckCircle2,
  Clock,
  X,
  Search,
  ShoppingBag,
  Sparkles,
  Image as ImageIcon,
  Eye,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
} from 'lucide-react';

const STATUS_BADGE = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_ADMIN_APPROVAL: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  DISABLED: 'bg-stone-100 text-stone-600 border-stone-200',
  DRAFT: 'bg-stone-100 text-stone-600 border-stone-200',
};

const CAMP_STATUS_STYLE = {
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  running: 'bg-amber-50 text-amber-700 border-amber-200',
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  draft: 'bg-stone-100 text-stone-600 border-stone-200',
};

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Reusable Zero-Popup Inline 2-Step Confirm Delete Button
const InlineConfirmButton = ({
  onConfirm,
  label = '',
  title = 'Delete',
  iconOnly = false,
  className = '',
  disabled = false,
}) => {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5 shrink-0">
        <span className="text-[10px] font-bold text-rose-700 px-1">Sure?</span>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            onConfirm();
          }}
          className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="px-1.5 py-0.5 rounded bg-white hover:bg-stone-100 text-stone-600 border border-stone-200 text-[10px] font-bold cursor-pointer"
        >
          No
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setConfirming(true)}
      title={title}
      className={
        className ||
        (iconOnly
          ? 'p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-40'
          : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition cursor-pointer disabled:opacity-40')
      }
    >
      <Trash2 className="w-3.5 h-3.5 shrink-0" />
      {!iconOnly && label && <span>{label}</span>}
    </button>
  );
};

// Reusable WhatsApp Bubble Preview
const WhatsAppBubble = ({ headerType, headerText, mediaUrl, bodyText, footerText }) => (
  <div className="rounded-xl p-3 bg-[#EFEAE2] border border-stone-200/80">
    <div className="bg-white rounded-xl rounded-tl-xs shadow-xs overflow-hidden max-w-full">
      {['IMAGE', 'VIDEO', 'DOCUMENT'].includes(headerType) && mediaUrl && (
        headerType === 'IMAGE' ? (
          <img src={mediaUrl} alt="Header" className="w-full h-36 object-cover bg-stone-100" />
        ) : (
          <div className="h-20 bg-stone-100 flex items-center justify-center text-[11px] font-bold text-stone-500">
            {headerType} ATTACHMENT
          </div>
        )
      )}
      <div className="p-2.5 space-y-1">
        {headerType === 'TEXT' && headerText && (
          <p className="text-[11px] font-extrabold text-stone-900">{headerText}</p>
        )}
        <p className="text-xs text-stone-800 whitespace-pre-wrap leading-relaxed break-words">
          {bodyText || 'Your WhatsApp message preview appears here...'}
        </p>
        {footerText && (
          <p className="text-[10px] text-stone-400 pt-0.5">{footerText}</p>
        )}
        <div className="flex items-center justify-end gap-1 pt-0.5">
          <span className="text-[9px] text-stone-400">12:00 PM</span>
          <CheckCheck className="w-3 h-3 text-sky-500" />
        </div>
      </div>
    </div>
  </div>
);

const AdminWhatsApp = () => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [waStatus, setWaStatus] = useState(null);
  const [activeTab, setActiveTab] = useState('campaigns'); // campaigns | quicksend | templates | contacts | inbox

  // Inline Sub-Views (ZERO overlay popups!)
  const [campaignView, setCampaignView] = useState('list'); // list | create | report
  const [templateView, setTemplateView] = useState('list'); // list | create
  const [contactsView, setContactsView] = useState('members'); // members | add

  // Shared Data
  const [groups, setGroups] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [storeProducts, setStoreProducts] = useState([]);

  // Contacts & Groups
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [addContactMode, setAddContactMode] = useState('single'); // single | existing | excel
  const [targetGroupForAdd, setTargetGroupForAdd] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', phone: '', email: '' });
  const [excelFileName, setExcelFileName] = useState('');
  const [excelPreviewRows, setExcelPreviewRows] = useState([]);
  const [allContactsPool, setAllContactsPool] = useState([]);
  const [allContactsTotal, setAllContactsTotal] = useState(0);
  const [existingSearch, setExistingSearch] = useState('');
  const [selectedExistingIds, setSelectedExistingIds] = useState([]);
  const [loadingPool, setLoadingPool] = useState(false);
  const [syncingOrders, setSyncingOrders] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);

  // Templates Form
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [tplForm, setTplForm] = useState({
    name: '',
    category: 'MARKETING',
    language: 'en',
    headerType: 'NONE',
    headerText: '',
    bodyText: '',
    footerText: '',
    mediaUrl: '',
    sample1: 'Customer Name',
    sample2: 'Special Offer',
  });

  // Campaigns Form & Report
  const [campForm, setCampForm] = useState({
    name: '',
    targetGroup: '',
    template: '',
    scheduledAt: '',
    var1: 'contact.name',
    selectedProductId: '',
  });
  const [reportData, setReportData] = useState(null);
  const [busy, setBusy] = useState(false);

  // Quick Send
  const [directForm, setDirectForm] = useState({
    phone: '',
    templateName: '',
    language: 'en',
    var1: '',
    var2: '',
  });

  // Inbox
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');

  const approvedTemplates = templates.filter((t) => t.metaStatus === 'APPROVED');
  const isReady = Boolean(waStatus?.isEnabled && waStatus?.clientReady);
  const sendingBlocked = Boolean(waStatus?.whatsappDisconnectedExplicitly);
  const selectedGroupObj = groups.find((g) => g._id === selectedGroupId) || null;
  const validPreviewRows = excelPreviewRows.filter((r) => r.valid);

  // Summary KPIs
  const totalSent = campaigns.reduce((sum, c) => sum + (c.sent || 0), 0);
  const totalDelivered = campaigns.reduce((sum, c) => sum + (c.delivered || 0), 0);
  const totalFailed = campaigns.reduce((sum, c) => sum + (c.failed || 0), 0);
  const totalAttempted = totalSent + totalFailed;
  const deliveryRate = totalSent > 0 ? Math.round((totalDelivered / totalSent) * 100) : 0;

  const loadStatus = useCallback(async (refresh = false) => {
    try {
      setStatusLoading(true);
      const res = await whatsAiApi.getMyStatus(refresh);
      setWaStatus(res?.whatsAi || null);
    } catch (err) {
      toast.error(err?.message || 'Could not load WhatsApp status');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadCoreData = useCallback(async () => {
    const [gRes, tRes, cRes, pRes] = await Promise.all([
      whatsAiApi.getGroups().catch(() => null),
      whatsAiApi.getTemplates().catch(() => null),
      whatsAiApi.getCampaigns().catch(() => null),
      productApi.getProducts({ limit: 30 }).catch(() => null),
    ]);
    if (gRes?.data?.groups) setGroups(gRes.data.groups);
    if (tRes?.data?.templates) setTemplates(tRes.data.templates);
    if (cRes?.data?.campaigns) setCampaigns(cRes.data.campaigns);
    if (pRes?.products) setStoreProducts(pRes.products);
  }, []);

  const loadContacts = useCallback(
    async (groupId = selectedGroupId, search = contactSearch) => {
      try {
        const params = { limit: 50, page: 1 };
        if (groupId) params.group = groupId;
        if (search.trim()) params.search = search.trim();
        const res = await whatsAiApi.getContacts(params);
        setContacts(res?.data?.contacts || []);
      } catch (err) {
        toast.error(err?.message || 'Could not load contacts');
      }
    },
    [selectedGroupId, contactSearch]
  );

  const loadAllContactsPool = useCallback(async () => {
    try {
      setLoadingPool(true);
      const res = await whatsAiApi.getContacts({ limit: 100, page: 1 });
      const list = res?.data?.contacts || [];
      setAllContactsPool(list);
      setAllContactsTotal(res?.data?.pagination?.total ?? list.length);
    } catch {
      // Silent fallback
    } finally {
      setLoadingPool(false);
    }
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const res = await whatsAiApi.getConversations();
      setConversations(res?.data?.conversations || []);
    } catch (err) {
      toast.error(err?.message || 'Could not load inbox');
    }
  }, []);

  useEffect(() => {
    loadStatus(false);
  }, [loadStatus]);

  useEffect(() => {
    if (isReady) {
      loadCoreData();
      loadAllContactsPool();
    }
  }, [isReady, loadCoreData, loadAllContactsPool]);

  useEffect(() => {
    if (isReady && activeTab === 'contacts') {
      loadContacts(selectedGroupId, contactSearch);
      loadAllContactsPool();
    }
  }, [activeTab, selectedGroupId, isReady, loadContacts, loadAllContactsPool, contactSearch]);

  useEffect(() => {
    if (isReady && activeTab === 'inbox') {
      loadConversations();
    }
  }, [activeTab, isReady, loadConversations]);

  // Auto-poll running campaign report every 5s
  useEffect(() => {
    if (campaignView !== 'report' || !reportData?.campaign?._id || reportData.campaign.status !== 'running') return;
    const id = reportData.campaign._id;
    const timer = setInterval(async () => {
      try {
        const res = await whatsAiApi.getCampaignDetail(id);
        if (res?.data) setReportData(res.data);
      } catch {
        // Silent retry
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [campaignView, reportData?.campaign?._id, reportData?.campaign?.status]);

  // ================= HANDLERS: GROUPS & CONTACTS =================
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const trimmed = newGroupName.trim();
    if (!trimmed) {
      toast.error('Please enter a group name');
      return;
    }
    try {
      setBusy(true);
      const res = await whatsAiApi.createGroup({ name: trimmed });
      const createdId = res?.data?.group?._id;
      setNewGroupName('');
      toast.success(`Group "${trimmed}" created`);
      await loadCoreData();
      if (createdId) {
        setSelectedGroupId(createdId);
        setContactsView('members');
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to create group');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGroup = async (id, name = '') => {
    try {
      await whatsAiApi.deleteGroup(id);
      if (selectedGroupId === id) setSelectedGroupId('');
      setContactsView('members');
      toast.success(name ? `Deleted "${name}"` : 'Group deleted');
      await loadCoreData();
      loadAllContactsPool();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete group');
    }
  };

  const openAddContactsInline = (mode = 'single') => {
    setAddContactMode(mode);
    setTargetGroupForAdd(selectedGroupId || groups[0]?._id || '');
    setContactForm({ name: '', phone: '', email: '' });
    setExcelFileName('');
    setExcelPreviewRows([]);
    setExistingSearch('');
    setSelectedExistingIds([]);
    loadAllContactsPool();
    setContactsView('add');
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const groupIdToUse = targetGroupForAdd || selectedGroupId;
      await whatsAiApi.createContact({
        ...contactForm,
        group: groupIdToUse ? [groupIdToUse] : [],
      });
      setContactForm({ name: '', phone: '', email: '' });
      setContactsView('members');
      if (groupIdToUse && groupIdToUse !== selectedGroupId) {
        setSelectedGroupId(groupIdToUse);
      }
      toast.success('Contact added to group!');
      loadContacts(groupIdToUse || selectedGroupId, contactSearch);
      loadAllContactsPool();
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Could not add contact');
    } finally {
      setBusy(false);
    }
  };

  const handleAssignSelectedExisting = async () => {
    const groupIdToUse = targetGroupForAdd || selectedGroupId;
    if (!groupIdToUse) {
      toast.error('Please select a group first');
      return;
    }
    if (!selectedExistingIds.length) {
      toast.error('Select at least one contact');
      return;
    }
    try {
      setBusy(true);
      await Promise.all(
        selectedExistingIds.map(async (contactId) => {
          const contact = allContactsPool.find((c) => c._id === contactId);
          const existingGroupIds = (contact?.group || []).map((g) => String(g._id || g));
          if (existingGroupIds.includes(String(groupIdToUse))) return;
          const nextGroups = [...new Set([...existingGroupIds, String(groupIdToUse)])];
          await whatsAiApi.updateContact(contactId, { group: nextGroups });
        })
      );
      toast.success(`Added ${selectedExistingIds.length} contact${selectedExistingIds.length === 1 ? '' : 's'}!`);
      setContactsView('members');
      setSelectedExistingIds([]);
      if (groupIdToUse !== selectedGroupId) setSelectedGroupId(groupIdToUse);
      await loadContacts(groupIdToUse, contactSearch);
      await loadAllContactsPool();
      await loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Could not add selected contacts');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFromGroup = async (contact) => {
    if (!selectedGroupId) return;
    try {
      const remaining = (contact.group || [])
        .map((g) => String(g._id || g))
        .filter((id) => id !== String(selectedGroupId));
      await whatsAiApi.updateContact(contact._id, { group: remaining });
      toast.success(`Removed "${contact.name}" from ${selectedGroupObj?.name || 'group'}`);
      loadContacts();
      loadAllContactsPool();
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Could not remove from group');
    }
  };

  const handleDeleteContact = async (id) => {
    try {
      await whatsAiApi.deleteContact(id);
      toast.success('Contact deleted');
      loadContacts();
      loadAllContactsPool();
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Delete failed');
    }
  };

  const extractCellByKeys = (row, keys) => {
    const entries = Object.entries(row || {});
    for (const key of keys) {
      const found = entries.find(([k]) => k.toLowerCase().replace(/[^a-z0-9]/g, '') === key);
      if (found && found[1] !== undefined && found[1] !== null && String(found[1]).trim() !== '') {
        return String(found[1]).trim();
      }
    }
    return '';
  };

  const handleExcelFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        toast.error('No sheet found in this file');
        return;
      }
      const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
      if (!rawRows.length) {
        toast.error('This sheet is empty');
        return;
      }
      const seenPhones = new Set();
      const parsed = rawRows.map((row, idx) => {
        const rawName = extractCellByKeys(row, ['name', 'fullname', 'customer', 'customername', 'contactname']);
        const rawPhone = extractCellByKeys(row, ['phone', 'phonenumber', 'mobile', 'mobilenumber', 'number', 'whatsapp', 'whatsappnumber', 'contact']);
        const rawEmail = extractCellByKeys(row, ['email', 'emailaddress', 'mail']);
        const vals = Object.values(row || {}).map((v) => String(v ?? '').trim());
        const name = rawName || vals[0] || 'Customer';
        const phoneStr = rawPhone || vals[1] || '';
        const digits = phoneStr.replace(/\D/g, '');
        const normKey = digits.length >= 10 ? digits.slice(-10) : digits;
        const isDuplicate = normKey && seenPhones.has(normKey);
        const valid = digits.length >= 10 && digits.length <= 15 && !isDuplicate;
        if (valid) seenPhones.add(normKey);
        return {
          id: `${idx}-${Date.now()}`,
          name: name.replace(/[\r\n,"]+/g, ' ').trim(),
          phone: digits || phoneStr,
          email: rawEmail.replace(/[\r\n,"]+/g, '').trim(),
          valid,
          reason: isDuplicate ? 'Duplicate' : digits.length < 10 ? 'Invalid number' : digits.length > 15 ? 'Too long' : '',
        };
      });
      setExcelFileName(file.name);
      setExcelPreviewRows(parsed);
      const validCount = parsed.filter((r) => r.valid).length;
      toast.success(`Loaded ${validCount} valid contact${validCount === 1 ? '' : 's'} — review & click Add!`);
    } catch {
      toast.error('Could not read Excel/CSV file. Upload a valid .xlsx, .xls, or .csv sheet.');
    }
  };

  const handleSaveExcelPreview = async () => {
    if (!validPreviewRows.length) {
      toast.error('No valid contacts to add');
      return;
    }
    try {
      setImportingCsv(true);
      const csvLines = ['name,phone,email'];
      for (const row of validPreviewRows) {
        csvLines.push(`"${row.name || 'Customer'}","${row.phone}","${row.email || ''}"`);
      }
      const csvFile = new File([csvLines.join('\n')], 'contacts-import.csv', { type: 'text/csv' });
      const fd = new FormData();
      fd.append('file', csvFile);
      const groupIdToUse = targetGroupForAdd || selectedGroupId;
      if (groupIdToUse) fd.append('groupId', groupIdToUse);

      const res = await whatsAiApi.importContactsCsv(fd);
      toast.success(res?.message || `Added ${res?.data?.imported ?? validPreviewRows.length} contacts!`);
      setContactsView('members');
      setExcelFileName('');
      setExcelPreviewRows([]);
      if (groupIdToUse && groupIdToUse !== selectedGroupId) setSelectedGroupId(groupIdToUse);
      loadContacts(groupIdToUse || selectedGroupId, contactSearch);
      loadAllContactsPool();
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Bulk import failed');
    } finally {
      setImportingCsv(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample = 'name,phone,email\nPriya Sharma,9876543210,priya@example.com\nAnanya Verma,9123456789,ananya@example.com\n';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contacts-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSyncStoreOrders = async () => {
    if (!selectedGroupId) {
      toast('Please select a Customer Group on the left first', { icon: 'ℹ️' });
      return;
    }
    try {
      setSyncingOrders(true);
      const res = await whatsAiApi.syncOrdersToGroup(selectedGroupId);
      toast.success(
        res?.data?.imported !== undefined
          ? `Synced ${res.data.imported} new customers (${res.data.skipped || 0} already added)`
          : res?.message || 'Sync complete'
      );
      loadContacts();
      loadAllContactsPool();
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Order customer sync failed');
    } finally {
      setSyncingOrders(false);
    }
  };

  // ================= HANDLERS: TEMPLATES =================
  const handleUploadTplMedia = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingMedia(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await whatsAiApi.uploadTemplateMedia(fd);
      if (res?.data?.url) {
        setTplForm((prev) => ({ ...prev, mediaUrl: res.data.url }));
        toast.success('Header media uploaded');
      }
    } catch (err) {
      toast.error(err?.message || 'Media upload failed');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const variables = [];
      if (tplForm.bodyText.includes('{{1}}')) variables.push({ key: '1', value: tplForm.sample1 || 'Customer' });
      if (tplForm.bodyText.includes('{{2}}')) variables.push({ key: '2', value: tplForm.sample2 || 'Offer' });

      await whatsAiApi.createTemplate({
        name: tplForm.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
        category: tplForm.category,
        language: tplForm.language,
        headerType: tplForm.headerType,
        headerText: tplForm.headerType === 'TEXT' ? tplForm.headerText : '',
        bodyText: tplForm.bodyText,
        footerText: tplForm.footerText,
        mediaUrl: ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(tplForm.headerType) ? tplForm.mediaUrl : '',
        variables,
      });
      toast.success('Template submitted for approval!');
      setTemplateView('list');
      setTplForm({
        name: '',
        category: 'MARKETING',
        language: 'en',
        headerType: 'NONE',
        headerText: '',
        bodyText: '',
        footerText: '',
        mediaUrl: '',
        sample1: 'Customer Name',
        sample2: 'Special Offer',
      });
      await loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Failed to submit template');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTemplate = async (id) => {
    try {
      await whatsAiApi.deleteTemplate(id);
      toast.success('Template deleted');
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Delete failed');
    }
  };

  const handleSubmitDraft = async (id) => {
    try {
      await whatsAiApi.submitTemplateToAdmin(id);
      toast.success('Submitted to Admin for Meta approval');
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Submit failed');
    }
  };

  // ================= HANDLERS: CAMPAIGNS =================
  const handlePickProductForCampaign = (productId) => {
    const prod = storeProducts.find((p) => p._id === productId);
    setCampForm((prev) => ({
      ...prev,
      selectedProductId: productId,
      name: prod && !prev.name ? `Trending: ${prod.name.slice(0, 32)}` : prev.name,
    }));
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      await whatsAiApi.createCampaign({
        name: campForm.name.trim(),
        targetGroup: campForm.targetGroup,
        template: campForm.template,
        ...(campForm.scheduledAt ? { scheduledAt: new Date(campForm.scheduledAt).toISOString() } : {}),
        variablesMapping: { '1': campForm.var1 || 'contact.name' },
      });
      toast.success('Campaign created!');
      setCampaignView('list');
      setCampForm({ name: '', targetGroup: '', template: '', scheduledAt: '', var1: 'contact.name', selectedProductId: '' });
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Failed to create campaign');
    } finally {
      setBusy(false);
    }
  };

  const handleSendCampaign = async (id) => {
    try {
      setBusy(true);
      await whatsAiApi.sendCampaign(id);
      toast.success('Campaign started sending!');
      await loadCoreData();
      const detail = await whatsAiApi.getCampaignDetail(id);
      if (detail?.data) {
        setReportData(detail.data);
        setCampaignView('report');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not start campaign');
    } finally {
      setBusy(false);
    }
  };

  const handleViewReport = async (id) => {
    try {
      const res = await whatsAiApi.getCampaignDetail(id);
      if (res?.data) {
        setReportData(res.data);
        setCampaignView('report');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not load report');
    }
  };

  const handleDeleteCampaign = async (id) => {
    try {
      await whatsAiApi.deleteCampaign(id);
      toast.success('Campaign deleted');
      if (reportData?.campaign?._id === id) {
        setReportData(null);
        setCampaignView('list');
      }
      loadCoreData();
    } catch (err) {
      toast.error(err?.message || 'Delete failed');
    }
  };

  // ================= HANDLERS: QUICK SEND & INBOX =================
  const handleSendDirectTemplate = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const vars = [];
      if (directForm.var1.trim()) vars.push({ key: '1', value: directForm.var1.trim() });
      if (directForm.var2.trim()) vars.push({ key: '2', value: directForm.var2.trim() });
      await whatsAiApi.sendTemplateDirect({
        phone: directForm.phone.trim(),
        templateName: directForm.templateName,
        language: directForm.language || 'en',
        ...(vars.length ? { variables: vars } : {}),
      });
      toast.success('Template message sent on WhatsApp!');
      setDirectForm({ phone: '', templateName: '', language: 'en', var1: '', var2: '' });
      loadConversations();
    } catch (err) {
      toast.error(err?.message || 'Failed to send template');
    } finally {
      setBusy(false);
    }
  };

  const openConversation = async (conv) => {
    setActiveConv(conv);
    try {
      const res = await whatsAiApi.getMessages(conv._id);
      setMessages(res?.data?.messages || []);
      setConversations((prev) => prev.map((c) => (c._id === conv._id ? { ...c, unreadCount: 0 } : c)));
    } catch (err) {
      toast.error(err?.message || 'Could not load messages');
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeConv || !replyText.trim()) return;
    try {
      setBusy(true);
      const res = await whatsAiApi.replyConversation(activeConv._id, replyText.trim());
      if (res?.data?.message) setMessages((prev) => [...prev, res.data.message]);
      setReplyText('');
    } catch (err) {
      toast.error(err?.message || 'Reply failed (check 24h window)');
    } finally {
      setBusy(false);
    }
  };

  const handleResolveConv = async () => {
    if (!activeConv) return;
    try {
      await whatsAiApi.resolveConversation(activeConv._id);
      toast.success('Conversation resolved');
      setActiveConv((prev) => (prev ? { ...prev, status: 'resolved' } : null));
      loadConversations();
    } catch (err) {
      toast.error(err?.message || 'Failed to resolve');
    }
  };

  const selectedQuickTpl = approvedTemplates.find(
    (t) => (t.whatsappTemplateName || t.name) === directForm.templateName
  );

  return (
    <AdminLayout title="WhatsApp Marketing">
      {statusLoading ? (
        <div className="py-20 text-center text-sm text-brandText-muted font-medium">
          Loading WhatsApp Marketing workspace...
        </div>
      ) : !isReady ? (
        <div className="max-w-lg mx-auto my-10 bg-white rounded-3xl border border-gold/35 shadow-sm p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-xs">
            <MessageCircle className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-primary">
            WhatsApp Marketing Not Activated Yet
          </h2>
          <p className="text-xs text-brandText-muted leading-relaxed">
            Ask your Admin to enable WhatsApp Marketing for your store. Once activated, you can launch offers, manage customer groups, and reply to shoppers right here.
          </p>
          <button
            type="button"
            onClick={() => loadStatus(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-light text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Check Status Again</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4 pb-6">
          {/* ============ COMPACT ROYAL HEADER ============ */}
          <div className="relative overflow-hidden bg-gradient-to-r from-[#4A1220] via-primary to-[#6F1F33] text-white rounded-2xl p-4 sm:p-5 border border-gold/35 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#25D366]/15 border border-[#25D366]/40 flex items-center justify-center text-[#5CEB91] shrink-0">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-serif text-lg sm:text-xl font-bold text-white tracking-tight">
                      WhatsApp Marketing
                    </h2>
                    <span
                      title={
                        waStatus.connected
                          ? 'Your own Meta WhatsApp Business number is connected'
                          : sendingBlocked
                          ? 'Your number is disconnected — reconnect in Admin panel to resume sending'
                          : 'Ready to use with agency defaults until your own Meta number is connected'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        waStatus.connected
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                          : sendingBlocked
                          ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                          : 'bg-gold/20 text-gold-light border-gold/40'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          waStatus.connected
                            ? 'bg-emerald-300'
                            : sendingBlocked
                            ? 'bg-rose-300'
                            : 'bg-gold-light'
                        }`}
                      />
                      {waStatus.connected ? 'Connected' : sendingBlocked ? 'Disconnected' : 'Agency Ready'}
                    </span>
                  </div>
                  <p className="text-[11px] text-cream/80 truncate mt-0.5">
                    Send festive offers, trending launches & order broadcasts directly on WhatsApp
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  disabled={sendingBlocked}
                  onClick={() => setActiveTab('quicksend')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-stone-950 text-xs font-extrabold shadow-xs transition cursor-pointer disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Quick Send</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('campaigns');
                    setCampaignView('create');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold hover:bg-gold-light text-primary text-xs font-extrabold shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Campaign</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    loadStatus(true);
                    loadCoreData();
                    loadAllContactsPool();
                  }}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
                  title="Refresh data"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Only show a banner when sending is explicitly blocked */}
          {sendingBlocked && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Your WhatsApp number is disconnected. Sending is paused until Admin reconnects your Meta WhatsApp credentials.</span>
            </div>
          )}

          {/* ============ 4 COMPACT KPI STAT CARDS ============ */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                label: 'Total Customers',
                value: allContactsTotal,
                sub: `${groups.length} group${groups.length === 1 ? '' : 's'}`,
                icon: Users,
                accent: 'text-primary bg-primary/10 border-primary/15',
              },
              {
                label: 'Approved Templates',
                value: approvedTemplates.length,
                sub: `${templates.length} total created`,
                icon: FileText,
                accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
              },
              {
                label: 'Campaigns',
                value: campaigns.length,
                sub: `${campaigns.filter((c) => c.status === 'running').length} active now`,
                icon: Megaphone,
                accent: 'text-amber-700 bg-amber-50 border-amber-200',
              },
              {
                label: 'Messages Sent',
                value: totalSent,
                sub: totalSent > 0 ? `${deliveryRate}% delivered` : totalAttempted > 0 ? `${totalFailed} failed` : 'No sends yet',
                icon: CheckCheck,
                accent: 'text-sky-700 bg-sky-50 border-sky-200',
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white rounded-2xl border border-stone-200/80 p-3.5 shadow-xs flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 truncate">
                    {kpi.label}
                  </p>
                  <p className="font-serif text-xl sm:text-2xl font-black text-stone-950 leading-tight mt-0.5">
                    {kpi.value}
                  </p>
                  <p className="text-[10px] font-semibold text-stone-400 truncate mt-0.5">{kpi.sub}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.accent}`}>
                  <kpi.icon className="w-4.5 h-4.5" />
                </div>
              </div>
            ))}
          </div>

          {/* ============ SEGMENTED TAB BAR ============ */}
          <div className="bg-white rounded-2xl border border-gold/30 p-1.5 shadow-xs flex gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'campaigns', label: 'Campaigns', icon: Megaphone, count: campaigns.length },
              { id: 'quicksend', label: 'Quick Send', icon: Send },
              { id: 'templates', label: 'Templates', icon: FileText, count: templates.length },
              { id: 'contacts', label: 'Contacts & Groups', icon: Users, count: groups.length },
              { id: 'inbox', label: 'Inbox', icon: Inbox },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  if (t.id === 'campaigns') setCampaignView('list');
                  if (t.id === 'templates') setTemplateView('list');
                  if (t.id === 'contacts') setContactsView('members');
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex-1 sm:flex-initial ${
                  activeTab === t.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-stone-600 hover:bg-cream hover:text-primary'
                }`}
              >
                <t.icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
                {typeof t.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none font-bold ${
                      activeTab === t.id ? 'bg-white/20 text-white' : 'bg-cream text-primary'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* ========================================================= */}
          {/* TAB 1: CAMPAIGNS (INLINE LIST / CREATE / REPORT)          */}
          {/* ========================================================= */}
          {activeTab === 'campaigns' && (
            <div className="space-y-4">
              {campaignView === 'create' ? (
                <div className="bg-white rounded-2xl border border-gold/30 shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 bg-cream/70 border-b border-gold/25 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setCampaignView('list')}
                        className="p-1.5 rounded-lg bg-white border border-stone-200 hover:border-primary text-stone-700 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div>
                        <h3 className="font-serif text-base font-bold text-primary">Create New Offer Campaign</h3>
                        <p className="text-[11px] text-stone-500">Pick a group and an approved WhatsApp template to broadcast</p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleCreateCampaign} className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-3">
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">Optional: Pick a Store Product</label>
                        <select
                          value={campForm.selectedProductId}
                          onChange={(e) => handlePickProductForCampaign(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-primary"
                        >
                          <option value="">-- Select product to auto-name --</option>
                          {storeProducts.map((p) => (
                            <option key={p._id} value={p._id}>
                              {p.name} (₹{p.discountPrice || p.price})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">Campaign Name *</label>
                        <input
                          required
                          value={campForm.name}
                          onChange={(e) => setCampForm({ ...campForm, name: e.target.value })}
                          placeholder="e.g. Festive Saree Launch"
                          className="w-full px-3 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">Target Customer Group *</label>
                        <select
                          required
                          value={campForm.targetGroup}
                          onChange={(e) => setCampForm({ ...campForm, targetGroup: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-primary"
                        >
                          <option value="">-- Select Group --</option>
                          {groups.map((g) => (
                            <option key={g._id} value={g._id}>
                              {g.name} ({g.contactCount || 0} contacts)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">Approved Template *</label>
                        <select
                          required
                          value={campForm.template}
                          onChange={(e) => setCampForm({ ...campForm, template: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-primary"
                        >
                          <option value="">-- Select APPROVED Template --</option>
                          {approvedTemplates.map((t) => (
                            <option key={t._id} value={t._id}>
                              {t.name} ({t.category})
                            </option>
                          ))}
                        </select>
                        {approvedTemplates.length === 0 && (
                          <p className="text-[10px] text-amber-700 mt-1">
                            No APPROVED templates yet. Submit one in the Templates tab first.
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Variable {'{{1}}'}</label>
                          <select
                            value={campForm.var1}
                            onChange={(e) => setCampForm({ ...campForm, var1: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-primary"
                          >
                            <option value="contact.name">Customer Name</option>
                            <option value="contact.phone">Customer Phone</option>
                            <option value="contact.email">Customer Email</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Schedule (Optional)</label>
                          <input
                            type="datetime-local"
                            value={campForm.scheduledAt}
                            onChange={(e) => setCampForm({ ...campForm, scheduledAt: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right: Live Selected Template Preview */}
                    <div className="flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                          Message Preview
                        </p>
                        {(() => {
                          const tpl = approvedTemplates.find((t) => t._id === campForm.template);
                          return (
                            <WhatsAppBubble
                              headerType={tpl?.headerType || 'NONE'}
                              headerText={tpl?.headerText}
                              mediaUrl={tpl?.mediaUrl}
                              bodyText={tpl?.bodyPreview || 'Select an approved template on the left to preview the message your customers will receive.'}
                              footerText={tpl?.footerText}
                            />
                          );
                        })()}
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => setCampaignView('list')}
                          className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-light text-white font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                        >
                          {busy ? 'Creating...' : 'Create Campaign'}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              ) : campaignView === 'report' && reportData?.campaign ? (
                <div className="bg-white rounded-2xl border border-gold/30 shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 bg-cream/70 border-b border-gold/25 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setCampaignView('list')}
                        className="p-1.5 rounded-lg bg-white border border-stone-200 hover:border-primary text-stone-700 cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <h3 className="font-serif text-base font-bold text-primary truncate">
                          {reportData.campaign.name}
                        </h3>
                        <p className="text-[11px] text-stone-500">Campaign Delivery Report</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleViewReport(reportData.campaign._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Refresh
                      </button>
                      <InlineConfirmButton
                        label="Delete"
                        onConfirm={() => handleDeleteCampaign(reportData.campaign._id)}
                      />
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                        <p className="font-serif text-xl font-black text-stone-900">{reportData.campaign.sent || 0}</p>
                        <p className="text-[10px] font-bold uppercase text-stone-500">Sent</p>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                        <p className="font-serif text-xl font-black text-emerald-700">{reportData.campaign.delivered || 0}</p>
                        <p className="text-[10px] font-bold uppercase text-emerald-700">Delivered</p>
                      </div>
                      <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                        <p className="font-serif text-xl font-black text-sky-700">{reportData.campaign.read || 0}</p>
                        <p className="text-[10px] font-bold uppercase text-sky-700">Read</p>
                      </div>
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                        <p className="font-serif text-xl font-black text-rose-700">{reportData.campaign.failed || 0}</p>
                        <p className="text-[10px] font-bold uppercase text-rose-700">Failed</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-stone-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs min-w-[460px]">
                        <thead>
                          <tr className="bg-stone-50 border-b border-stone-200 text-[10px] font-black uppercase text-stone-500">
                            <th className="py-2.5 px-3">Recipient</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3">Details / Error Reason</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {(reportData.messages || []).length === 0 ? (
                            <tr>
                              <td colSpan={3} className="py-8 text-center text-stone-400">
                                No message logs yet.
                              </td>
                            </tr>
                          ) : (
                            (reportData.messages || []).map((m) => (
                              <tr key={m._id} className="hover:bg-stone-50/70">
                                <td className="py-2.5 px-3 font-mono font-semibold text-stone-800">{m.to}</td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                      m.status === 'failed'
                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                        : m.status === 'read'
                                        ? 'bg-sky-50 text-sky-700 border-sky-200'
                                        : m.status === 'delivered'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-stone-100 text-stone-600 border-stone-200'
                                    }`}
                                  >
                                    {m.status}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-[11px] text-rose-700">
                                  {m.errorReason || <span className="text-stone-400">—</span>}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : campaigns.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gold/25 p-10 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-cream border border-gold/30 flex items-center justify-center text-gold-dark">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-serif text-base font-bold text-primary">No campaigns launched yet</p>
                    <p className="text-xs text-stone-500 mt-1">
                      Create a customer group + approved template, then broadcast your first festive offer!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCampaignView('create')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create First Campaign
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {campaigns.map((camp) => {
                    const total = (camp.sent || 0) + (camp.failed || 0) || camp.totalContacts || 1;
                    const deliveredPct = Math.min(100, Math.round(((camp.delivered || 0) / total) * 100));
                    const readPct = Math.min(100, Math.round(((camp.read || 0) / total) * 100));
                    const failedPct = Math.min(100, Math.round(((camp.failed || 0) / total) * 100));
                    const allFailed = (camp.sent || 0) === 0 && (camp.failed || 0) > 0;
                    const displayStatus = allFailed ? 'failed' : camp.status || 'draft';

                    return (
                      <div
                        key={camp._id}
                        className="bg-white rounded-2xl border border-stone-200 hover:border-gold/60 transition p-4 space-y-3 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-serif text-base font-bold text-stone-900 truncate">
                              {camp.name}
                            </h4>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="px-2 py-0.5 rounded-full bg-cream text-primary border border-gold/30 text-[10px] font-bold">
                                Group: {camp.targetGroup?.name || '—'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-stone-50 text-stone-600 border border-stone-200 text-[10px] font-semibold truncate max-w-[200px]">
                                {camp.template?.name || '—'}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border shrink-0 ${
                              CAMP_STATUS_STYLE[displayStatus] || CAMP_STATUS_STYLE.draft
                            }`}
                          >
                            {displayStatus}
                          </span>
                        </div>

                        {/* Visual Delivery Progress Bar */}
                        <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden flex">
                          {readPct > 0 && <div style={{ width: `${readPct}%` }} className="bg-sky-500 h-full" />}
                          {deliveredPct > readPct && (
                            <div style={{ width: `${deliveredPct - readPct}%` }} className="bg-emerald-500 h-full" />
                          )}
                          {failedPct > 0 && <div style={{ width: `${failedPct}%` }} className="bg-rose-500 h-full" />}
                        </div>

                        <div className="grid grid-cols-4 gap-2 text-center bg-cream/55 rounded-xl p-2 border border-gold/20">
                          <div>
                            <p className="text-sm font-black text-stone-900">{camp.sent || 0}</p>
                            <p className="text-[9px] text-stone-500 font-bold uppercase">Sent</p>
                          </div>
                          <div>
                            <p className="text-sm font-black text-emerald-700">{camp.delivered || 0}</p>
                            <p className="text-[9px] text-stone-500 font-bold uppercase">Delivered</p>
                          </div>
                          <div>
                            <p className="text-sm font-black text-sky-700">{camp.read || 0}</p>
                            <p className="text-[9px] text-stone-500 font-bold uppercase">Read</p>
                          </div>
                          <div>
                            <p className="text-sm font-black text-rose-600">{camp.failed || 0}</p>
                            <p className="text-[9px] text-stone-500 font-bold uppercase">Failed</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleViewReport(camp._id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Report
                          </button>
                          {camp.status !== 'running' && (
                            <button
                              type="button"
                              disabled={busy || sendingBlocked}
                              onClick={() => handleSendCampaign(camp._id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Send className="w-3.5 h-3.5" /> Send Now
                            </button>
                          )}
                          <InlineConfirmButton
                            iconOnly
                            title="Delete campaign"
                            onConfirm={() => handleDeleteCampaign(camp._id)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: QUICK SEND (DEDICATED INLINE PAGE — ZERO POPUP)    */}
          {/* ========================================================= */}
          {activeTab === 'quicksend' && (
            <div className="bg-white rounded-2xl border border-gold/30 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-cream/70 border-b border-gold/25">
                <h3 className="font-serif text-base font-bold text-primary">Quick Send Approved Template</h3>
                <p className="text-[11px] text-stone-500">
                  Send an approved offer or update to any single WhatsApp number (works outside the 24h chat window)
                </p>
              </div>
              <form onSubmit={handleSendDirectTemplate} className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Customer WhatsApp Number *</label>
                    <input
                      required
                      value={directForm.phone}
                      onChange={(e) => setDirectForm({ ...directForm, phone: e.target.value })}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">Approved Template *</label>
                    <select
                      required
                      value={directForm.templateName}
                      onChange={(e) => setDirectForm({ ...directForm, templateName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-primary"
                    >
                      <option value="">-- Select APPROVED Template --</option>
                      {approvedTemplates.map((t) => (
                        <option key={t._id} value={t.whatsappTemplateName || t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Variable {'{{1}}'}</label>
                      <input
                        value={directForm.var1}
                        onChange={(e) => setDirectForm({ ...directForm, var1: e.target.value })}
                        placeholder="e.g. Customer Name"
                        className="w-full px-3 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Variable {'{{2}}'}</label>
                      <input
                        value={directForm.var2}
                        onChange={(e) => setDirectForm({ ...directForm, var2: e.target.value })}
                        placeholder="Optional"
                        className="w-full px-3 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || sendingBlocked}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{busy ? 'Sending...' : 'Send on WhatsApp'}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Live Preview</p>
                  <WhatsAppBubble
                    headerType={selectedQuickTpl?.headerType || 'NONE'}
                    headerText={selectedQuickTpl?.headerText}
                    mediaUrl={selectedQuickTpl?.mediaUrl}
                    bodyText={
                      selectedQuickTpl
                        ? (selectedQuickTpl.bodyPreview || '')
                            .replace('{{1}}', directForm.var1 || '{{1}}')
                            .replace('{{2}}', directForm.var2 || '{{2}}')
                        : 'Select an approved template to preview the exact WhatsApp message.'
                    }
                    footerText={selectedQuickTpl?.footerText}
                  />
                </div>
              </form>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: TEMPLATES (WHATSAPP BUBBLES + SPLIT-SCREEN BUILDER)*/}
          {/* ========================================================= */}
          {activeTab === 'templates' && (
            <div className="space-y-4">
              {templateView === 'create' ? (
                <div className="bg-white rounded-2xl border border-gold/30 shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 bg-cream/70 border-b border-gold/25 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTemplateView('list')}
                      className="p-1.5 rounded-lg bg-white border border-stone-200 hover:border-primary text-stone-700 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <h3 className="font-serif text-base font-bold text-primary">Request New WhatsApp Template</h3>
                      <p className="text-[11px] text-stone-500">Design your message & preview it live before submitting for Meta approval</p>
                    </div>
                  </div>

                  <form onSubmit={handleCreateTemplate} className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Template Name *</label>
                          <input
                            required
                            value={tplForm.name}
                            onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
                            placeholder="e.g. diwali_offer"
                            className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Category</label>
                          <select
                            value={tplForm.category}
                            onChange={(e) => setTplForm({ ...tplForm, category: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-primary"
                          >
                            <option value="MARKETING">MARKETING</option>
                            <option value="UTILITY">UTILITY</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Header Type</label>
                          <select
                            value={tplForm.headerType}
                            onChange={(e) => setTplForm({ ...tplForm, headerType: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-primary"
                          >
                            <option value="NONE">None</option>
                            <option value="TEXT">Text</option>
                            <option value="IMAGE">Image Banner</option>
                            <option value="VIDEO">Video</option>
                            <option value="DOCUMENT">PDF Document</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Language</label>
                          <input
                            value={tplForm.language}
                            onChange={(e) => setTplForm({ ...tplForm, language: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      {tplForm.headerType === 'TEXT' && (
                        <input
                          value={tplForm.headerText}
                          onChange={(e) => setTplForm({ ...tplForm, headerText: e.target.value })}
                          placeholder="Header text (e.g. Special Festive Offer)"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300"
                        />
                      )}

                      {['IMAGE', 'VIDEO', 'DOCUMENT'].includes(tplForm.headerType) && (
                        <div className="p-3 rounded-xl bg-cream border border-dashed border-gold space-y-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-[11px] font-bold cursor-pointer">
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>{uploadingMedia ? 'Uploading...' : 'Upload Header Media'}</span>
                            <input type="file" className="sr-only" onChange={handleUploadTplMedia} />
                          </label>
                          {tplForm.mediaUrl && (
                            <p className="text-[10px] font-mono text-emerald-700 truncate">Uploaded: {tplForm.mediaUrl}</p>
                          )}
                        </div>
                      )}

                      <div>
                        <label className="block font-bold text-stone-700 mb-1">Message Body *</label>
                        <textarea
                          required
                          rows={4}
                          value={tplForm.bodyText}
                          onChange={(e) => setTplForm({ ...tplForm, bodyText: e.target.value })}
                          placeholder="Hi {{1}}, enjoy our new trending collection with {{2}} off!"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <input
                          value={tplForm.sample1}
                          onChange={(e) => setTplForm({ ...tplForm, sample1: e.target.value })}
                          placeholder="Sample for {{1}}"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300"
                        />
                        <input
                          value={tplForm.sample2}
                          onChange={(e) => setTplForm({ ...tplForm, sample2: e.target.value })}
                          placeholder="Sample for {{2}}"
                          className="w-full px-3 py-2 rounded-xl border border-stone-300"
                        />
                      </div>

                      <input
                        value={tplForm.footerText}
                        onChange={(e) => setTplForm({ ...tplForm, footerText: e.target.value })}
                        placeholder="Footer (optional, e.g. Reply STOP to unsubscribe)"
                        className="w-full px-3 py-2 rounded-xl border border-stone-300"
                      />
                    </div>

                    <div className="flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                          Live WhatsApp Preview
                        </p>
                        <WhatsAppBubble
                          headerType={tplForm.headerType}
                          headerText={tplForm.headerText}
                          mediaUrl={tplForm.mediaUrl}
                          bodyText={
                            tplForm.bodyText
                              ? tplForm.bodyText
                                  .replace('{{1}}', tplForm.sample1 || '{{1}}')
                                  .replace('{{2}}', tplForm.sample2 || '{{2}}')
                              : ''
                          }
                          footerText={tplForm.footerText}
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => setTemplateView('list')}
                          className="px-4 py-2.5 rounded-xl border border-stone-300 font-bold text-stone-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-light text-white font-bold disabled:opacity-50 cursor-pointer"
                        >
                          {busy ? 'Submitting...' : 'Submit for Approval'}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-stone-600">
                      Only <strong className="text-emerald-700">APPROVED</strong> templates can be sent to customers
                    </p>
                    <button
                      type="button"
                      onClick={() => setTemplateView('create')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-light text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Template</span>
                    </button>
                  </div>

                  {templates.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-2">
                      <FileText className="w-8 h-8 text-gold mx-auto" />
                      <p className="text-sm font-bold text-primary">No templates yet</p>
                      <p className="text-xs text-stone-500">Create your first offer or trending product template for Meta approval.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {templates.map((tpl) => (
                        <div
                          key={tpl._id}
                          className="bg-white rounded-2xl border border-stone-200 hover:border-gold/60 transition p-4 flex flex-col justify-between gap-3 shadow-xs"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="font-serif text-sm font-bold text-stone-900 truncate">{tpl.name}</h4>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gold-dark mt-0.5">
                                  {tpl.category} • {tpl.languageCode || 'en'}
                                </p>
                              </div>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${
                                  STATUS_BADGE[tpl.metaStatus] || STATUS_BADGE.DRAFT
                                }`}
                              >
                                {tpl.metaStatus}
                              </span>
                            </div>

                            <WhatsAppBubble
                              headerType={tpl.headerType}
                              headerText={tpl.headerText}
                              mediaUrl={tpl.mediaUrl}
                              bodyText={tpl.bodyPreview}
                              footerText={tpl.footerText}
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                            {(tpl.metaStatus === 'DRAFT' || tpl.metaStatus === 'REJECTED') && (
                              <button
                                type="button"
                                onClick={() => handleSubmitDraft(tpl._id)}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[10px] font-bold cursor-pointer"
                              >
                                Submit for Approval
                              </button>
                            )}
                            <InlineConfirmButton
                              iconOnly
                              title="Delete template"
                              onConfirm={() => handleDeleteTemplate(tpl._id)}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: CONTACTS & GROUPS (INLINE ADD — ZERO POPUP)        */}
          {/* ========================================================= */}
          {activeTab === 'contacts' && (
            <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-4">
              {/* Left Sidebar: Clean Customer Groups */}
              <div className="bg-white rounded-2xl border border-gold/25 p-4 space-y-3 h-fit shadow-xs">
                <h4 className="font-serif text-sm font-bold text-primary">Customer Groups</h4>
                <form onSubmit={handleCreateGroup} className="flex gap-1.5">
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="New group name..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    title="Add new group"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary-light text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGroupId('');
                      setContactsView('members');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                      selectedGroupId === ''
                        ? 'bg-cream text-primary border border-gold/40 font-bold'
                        : 'border border-transparent hover:bg-stone-50 text-stone-700 font-medium'
                    }`}
                  >
                    <span>All Contacts</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        selectedGroupId === '' ? 'bg-primary text-white' : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {allContactsTotal}
                    </span>
                  </button>
                  {groups.map((g) => (
                    <button
                      key={g._id}
                      type="button"
                      onClick={() => {
                        setSelectedGroupId(g._id);
                        setContactsView('members');
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                        selectedGroupId === g._id
                          ? 'bg-cream text-primary border border-gold/40 font-bold'
                          : 'border border-transparent hover:bg-stone-50 text-stone-700 font-medium'
                      }`}
                    >
                      <span className="truncate text-left">{g.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          selectedGroupId === g._id ? 'bg-primary text-white' : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {g.contactCount || 0}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Side: Inline Switch (Members ⇄ Add Contacts) */}
              <div className="bg-white rounded-2xl border border-gold/25 p-4 shadow-xs space-y-3.5">
                {contactsView === 'add' ? (
                  <div className="space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setContactsView('members')}
                          className="p-1.5 rounded-lg bg-stone-50 border border-stone-200 hover:border-primary text-stone-700 cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <div>
                          <h4 className="font-serif text-base font-bold text-primary">Add Contacts</h4>
                          <p className="text-[11px] text-stone-500">Single, Select Existing, or Bulk Excel/CSV</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-bold text-stone-600 shrink-0">Group:</label>
                        <select
                          value={targetGroupForAdd}
                          onChange={(e) => setTargetGroupForAdd(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-gold/40 bg-cream/60 text-xs font-bold text-primary focus:outline-none focus:border-primary"
                        >
                          <option value="">All Contacts only</option>
                          {groups.map((g) => (
                            <option key={g._id} value={g._id}>
                              {g.name} ({g.contactCount || 0})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Inline 3-Mode Bar */}
                    <div className="flex gap-1 bg-stone-100 rounded-xl p-1 overflow-x-auto no-scrollbar">
                      {[
                        { id: 'single', label: 'Single Contact', icon: Plus },
                        { id: 'existing', label: `Select Existing (${allContactsPool.length})`, icon: Users },
                        { id: 'excel', label: 'Upload Excel / CSV', icon: FileSpreadsheet },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setAddContactMode(m.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer flex-1 justify-center ${
                            addContactMode === m.id
                              ? 'bg-white text-primary shadow-xs'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          <m.icon className="w-3.5 h-3.5" />
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>

                    {addContactMode === 'existing' ? (() => {
                      const targetId = targetGroupForAdd || selectedGroupId;
                      const q = existingSearch.trim().toLowerCase();
                      const filteredPool = allContactsPool.filter(
                        (c) =>
                          !q ||
                          (c.name || '').toLowerCase().includes(q) ||
                          (c.phone || '').toLowerCase().includes(q)
                      );
                      const selectable = filteredPool.filter(
                        (c) => !(c.group || []).some((g) => String(g._id || g) === String(targetId))
                      );
                      const allChecked =
                        selectable.length > 0 && selectable.every((c) => selectedExistingIds.includes(c._id));

                      return (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="relative flex-1 min-w-[180px]">
                              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={existingSearch}
                                onChange={(e) => setExistingSearch(e.target.value)}
                                placeholder="Search saved contacts..."
                                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                              />
                            </div>
                            {selectable.length > 0 && targetId && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (allChecked) {
                                    setSelectedExistingIds((prev) =>
                                      prev.filter((id) => !selectable.some((s) => s._id === id))
                                    );
                                  } else {
                                    setSelectedExistingIds((prev) => [
                                      ...new Set([...prev, ...selectable.map((s) => s._id)]),
                                    ]);
                                  }
                                }}
                                className="px-3 py-2 rounded-xl bg-cream border border-gold/40 text-primary text-xs font-bold cursor-pointer"
                              >
                                {allChecked ? 'Unselect All' : 'Select All'}
                              </button>
                            )}
                          </div>

                          <div className="max-h-72 overflow-y-auto border border-stone-200 rounded-xl divide-y divide-stone-100">
                            {loadingPool ? (
                              <p className="py-8 text-center text-stone-400">Loading contacts...</p>
                            ) : filteredPool.length === 0 ? (
                              <p className="py-8 text-center text-stone-400">No saved contacts found.</p>
                            ) : (
                              filteredPool.map((c) => {
                                const alreadyIn = Boolean(
                                  targetId && (c.group || []).some((g) => String(g._id || g) === String(targetId))
                                );
                                const checked = selectedExistingIds.includes(c._id);
                                return (
                                  <label
                                    key={c._id}
                                    className={`flex items-center justify-between gap-2 px-3 py-2.5 ${
                                      alreadyIn ? 'bg-stone-50 opacity-75 cursor-default' : 'hover:bg-cream/60 cursor-pointer'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <input
                                        type="checkbox"
                                        disabled={alreadyIn || !targetId}
                                        checked={alreadyIn || checked}
                                        onChange={() =>
                                          setSelectedExistingIds((prev) =>
                                            prev.includes(c._id) ? prev.filter((id) => id !== c._id) : [...prev, c._id]
                                          )
                                        }
                                        className="w-4 h-4 accent-primary shrink-0"
                                      />
                                      <div className="w-8 h-8 rounded-full bg-cream border border-gold/40 text-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                                        {getInitials(c.name)}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="font-semibold text-stone-900 truncate">{c.name}</p>
                                        <p className="text-[11px] font-mono text-stone-500">{c.phone}</p>
                                      </div>
                                    </div>
                                    {alreadyIn && (
                                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                                        In Group
                                      </span>
                                    )}
                                  </label>
                                );
                              })
                            )}
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setContactsView('members')}
                              className="px-4 py-2 rounded-xl border border-stone-300 font-bold text-stone-700 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busy || !targetId || selectedExistingIds.length === 0}
                              onClick={handleAssignSelectedExisting}
                              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-40 cursor-pointer"
                            >
                              {busy ? 'Adding...' : `Add ${selectedExistingIds.length} Selected`}
                            </button>
                          </div>
                        </div>
                      );
                    })() : addContactMode === 'single' ? (
                      <form onSubmit={handleAddContact} className="space-y-3 max-w-md">
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Customer Name *</label>
                          <input
                            required
                            value={contactForm.name}
                            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                            placeholder="e.g. Priya Sharma"
                            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">WhatsApp Phone Number *</label>
                          <input
                            required
                            value={contactForm.phone}
                            onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                            placeholder="e.g. 9876543210"
                            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-stone-700 mb-1">Email (optional)</label>
                          <input
                            type="email"
                            value={contactForm.email}
                            onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                            placeholder="e.g. priya@example.com"
                            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setContactsView('members')}
                            className="px-4 py-2 rounded-xl border border-stone-300 font-bold text-stone-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-light text-white font-bold disabled:opacity-50 cursor-pointer"
                          >
                            {busy ? 'Adding...' : 'Add Contact'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-3.5">
                        <div className="p-5 rounded-2xl border-2 border-dashed border-gold bg-cream/60 text-center space-y-2">
                          <FileSpreadsheet className="w-9 h-9 text-primary mx-auto" />
                          <p className="font-bold text-stone-900">
                            {excelFileName ? `Selected: ${excelFileName}` : 'Upload Excel (.xlsx, .xls) or CSV File'}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            Columns: <strong>name</strong>, <strong>phone</strong> (or mobile/number), optional <strong>email</strong>
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-light text-white font-bold cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{excelFileName ? 'Choose Another File' : 'Choose Excel / CSV'}</span>
                              <input
                                type="file"
                                accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                                className="sr-only"
                                onChange={handleExcelFileSelect}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={handleDownloadSampleCsv}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-stone-700 font-bold cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Sample Sheet</span>
                            </button>
                          </div>
                        </div>

                        {excelPreviewRows.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold text-stone-800">
                                Preview ({validPreviewRows.length} valid / {excelPreviewRows.length} total)
                              </p>
                              {excelPreviewRows.length > validPreviewRows.length && (
                                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                  {excelPreviewRows.length - validPreviewRows.length} invalid/duplicate skipped
                                </span>
                              )}
                            </div>
                            <div className="max-h-60 overflow-y-auto border border-stone-200 rounded-xl">
                              <table className="w-full text-left border-collapse text-[11px]">
                                <thead className="sticky top-0 bg-stone-50 border-b border-stone-200 text-[10px] uppercase text-stone-500">
                                  <tr>
                                    <th className="py-2 px-3">Name</th>
                                    <th className="py-2 px-3">Phone</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 px-2 text-right">×</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100">
                                  {excelPreviewRows.map((row) => (
                                    <tr key={row.id} className={row.valid ? '' : 'bg-rose-50/50 text-stone-400'}>
                                      <td className="py-1.5 px-3 font-semibold text-stone-800 truncate max-w-[160px]">{row.name}</td>
                                      <td className="py-1.5 px-3 font-mono">{row.phone || '—'}</td>
                                      <td className="py-1.5 px-3">
                                        {row.valid ? (
                                          <span className="text-[10px] font-bold text-emerald-700">Ready</span>
                                        ) : (
                                          <span className="text-[10px] font-bold text-rose-600">{row.reason}</span>
                                        )}
                                      </td>
                                      <td className="py-1.5 px-2 text-right">
                                        <button
                                          type="button"
                                          onClick={() => setExcelPreviewRows((prev) => prev.filter((r) => r.id !== row.id))}
                                          className="p-0.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setContactsView('members')}
                            className="px-4 py-2 rounded-xl border border-stone-300 font-bold text-stone-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={importingCsv || validPreviewRows.length === 0}
                            onClick={handleSaveExcelPreview}
                            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-40 cursor-pointer"
                          >
                            {importingCsv
                              ? 'Saving to Group...'
                              : `Add ${validPreviewRows.length} Contact${validPreviewRows.length === 1 ? '' : 's'} to Group`}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Selected Group Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
                      <div className="min-w-0">
                        <h4 className="font-serif text-base font-bold text-primary truncate">
                          {selectedGroupObj ? selectedGroupObj.name : 'All Contacts'}
                        </h4>
                        <p className="text-[11px] text-stone-500">
                          {contacts.length} contact{contacts.length === 1 ? '' : 's'}
                          {selectedGroupObj ? ` in "${selectedGroupObj.name}"` : ' across all groups'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={syncingOrders}
                          onClick={handleSyncStoreOrders}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          title="Pull unique customer numbers from your store's past orders"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{syncingOrders ? 'Syncing...' : 'Sync Orders'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openAddContactsInline('single')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-light text-white text-[11px] font-bold shadow-xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Contacts
                        </button>
                        {selectedGroupObj && (
                          <InlineConfirmButton
                            label="Delete Group"
                            onConfirm={() => handleDeleteGroup(selectedGroupObj._id, selectedGroupObj.name)}
                          />
                        )}
                      </div>
                    </div>

                    {/* Search */}
                    <div className="relative max-w-xs">
                      <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={contactSearch}
                        onChange={(e) => setContactSearch(e.target.value)}
                        placeholder="Search name or phone..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-stone-300 focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* Members Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs min-w-[360px]">
                        <thead>
                          <tr className="bg-stone-50 border-b border-stone-200 text-[10px] font-black uppercase text-stone-500">
                            <th className="py-2.5 px-3">Customer</th>
                            <th className="py-2.5 px-3">Phone</th>
                            {!selectedGroupObj && <th className="py-2.5 px-3">Groups</th>}
                            <th className="py-2.5 px-3 text-right">{selectedGroupObj ? 'Remove' : 'Delete'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {contacts.length === 0 ? (
                            <tr>
                              <td colSpan={selectedGroupObj ? 3 : 4} className="py-10 text-center text-stone-400 space-y-2">
                                <p>
                                  No contacts in <strong>{selectedGroupObj ? selectedGroupObj.name : 'this view'}</strong> yet.
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                  {selectedGroupObj && allContactsPool.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => openAddContactsInline('existing')}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      <Users className="w-3.5 h-3.5" />
                                      <span>Select Existing</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openAddContactsInline('excel')}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream hover:bg-cream-dark text-primary border border-gold/40 text-[11px] font-bold cursor-pointer"
                                  >
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                    <span>Upload Excel / CSV</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            contacts.map((c) => (
                              <tr key={c._id} className="hover:bg-cream/40 transition">
                                <td className="py-2.5 px-3">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-cream border border-gold/40 text-primary font-bold text-[10px] flex items-center justify-center shrink-0">
                                      {getInitials(c.name)}
                                    </div>
                                    <span className="font-semibold text-stone-900">{c.name}</span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 font-mono text-stone-600">{c.phone}</td>
                                {!selectedGroupObj && (
                                  <td className="py-2.5 px-3">
                                    <div className="flex flex-wrap gap-1">
                                      {(c.group || []).map((g) => (
                                        <span
                                          key={g._id || g}
                                          className="px-1.5 py-0.5 rounded bg-cream text-primary text-[10px] font-bold border border-gold/30"
                                        >
                                          {g.name || 'Group'}
                                        </span>
                                      ))}
                                    </div>
                                  </td>
                                )}
                                <td className="py-2.5 px-3 text-right">
                                  {selectedGroupObj ? (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveFromGroup(c)}
                                      title={`Remove from ${selectedGroupObj.name}`}
                                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  ) : (
                                    <InlineConfirmButton
                                      iconOnly
                                      title="Delete contact permanently"
                                      onConfirm={() => handleDeleteContact(c._id)}
                                    />
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: INBOX (WHATSAPP WEB STYLE — RESPONSIVE)            */}
          {/* ========================================================= */}
          {activeTab === 'inbox' && (
            <div className="grid grid-cols-1 md:grid-cols-[310px_1fr] gap-3 h-[560px]">
              {/* Conversations List */}
              <div
                className={`bg-white rounded-2xl border border-gold/25 flex flex-col overflow-hidden shadow-xs ${
                  activeConv ? 'hidden md:flex' : 'flex'
                }`}
              >
                <div className="px-4 py-3 bg-cream/60 border-b border-gold/20 flex items-center justify-between">
                  <h4 className="font-serif text-sm font-bold text-primary">Chats</h4>
                  <button
                    type="button"
                    onClick={loadConversations}
                    className="p-1.5 rounded-lg text-stone-500 hover:text-primary hover:bg-white cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
                  {conversations.length === 0 ? (
                    <div className="py-12 px-4 text-center space-y-2">
                      <MessageCircle className="w-8 h-8 text-stone-300 mx-auto" />
                      <p className="text-xs text-stone-400">No WhatsApp chats yet.</p>
                    </div>
                  ) : (
                    conversations.map((conv) => (
                      <button
                        key={conv._id}
                        type="button"
                        onClick={() => openConversation(conv)}
                        className={`w-full text-left px-3.5 py-3 flex items-center gap-2.5 hover:bg-cream/50 transition cursor-pointer ${
                          activeConv?._id === conv._id ? 'bg-cream border-l-4 border-primary' : ''
                        }`}
                      >
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(conv.customerName || conv.customerPhone)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-stone-900 truncate">
                              {conv.customerName || conv.customerPhone}
                            </p>
                            {conv.unreadCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#25D366] text-stone-950 text-[9px] font-extrabold shrink-0">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 truncate mt-0.5">{conv.lastMessage}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Active Chat Thread */}
              <div
                className={`bg-white rounded-2xl border border-gold/25 flex flex-col overflow-hidden shadow-xs ${
                  activeConv ? 'flex' : 'hidden md:flex'
                }`}
              >
                {!activeConv ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-2 text-stone-400 bg-[#EFEAE2]/50">
                    <Inbox className="w-10 h-10 text-stone-300" />
                    <p className="text-xs font-medium">Select a conversation to view messages & reply</p>
                  </div>
                ) : (
                  <>
                    <div className="px-4 py-3 bg-cream/60 border-b border-gold/20 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => setActiveConv(null)}
                          className="md:hidden p-1.5 rounded-lg bg-white border border-stone-200 text-stone-700 cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <div className="w-9 h-9 rounded-full bg-primary text-gold-light font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(activeConv.customerName || activeConv.customerPhone)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-900 truncate">
                            {activeConv.customerName || activeConv.customerPhone}
                          </p>
                          <p className="text-[10px] font-mono text-stone-500">
                            {activeConv.customerPhone} • {activeConv.status}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleResolveConv}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200 cursor-pointer shrink-0"
                      >
                        <Check className="w-3 h-3" /> Resolve
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#EFEAE2]/70">
                      {messages.map((m) => (
                        <div
                          key={m._id}
                          className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs shadow-xs ${
                            m.direction === 'inbound'
                              ? 'bg-white text-stone-900 rounded-tl-xs mr-auto'
                              : 'bg-primary text-white rounded-tr-xs ml-auto'
                          }`}
                        >
                          <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                              m.direction === 'inbound' ? 'text-stone-400' : 'text-cream/70'
                            }`}
                          >
                            <span>{m.status}</span>
                            {m.direction !== 'inbound' && <CheckCheck className="w-3 h-3" />}
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendReply} className="p-3 border-t border-stone-200 bg-white space-y-1.5">
                      <p className="text-[10px] text-stone-400 px-1">
                        Free-text replies work within 24h of the customer&apos;s last message. Outside 24h, use the Quick Send tab.
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Type your reply..."
                          className="flex-1 px-4 py-2 text-xs rounded-full border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-primary"
                        />
                        <button
                          type="submit"
                          disabled={busy || sendingBlocked || !replyText.trim()}
                          className="px-4 py-2 rounded-full bg-primary hover:bg-primary-light text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send</span>
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminWhatsApp;
