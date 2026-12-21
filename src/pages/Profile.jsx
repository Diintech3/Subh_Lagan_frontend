import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useTryOn } from '../context/TryOnContext.jsx';
import { userApi, orderApi, tryOnApi } from '../services/api.js';
import { formatPrice, formatDate } from '../utils/formatters.js';
import { openCashfreeCheckout } from '../utils/cashfreeCheckout.js';

import Breadcrumb from '../components/common/Breadcrumb.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import {
  User,
  Package,
  MapPin,
  Lock,
  LogOut,
  Save,
  Plus,
  Trash2,
  CheckCircle,
  Truck,
  Clock,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  X,
  Shirt,
  ShoppingBag,
  Coins,
} from 'lucide-react';
import toast from 'react-hot-toast';

const Profile = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const { user, updateProfile, logout } = useAuth();
  const { addToCart } = useCart();
  const { tryOnProduct } = useTryOn();
  const navigate = useNavigate();

  // Tab State
  const [profileData, setProfileData] = useState({ name: '', phone: '' });
  const [orders, setOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [savedLooks, setSavedLooks] = useState([]);
  const [loadingLooks, setLoadingLooks] = useState(false);
  const [creditInfo, setCreditInfo] = useState({
    tryOnCredits: null,
    tryOnUsed: 0,
    creditPriceInr: 5,
    allowedPacks: [5, 10, 20, 50],
    cashfreeConfigured: false,
    cashfreeEnv: 'sandbox',
    transactions: [],
  });
  const [loadingCredits, setLoadingCredits] = useState(false);
  const [rechargingPack, setRechargingPack] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState(null);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Change Password State
  const [passData, setPassData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPass, setChangingPass] = useState(false);

  // New Address State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: '',
    phone: '',
    houseNo: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  // Load orders if on orders tab
  useEffect(() => {
    if (activeTab === 'orders') {
      const fetchOrders = async () => {
        setLoadingOrders(true);
        try {
          const res = await orderApi.getMyOrders();
          if (res.success) {
            setOrders(res.orders || []);
          }
        } catch (err) {
          console.error('Error fetching orders:', err);
        } finally {
          setLoadingOrders(false);
        }
      };
      fetchOrders();
    } else if (activeTab === 'addresses') {
      const fetchAddresses = async () => {
        setLoadingAddresses(true);
        try {
          const res = await userApi.getAddresses();
          if (res.success) {
            setAddresses(res.addresses || []);
          }
        } catch (err) {
          console.error('Error fetching addresses:', err);
        } finally {
          setLoadingAddresses(false);
        }
      };
      fetchAddresses();
    } else if (activeTab === 'looks') {
      const fetchLooks = async () => {
        setLoadingLooks(true);
        try {
          const res = await tryOnApi.getSavedLooks();
          if (res?.success) {
            setSavedLooks(res.looks || []);
          }
        } catch (err) {
          console.error('Error fetching saved looks:', err);
        } finally {
          setLoadingLooks(false);
        }
      };
      fetchLooks();
    } else if (activeTab === 'credits') {
      const fetchCredits = async () => {
        setLoadingCredits(true);
        try {
          const res = await tryOnApi.getBalance();
          if (res?.success) {
            setCreditInfo({
              tryOnCredits: res.tryOnCredits,
              tryOnUsed: res.tryOnUsed || 0,
              creditPriceInr: res.creditPriceInr || 5,
              allowedPacks: res.allowedPacks || [5, 10, 20, 50],
              cashfreeConfigured: Boolean(res.cashfreeConfigured),
              cashfreeEnv: res.cashfreeEnv || 'sandbox',
              transactions: res.transactions || [],
            });
          }
        } catch (err) {
          console.error('Error fetching credit balance:', err);
        } finally {
          setLoadingCredits(false);
        }
      };
      fetchCredits();
    }
  }, [activeTab]);

  // Auto-verify Cashfree redirect callback (?cf_order_id=...)
  useEffect(() => {
    const cfOrderId = searchParams.get('cf_order_id');
    if (!cfOrderId) return;
    let cancelled = false;
    tryOnApi
      .verifyCashfreeOrder(cfOrderId)
      .then((res) => {
        if (cancelled) return;
        if (res?.success) {
          toast.success(res.message || 'Credits added!');
          setCreditInfo((prev) => ({ ...prev, tryOnCredits: res.tryOnCredits }));
        }
      })
      .catch((err) => {
        if (!cancelled) toast.error(err?.message || 'Payment verification failed');
      })
      .finally(() => {
        if (!cancelled) {
          const next = new URLSearchParams(searchParams);
          next.delete('cf_order_id');
          setSearchParams(next, { replace: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const refreshLooks = () => {
      if (activeTab === 'looks') {
        tryOnApi.getSavedLooks().then((res) => {
          if (res?.success) setSavedLooks(res.looks || []);
        }).catch(() => {});
      }
    };
    window.addEventListener('sls:looks-updated', refreshLooks);
    return () => window.removeEventListener('sls:looks-updated', refreshLooks);
  }, [activeTab]);

  const handleTabChange = (tab) => {
    setSearchParams({ tab });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setUpdatingProfile(true);
    try {
      const res = await userApi.updateProfile(profileData);
      if (res.success) {
        updateProfile(res.user);
        toast.success('Profile updated successfully!');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passData.newPassword !== passData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setChangingPass(true);
    try {
      const res = await userApi.changePassword({
        currentPassword: passData.currentPassword,
        newPassword: passData.newPassword,
      });
      if (res.success) {
        toast.success(res.message);
        setPassData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    } finally {
      setChangingPass(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await userApi.addAddress(newAddress);
      if (res.success) {
        setAddresses(res.addresses);
        setShowAddressModal(false);
        setNewAddress({
          fullName: '',
          phone: '',
          houseNo: '',
          street: '',
          city: '',
          state: '',
          pincode: '',
          isDefault: false,
        });
        toast.success('Address added successfully!');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to add address');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const res = await userApi.deleteAddress(id);
      if (res.success) {
        setAddresses(res.addresses);
        toast.success('Address removed');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete address');
    }
  };

  const handleSetDefaultAddress = async (id) => {
    setSettingDefaultId(id);
    try {
      const res = await userApi.setDefaultAddress(id);
      if (res.success) {
        setAddresses(res.addresses);
        toast.success('Default address updated!');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to set default address');
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleReorder = (ord) => {
    if (!ord?.items?.length) return;
    ord.items.forEach((item) => {
      addToCart(
        {
          _id: item.product || `${ord._id}-${item.name}`,
          name: item.name,
          price: item.price,
          discountPrice: item.price,
          images: item.image ? [item.image] : [],
          fabric: 'Pure Silk',
        },
        item.quantity || 1
      );
    });
    toast.success('Items added to your bag!');
    navigate('/cart');
  };

  const handleDeleteLook = async (lookId) => {
    try {
      const res = await tryOnApi.deleteSavedLook(lookId);
      if (res?.success) {
        setSavedLooks((prev) => prev.filter((l) => l._id !== lookId));
        window.dispatchEvent(new CustomEvent('sls:looks-updated'));
        toast.success('Saved look removed');
      }
    } catch (err) {
      toast.error(err.message || 'Could not remove saved look');
    }
  };

  const handleOrderLook = (look) => {
    addToCart(
      {
        _id: look.productId || look._id,
        name: look.productName,
        price: look.originalPrice || look.price,
        discountPrice: look.price,
        images: [look.productImage || look.resultImageUrl],
        fabric: look.fabric || 'Pure Silk',
      },
      1
    );
    toast.success(`"${look.productName}" added to bag!`);
    navigate('/checkout');
  };

  const handleTryLookAgain = (look) => {
    tryOnProduct({
      _id: look.productId || look._id,
      name: look.productName,
      fabric: look.fabric || 'Pure Silk',
      price: look.price,
      discountPrice: look.price,
      images: [look.productImage || look.resultImageUrl],
      slug: look.productSlug || '',
    });
  };

  const refreshCreditBalance = async () => {
    const res = await tryOnApi.getBalance();
    if (res?.success) {
      setCreditInfo({
        tryOnCredits: res.tryOnCredits,
        tryOnUsed: res.tryOnUsed || 0,
        creditPriceInr: res.creditPriceInr || 5,
        allowedPacks: res.allowedPacks || [5, 10, 20, 50],
        cashfreeConfigured: Boolean(res.cashfreeConfigured),
        cashfreeEnv: res.cashfreeEnv || 'sandbox',
        transactions: res.transactions || [],
      });
    }
  };

  const handleBuyCredits = async (pack) => {
    setRechargingPack(pack);
    try {
      if (creditInfo.cashfreeConfigured) {
        const orderRes = await tryOnApi.createCashfreeOrder(pack);
        if (orderRes?.paymentSessionId) {
          await openCashfreeCheckout({
            paymentSessionId: orderRes.paymentSessionId,
            mode: orderRes.mode || creditInfo.cashfreeEnv,
          });
          const verifyRes = await tryOnApi.verifyCashfreeOrder(orderRes.orderId);
          if (verifyRes?.success) {
            toast.success(verifyRes.message || `+${pack} credits added!`);
            await refreshCreditBalance();
          }
          return;
        }
      }
      const res = await tryOnApi.topupTest(pack);
      if (res?.success) {
        toast.success(`+${pack} Test Credits added!`);
        await refreshCreditBalance();
      }
    } catch (err) {
      toast.error(err?.message || 'Could not complete recharge');
    } finally {
      setRechargingPack(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this Cash on Delivery order?')) {
      return;
    }
    try {
      const res = await orderApi.cancelOrder(orderId);
      if (res.success) {
        toast.success(res.message);
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, orderStatus: 'Cancelled' } : o))
        );
      }
    } catch (err) {
      toast.error(err.message || 'Failed to cancel order');
    }
  };

  return (
    <div className="bg-cream/20 min-h-screen pb-20 lg:pb-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4">
        <div className="hidden sm:block">
          <Breadcrumb items={[{ label: 'Customer Account' }]} />
        </div>

        <div className="pb-3 sm:pb-4 border-b border-stone-200 mt-1 sm:mt-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-serif text-xl sm:text-3xl font-bold text-primary truncate">
              My Account & Orders
            </h1>
            <p className="hidden sm:block text-xs text-stone-500 mt-0.5">
              Manage your personal profile, delivery addresses, and track Cash on Delivery sarees.
            </p>
          </div>
          <button
            onClick={logout}
            className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>

        {/* Compact Mobile Horizontal Tab Bar (Orders shows right above the fold!) */}
        <div className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar py-3 -mx-3 px-3">
          {[
            { id: 'orders', label: 'My Orders', icon: Package },
            { id: 'looks', label: 'My Looks', icon: Shirt },
            { id: 'credits', label: 'Credits', icon: Coins },
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'addresses', label: 'Addresses', icon: MapPin },
            { id: 'password', label: 'Password', icon: Lock },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => handleTabChange(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition border ${
                activeTab === id
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-white text-stone-700 border-gold/40 hover:bg-cream'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 lg:gap-8 mt-1 lg:mt-6">
          {/* Desktop Sidebar Tabs */}
          <div className="hidden lg:block lg:col-span-1 space-y-2">
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-gold text-primary font-serif font-bold text-2xl mx-auto flex items-center justify-center mb-2">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <h3 className="font-serif text-base font-bold text-brandText">{user?.name}</h3>
              <p className="text-xs text-stone-400 truncate">{user?.email}</p>
            </div>

            <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-sm space-y-1">
              <button
                onClick={() => handleTabChange('profile')}
                className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === 'profile'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-stone-700 hover:bg-cream hover:text-primary'
                }`}
              >
                <User className="w-4 h-4" />
                <span>My Profile</span>
              </button>

              <button
                onClick={() => handleTabChange('orders')}
                className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === 'orders'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-stone-700 hover:bg-cream hover:text-primary'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>My Orders</span>
              </button>

              <button
                onClick={() => handleTabChange('looks')}
                className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === 'looks'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-stone-700 hover:bg-cream hover:text-primary'
                }`}
              >
                <Shirt className="w-4 h-4" />
                <span>My Looks</span>
              </button>

              <button
                onClick={() => handleTabChange('credits')}
                className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === 'credits'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-stone-700 hover:bg-cream hover:text-primary'
                }`}
              >
                <Coins className="w-4 h-4" />
                <span>Try-On Credits</span>
              </button>

              <button
                onClick={() => handleTabChange('addresses')}
                className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === 'addresses'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-stone-700 hover:bg-cream hover:text-primary'
                }`}
              >
                <MapPin className="w-4 h-4" />
                <span>Saved Addresses</span>
              </button>

              <button
                onClick={() => handleTabChange('password')}
                className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  activeTab === 'password'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-stone-700 hover:bg-cream hover:text-primary'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>Change Password</span>
              </button>

              <div className="border-t border-stone-100 my-1"></div>

              <button
                onClick={logout}
                className="w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>

          {/* Tab Content Panes */}
          <div className="lg:col-span-3">
            {/* 1. Profile Details Tab */}
            {activeTab === 'profile' && (
              <div className="bg-white p-4 sm:p-8 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <h2 className="font-serif text-base sm:text-lg font-bold text-primary border-b border-stone-100 pb-2.5">
                  Personal Information
                </h2>
                <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs max-w-lg">
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">Full Name</label>
                    <input
                      type="text"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      required
                      className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">Email Address</label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="w-full p-2.5 bg-stone-100 text-stone-500 border border-stone-200 rounded-lg cursor-not-allowed"
                    />
                    <span className="text-[10px] text-stone-400">Email cannot be changed directly</span>
                  </div>
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={updatingProfile}
                    className="px-6 py-2.5 bg-primary hover:bg-primary-light text-white text-xs font-semibold uppercase tracking-wider rounded-lg shadow transition flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{updatingProfile ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </form>
              </div>
            )}

            {/* 2. My Orders Tab — Tappable Cards with Full Details, Status Tracker & Reorder */}
            {activeTab === 'orders' && (
              <div className="bg-white p-4 sm:p-8 rounded-2xl border border-stone-200 shadow-sm space-y-4">
                <h2 className="font-serif text-base sm:text-lg font-bold text-primary border-b border-stone-100 pb-2.5">
                  My Orders ({orders.length})
                </h2>

                {loadingOrders ? (
                  <LoadingSpinner text="Loading order history..." />
                ) : orders.length === 0 ? (
                  <div className="text-center py-10 space-y-3">
                    <Package className="w-12 h-12 text-stone-300 mx-auto" />
                    <p className="text-xs text-stone-500">You haven't placed any orders yet.</p>
                    <button
                      onClick={() => navigate('/shop')}
                      className="px-5 py-2 bg-primary text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-primary-light transition"
                    >
                      Explore Sarees
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {orders.map((ord) => {
                      const isExpanded = expandedOrderId === ord._id;
                      const steps = ['Placed', 'Processing', 'Shipped', 'Delivered'];
                      const statusIndex = steps.findIndex(
                        (s) => s.toLowerCase() === (ord.orderStatus || '').toLowerCase()
                      );
                      const isCancelled = (ord.orderStatus || '').toLowerCase() === 'cancelled';
                      const itemCount = ord.items?.reduce((sum, it) => sum + (it.quantity || 1), 0) || 0;

                      return (
                        <div
                          key={ord._id}
                          className={`rounded-2xl border transition overflow-hidden ${
                            isExpanded
                              ? 'border-gold bg-[#FFFDF9] shadow-sm'
                              : 'border-stone-200 bg-cream/25 hover:border-gold/60'
                          }`}
                        >
                          {/* Tappable Order Summary Header */}
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isExpanded ? null : ord._id)}
                            className="w-full text-left p-3.5 sm:p-4 flex items-center gap-3 cursor-pointer"
                          >
                            {/* Small thumbnail preview */}
                            <div className="flex -space-x-3 shrink-0">
                              {ord.items?.slice(0, 2).map((item, idx) => (
                                <img
                                  key={idx}
                                  src={item.image}
                                  alt={item.name}
                                  className="w-11 h-14 object-cover object-top rounded-lg border-2 border-white shadow-xs bg-cream"
                                />
                              ))}
                            </div>

                            {/* Order info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center flex-wrap gap-1.5">
                                <span className="text-xs sm:text-sm font-bold text-primary font-mono">
                                  {ord.orderNumber}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${
                                    ord.orderStatus === 'Placed'
                                      ? 'bg-amber-100 text-amber-800'
                                      : ord.orderStatus === 'Processing'
                                      ? 'bg-purple-100 text-purple-800'
                                      : ord.orderStatus === 'Shipped'
                                      ? 'bg-blue-100 text-blue-800'
                                      : ord.orderStatus === 'Delivered'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-rose-100 text-rose-700'
                                  }`}
                                >
                                  {ord.orderStatus}
                                </span>
                              </div>
                              <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                                {formatDate(ord.createdAt)} • {itemCount} {itemCount === 1 ? 'item' : 'items'}
                              </p>
                              <p className="text-xs sm:text-sm font-black text-brandText mt-0.5">
                                {formatPrice(ord.totalAmount)} <span className="text-[10px] font-medium text-stone-400">COD</span>
                              </p>
                            </div>

                            {/* Expand indicator */}
                            <div className="shrink-0 text-stone-400">
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-primary" /> : <ChevronDown className="w-4 h-4" />}
                            </div>
                          </button>

                          {/* Expanded Full Order Details */}
                          {isExpanded && (
                            <div className="px-3.5 sm:px-4 pb-4 pt-2 border-t border-gold/25 space-y-4">
                              {/* Order Status Progress Tracker */}
                              {isCancelled ? (
                                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 text-center">
                                  This order was cancelled.
                                </div>
                              ) : (
                                <div className="pt-1">
                                  <div className="flex items-center justify-between text-[10px] font-bold">
                                    {steps.map((step, i) => {
                                      const done = statusIndex >= i;
                                      return (
                                        <div key={step} className="flex-1 flex flex-col items-center relative">
                                          {i > 0 && (
                                            <div
                                              className={`absolute top-2.5 right-1/2 w-full h-0.5 -z-0 ${
                                                statusIndex >= i ? 'bg-primary' : 'bg-stone-200'
                                              }`}
                                            />
                                          )}
                                          <div
                                            className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center text-[9px] border ${
                                              done
                                                ? 'bg-primary text-gold-light border-primary'
                                                : 'bg-white text-stone-400 border-stone-300'
                                            }`}
                                          >
                                            {i === 0 ? <Clock className="w-3 h-3" /> : i === 2 ? <Truck className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
                                          </div>
                                          <span className={`mt-1 ${done ? 'text-primary' : 'text-stone-400'}`}>
                                            {step}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Items Ordered */}
                              <div className="space-y-2.5">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                                  Ordered Products
                                </p>
                                {ord.items?.map((item, idx) => (
                                  <div key={idx} className="flex items-center gap-3 text-xs bg-white p-2 rounded-xl border border-stone-200/80">
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-12 h-14 object-cover object-top rounded-lg border border-stone-200 flex-shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="font-semibold text-brandText line-clamp-2 leading-snug">{item.name}</p>
                                      <p className="text-[11px] text-stone-500 mt-0.5">
                                        Qty: {item.quantity} • {formatPrice(item.price)} each
                                      </p>
                                    </div>
                                    <span className="font-bold text-primary shrink-0">
                                      {formatPrice(item.price * item.quantity)}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              {/* Delivery Address & Price Breakdown */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-cream/60 p-3 rounded-xl border border-gold/30">
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1">
                                    Delivery Address
                                  </p>
                                  <p className="text-stone-700 leading-relaxed">
                                    {ord.customerDetails?.name && <strong>{ord.customerDetails.name}, </strong>}
                                    {ord.shippingAddress?.houseNo}, {ord.shippingAddress?.street}, {ord.shippingAddress?.city}, {ord.shippingAddress?.state} - {ord.shippingAddress?.pincode}
                                  </p>
                                  {ord.customerDetails?.phone && (
                                    <p className="text-stone-500 mt-0.5">Phone: {ord.customerDetails.phone}</p>
                                  )}
                                </div>
                                <div className="space-y-1 sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-gold/25">
                                  <p className="text-stone-600">Subtotal: <strong className="text-brandText">{formatPrice(ord.subtotal || ord.totalAmount)}</strong></p>
                                  <p className="text-stone-600">Shipping: <strong className="text-emerald-700">{(ord.shippingCharges || 0) === 0 ? 'FREE' : formatPrice(ord.shippingCharges)}</strong></p>
                                  <p className="text-sm font-black text-primary pt-1">
                                    Total COD: {formatPrice(ord.totalAmount)}
                                  </p>
                                </div>
                              </div>

                              {/* Action Buttons: Reorder & Cancel */}
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleReorder(ord)}
                                  className="flex-1 sm:flex-none px-4 py-2 bg-primary hover:bg-primary-light text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
                                >
                                  <RotateCcw className="w-3.5 h-3.5 text-gold-light" />
                                  <span>Reorder</span>
                                </button>

                                {ord.orderStatus === 'Placed' && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelOrder(ord._id)}
                                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold uppercase tracking-wider rounded-lg cursor-pointer transition"
                                  >
                                    Cancel Order
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2.5. My Looks (Saved Virtual Try-On Gallery) */}
            {activeTab === 'looks' && (
              <div className="bg-white p-4 sm:p-8 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2.5 gap-2">
                  <h2 className="font-serif text-base sm:text-lg font-bold text-primary">
                    My Looks ({savedLooks.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('/shop')}
                    className="text-[11px] font-bold text-gold-dark hover:text-primary uppercase tracking-wider"
                  >
                    Try More →
                  </button>
                </div>

                {loadingLooks ? (
                  <LoadingSpinner text="Loading your saved looks..." />
                ) : savedLooks.length === 0 ? (
                  <div className="text-center py-10 space-y-3">
                    <Shirt className="w-12 h-12 text-stone-300 mx-auto" />
                    <p className="text-xs text-stone-500">
                      You haven't tried any saree yet. Open Virtual Try-On on any saree to save your look here!
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/shop')}
                      className="px-5 py-2 bg-primary text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-primary-light transition"
                    >
                      Explore Sarees
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                    {savedLooks.map((look) => (
                      <div
                        key={look._id}
                        className="rounded-xl sm:rounded-2xl border border-gold/30 bg-[#FFFDF9] overflow-hidden shadow-xs hover:shadow-luxury transition flex flex-col justify-between min-w-0"
                      >
                        <div className="relative aspect-[3/4] bg-cream overflow-hidden">
                          <img
                            src={look.resultImageUrl}
                            alt={look.productName}
                            className="w-full h-full object-cover object-top"
                            loading="lazy"
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteLook(look._id)}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-white/95 text-stone-500 hover:text-rose-600 shadow transition cursor-pointer"
                            title="Delete saved look"
                            aria-label="Delete saved look"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-2.5 sm:p-3 space-y-2 flex-1 flex flex-col justify-between min-w-0">
                          <div className="min-w-0">
                            <p className="font-serif text-xs sm:text-sm font-bold text-brandText line-clamp-2 leading-snug">
                              {look.productName}
                            </p>
                            <div className="flex items-baseline gap-1.5 flex-wrap mt-0.5">
                              <span className="text-xs sm:text-sm font-black text-primary">
                                {formatPrice(look.price)}
                              </span>
                              {look.originalPrice > look.price && (
                                <span className="text-[10px] text-stone-400 line-through">
                                  {formatPrice(look.originalPrice)}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-stone-400 mt-0.5">
                              {formatDate(look.createdAt)}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => handleOrderLook(look)}
                              className="py-1.5 px-2 bg-primary hover:bg-primary-light text-white text-[10px] font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition whitespace-nowrap"
                            >
                              <ShoppingBag className="w-3 h-3 text-gold-light shrink-0" />
                              <span>Order</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTryLookAgain(look)}
                              className="py-1.5 px-2 bg-cream hover:bg-gold/25 text-primary border border-gold/50 text-[10px] font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition whitespace-nowrap"
                            >
                              <Shirt className="w-3 h-3 text-gold-dark shrink-0" />
                              <span>Retry</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 2.8. Try-On Credits & Cashfree Recharge Tab */}
            {activeTab === 'credits' && (
              <div className="bg-white p-4 sm:p-8 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                  <div>
                    <h2 className="font-serif text-base sm:text-lg font-bold text-primary">
                      Try-On Credits
                    </h2>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Every new account receives 5 free virtual try-on credits as a joining bonus.
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border ${
                      creditInfo.cashfreeConfigured
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {creditInfo.cashfreeConfigured
                      ? `Cashfree ${creditInfo.cashfreeEnv === 'production' ? 'Live' : 'Test'}`
                      : 'Test Mode'}
                  </span>
                </div>

                {loadingCredits ? (
                  <LoadingSpinner text="Loading credits..." />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-cream border border-gold/40">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gold-dark">
                          Available Credits
                        </p>
                        <p className="font-serif text-2xl sm:text-3xl font-black text-primary mt-0.5">
                          {creditInfo.tryOnCredits ?? 0}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                          Trials Completed
                        </p>
                        <p className="font-serif text-2xl sm:text-3xl font-black text-brandText mt-0.5">
                          {creditInfo.tryOnUsed}
                        </p>
                      </div>
                    </div>

                    {!creditInfo.cashfreeConfigured && (
                      <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-[11px] text-amber-900">
                        <strong>Cashfree Test Mode ready:</strong> Add your Cashfree Sandbox <code>CASHFREE_APP_ID</code> &amp; <code>CASHFREE_SECRET_KEY</code> in <code>backend/.env</code> to launch the real Cashfree checkout modal. Until then, packs add credits instantly for testing (₹0).
                      </div>
                    )}

                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                        Recharge Credit Packs (₹{creditInfo.creditPriceInr}/credit)
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {creditInfo.allowedPacks.map((pack) => {
                          const price = pack * creditInfo.creditPriceInr;
                          const isBusy = rechargingPack === pack;
                          return (
                            <button
                              key={pack}
                              type="button"
                              disabled={rechargingPack !== null}
                              onClick={() => handleBuyCredits(pack)}
                              className="p-3 rounded-xl bg-[#FFFDF9] hover:bg-cream border border-gold/40 hover:border-primary transition text-center space-y-1 cursor-pointer disabled:opacity-50 shadow-xs"
                            >
                              <div className="font-serif text-xl font-black text-primary">
                                +{pack}
                              </div>
                              <div className="text-[10px] font-medium text-stone-500">Credits</div>
                              <div className="mt-1 py-1 rounded-lg bg-primary text-white text-[11px] font-bold">
                                {isBusy
                                  ? 'Processing...'
                                  : creditInfo.cashfreeConfigured
                                  ? `Pay ₹${price}`
                                  : `Add (₹${price} Test)`}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {creditInfo.transactions.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-stone-100">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                          Recent Credit History
                        </h3>
                        <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 overflow-hidden">
                          {creditInfo.transactions.map((tx) => (
                            <div
                              key={tx._id}
                              className="p-2.5 sm:p-3 bg-white flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-brandText truncate">
                                  {tx.note || tx.type}
                                </p>
                                <p className="text-[10px] text-stone-400">
                                  {formatDate(tx.createdAt)} • Balance: {tx.balanceAfter}
                                </p>
                              </div>
                              <span
                                className={`font-black shrink-0 ${
                                  tx.creditsDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'
                                }`}
                              >
                                {tx.creditsDelta >= 0 ? `+${tx.creditsDelta}` : tx.creditsDelta}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* 3. Saved Addresses Tab */}
            {activeTab === 'addresses' && (
              <div className="bg-white p-4 sm:p-8 rounded-2xl border border-stone-200 shadow-sm space-y-5">
                <div className="flex justify-between items-center border-b border-stone-100 pb-2.5 gap-2">
                  <h2 className="font-serif text-base sm:text-lg font-bold text-primary truncate">
                    Saved Delivery Addresses
                  </h2>
                  <button
                    onClick={() => setShowAddressModal(true)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary-light transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Address</span>
                  </button>
                </div>

                {loadingAddresses ? (
                  <LoadingSpinner text="Loading addresses..." />
                ) : addresses.length === 0 ? (
                  <p className="text-xs text-stone-500 py-6 text-center">No addresses saved yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {addresses.map((addr) => (
                      <div
                        key={addr._id}
                        className={`p-4 rounded-xl border space-y-2 text-xs relative transition ${
                          addr.isDefault
                            ? 'border-primary bg-cream/60 ring-1 ring-primary/20'
                            : 'border-stone-200 bg-white hover:border-gold/60'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <strong className="text-brandText font-bold text-sm block truncate">{addr.fullName}</strong>
                            <p className="text-stone-500">{addr.phone}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr._id)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                            title="Delete Address"
                            aria-label="Delete Address"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-stone-600 leading-relaxed">
                          {addr.houseNo}, {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                        <div className="pt-1 flex items-center justify-between gap-2">
                          {addr.isDefault ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-primary text-gold-light text-[10px] font-bold uppercase tracking-wider rounded-full">
                              <CheckCircle className="w-3 h-3" />
                              Default Address
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={settingDefaultId === addr._id}
                              onClick={() => handleSetDefaultAddress(addr._id)}
                              className="px-2.5 py-1 bg-cream hover:bg-gold/25 text-primary border border-gold/50 text-[10px] font-bold uppercase tracking-wider rounded-lg transition cursor-pointer disabled:opacity-50"
                            >
                              {settingDefaultId === addr._id ? 'Saving...' : 'Set as Default'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Modal for adding address */}
                {showAddressModal && (
                  <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddressModal(false)}>
                    <div className="bg-[#FFFDF9] border border-gold/40 rounded-2xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-between border-b border-gold/25 pb-2.5">
                        <h3 className="font-serif text-base font-bold text-primary">Add New Delivery Address</h3>
                        <button
                          type="button"
                          onClick={() => setShowAddressModal(false)}
                          className="p-1 rounded-full text-stone-400 hover:text-primary hover:bg-cream"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <form onSubmit={handleAddAddress} className="space-y-3 text-xs">
                        <div>
                          <label className="font-medium text-stone-600 block mb-1">Full Name</label>
                          <input
                            type="text"
                            required
                            value={newAddress.fullName}
                            onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                            className="w-full p-2 border rounded"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-stone-600 block mb-1">Phone</label>
                          <input
                            type="tel"
                            required
                            value={newAddress.phone}
                            onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                            className="w-full p-2 border rounded"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-stone-600 block mb-1">Flat / House No.</label>
                          <input
                            type="text"
                            required
                            value={newAddress.houseNo}
                            onChange={(e) => setNewAddress({ ...newAddress, houseNo: e.target.value })}
                            className="w-full p-2 border rounded"
                          />
                        </div>
                        <div>
                          <label className="font-medium text-stone-600 block mb-1">Street Address</label>
                          <input
                            type="text"
                            required
                            value={newAddress.street}
                            onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                            className="w-full p-2 border rounded"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="font-medium text-stone-600 block mb-1">City</label>
                            <input
                              type="text"
                              required
                              value={newAddress.city}
                              onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                              className="w-full p-2 border rounded"
                            />
                          </div>
                          <div>
                            <label className="font-medium text-stone-600 block mb-1">State</label>
                            <input
                              type="text"
                              required
                              value={newAddress.state}
                              onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                              className="w-full p-2 border rounded"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="font-medium text-stone-600 block mb-1">Pincode</label>
                          <input
                            type="text"
                            required
                            value={newAddress.pincode}
                            onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                            className="w-full p-2 border border-stone-300 rounded-lg focus:outline-none focus:border-gold"
                          />
                        </div>

                        <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={newAddress.isDefault}
                            onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                            className="w-4 h-4 accent-[#681B2C] rounded"
                          />
                          <span className="text-xs font-medium text-brandText">Set as default delivery address</span>
                        </label>

                        <div className="flex justify-end space-x-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowAddressModal(false)}
                            className="px-4 py-2 text-stone-500 hover:text-stone-800"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-light"
                          >
                            Save Address
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. Change Password Tab */}
            {activeTab === 'password' && (
              <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-sm space-y-6">
                <h2 className="font-serif text-lg font-bold text-primary border-b border-stone-100 pb-3">
                  Change Password
                </h2>
                <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs max-w-lg">
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">Current Password</label>
                    <input
                      type="password"
                      value={passData.currentPassword}
                      onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
                      required
                      className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">New Password</label>
                    <input
                      type="password"
                      value={passData.newPassword}
                      onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
                      required
                      className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">Confirm New Password</label>
                    <input
                      type="password"
                      value={passData.confirmPassword}
                      onChange={(e) => setPassData({ ...passData, confirmPassword: e.target.value })}
                      required
                      className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-gold focus:bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPass}
                    className="px-6 py-2.5 bg-primary hover:bg-primary-light text-white text-xs font-semibold uppercase tracking-wider rounded-lg shadow transition flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{changingPass ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;

