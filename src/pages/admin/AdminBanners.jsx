import React, { useState, useEffect, useRef } from 'react';
import AdminLayout from '../../components/admin/AdminLayout.jsx';
import { storeApi, uploadApi } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import toast from 'react-hot-toast';
import {
  Image as ImageIcon,
  Upload,
  Loader2,
  Save,
  Tag,
  Camera,
  X,
  Check,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';

const DEFAULT_OFFER_IMAGE =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=85';

const DEFAULT_HERO_PANELS = [
  { title: 'Royal Banarasi Silk Saree Boutique', image: '/hero/hero-1.jpg' },
  { title: 'Heritage Kanjivaram Silk Saree Palace', image: '/hero/hero-2.jpg' },
  { title: 'Magenta Gold Tissue Banarasi Saree', image: '/hero/hero-3.jpg' },
];

const BANNER_SECTIONS = [
  {
    key: 'shopByOccasion',
    title: 'Shop By Occasion',
    subtitle: '4 homepage occasion cards (Wedding, Festive, Party Wear, Traditional)',
    cards: [
      { title: 'Wedding & Bridal', subtitle: 'Bridal Heritage & Master Zari', link: '/shop?occasion=Bridal', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80' },
      { title: 'Festive Celebrations', subtitle: 'Rich Colors & Temple Motifs', link: '/shop?occasion=Festive', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80' },
      { title: 'Party & Reception', subtitle: 'Contemporary Sheer & Shimmer', link: '/shop?occasion=Party%20Wear', image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80' },
      { title: 'Traditional & Puja', subtitle: 'Auspicious Weaves & Pure Silks', link: '/shop?occasion=Traditional', image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80' },
    ],
  },
  {
    key: 'featuredBrands',
    title: 'Featured Brands',
    subtitle: '4 homepage weaving house / brand showcase cards',
    cards: [
      { title: 'Subh Lagan Privé', subtitle: 'Couture Bridal & Master Zari', link: '/shop?isBridal=true', image: 'https://images.unsplash.com/photo-1610030469668-8e9f641aaf27?auto=format&fit=crop&w=800&q=80' },
      { title: 'Varanasi Silk Guild', subtitle: 'Pure Katan Silk & Kadhwa', link: '/shop?category=banarasi', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80' },
      { title: 'Kanchi Royal Weavers', subtitle: 'Gold Zari Korvai Handloom', link: '/shop?category=kanjivaram', image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80' },
      { title: 'Avadh Brocades', subtitle: 'Royal Organza & Tissue Silks', link: '/shop?category=pure-silk', image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80' },
    ],
  },
  {
    key: 'shopByFabric',
    title: 'Shop By Fabric',
    subtitle: '4 homepage fabric showcase cards',
    cards: [
      { title: 'Pure Katan Silk', subtitle: 'Traditional Banarasi Kadhwa & Brocade', link: '/shop?fabric=Pure%20Katan%20Silk', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80' },
      { title: 'Kanchipuram Silk', subtitle: 'Pure Temple Korvai & Gold Zari', link: '/shop?fabric=Pure%20Kanchipuram%20Silk', image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80' },
      { title: 'Pure Organza Silk', subtitle: 'Featherlight Drapes & Sheer Grace', link: '/shop?fabric=Pure%20Organza%20Silk', image: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80' },
      { title: 'Viscose Georgette', subtitle: 'Effortless Fall & Embellished Borders', link: '/shop?fabric=Viscose%20Georgette', image: 'https://images.unsplash.com/photo-1618901185975-d59f7091bcfe?auto=format&fit=crop&w=800&q=80' },
    ],
  },
];

const AdminBanners = () => {
  const { store, setStore, refreshStore } = useStore();

  const [offerForm, setOfferForm] = useState({
    promoDiscount: '',
    promoSubtitle: '',
    promoCode: '',
    promoLink: '/shop',
    heroBannerUrl: '',
  });
  const [savingOffer, setSavingOffer] = useState(false);
  const [uploadingOfferImg, setUploadingOfferImg] = useState(false);
  const offerFileRef = useRef(null);

  // Editable Homepage Hero Images (3 slides — desktop 3-panel & mobile carousel)
  const [heroPanels, setHeroPanels] = useState(DEFAULT_HERO_PANELS);
  const [uploadingHeroIdx, setUploadingHeroIdx] = useState(null);
  const [savingHero, setSavingHero] = useState(false);
  const heroFileRefs = useRef([]);

  const [editingCard, setEditingCard] = useState(null);
  const [cardTitle, setCardTitle] = useState('');
  const [cardSubtitle, setCardSubtitle] = useState('');
  const [cardLink, setCardLink] = useState('');
  const [cardImageUrl, setCardImageUrl] = useState('');
  const [uploadingCardImg, setUploadingCardImg] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const cardFileRef = useRef(null);

  useEffect(() => {
    if (store) {
      setOfferForm({
        promoDiscount: store.promoDiscount || 'Flat 30% Off Bridal',
        promoSubtitle:
          store.homeBanners?.specialOfferSubtitle ||
          'Handcrafted wedding & festive silks.',
        promoCode: store.promoCode || 'SUBHLAGAN30',
        promoLink: store.homeBanners?.specialOfferLink || '/shop',
        heroBannerUrl: store.heroBannerUrl || DEFAULT_OFFER_IMAGE,
      });

      const savedPanels = Array.isArray(store.homeBanners?.heroPanels)
        ? store.homeBanners.heroPanels
        : [];
      setHeroPanels(
        DEFAULT_HERO_PANELS.map((def, idx) => ({
          title: savedPanels[idx]?.title || savedPanels[idx]?.alt || def.title,
          image: savedPanels[idx]?.image || savedPanels[idx]?.src || def.image,
        }))
      );
    }
  }, [store?._id, store?.promoDiscount, store?.promoCode, store?.heroBannerUrl, store?.homeBanners]);

  const handleHeroFileUpload = async (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingHeroIdx(idx);
      const fd = new FormData();
      fd.append('image', file);
      const res = await uploadApi.uploadImage(fd);
      if (res?.url) {
        setHeroPanels((prev) =>
          prev.map((p, i) => (i === idx ? { ...p, image: res.url } : p))
        );
        toast.success(`Hero image ${idx + 1} uploaded! Click Save Hero Images to publish.`);
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploadingHeroIdx(null);
      if (heroFileRefs.current[idx]) heroFileRefs.current[idx].value = '';
    }
  };

  const handleSaveHeroPanels = async (e) => {
    e.preventDefault();
    if (!store?._id) {
      toast.error('Store not loaded yet. Please refresh and try again.');
      return;
    }
    try {
      setSavingHero(true);
      const cleanPanels = heroPanels.map((p, idx) => ({
        title: (p.title || '').trim() || DEFAULT_HERO_PANELS[idx].title,
        alt: (p.title || '').trim() || DEFAULT_HERO_PANELS[idx].title,
        image: (p.image || '').trim() || DEFAULT_HERO_PANELS[idx].image,
        src: (p.image || '').trim() || DEFAULT_HERO_PANELS[idx].image,
      }));
      const nextHomeBanners = {
        ...(store.homeBanners || {}),
        heroPanels: cleanPanels,
      };
      const res = await storeApi.updateStore(store._id, { homeBanners: nextHomeBanners });
      if (res?.success) {
        const merged = { ...store, ...res.store };
        setStore(merged);
        try {
          localStorage.setItem('active_store_data', JSON.stringify(merged));
        } catch {
          // ignore storage errors
        }
        toast.success('Homepage Hero Images updated live!');
        refreshStore?.();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update hero images');
    } finally {
      setSavingHero(false);
    }
  };

  const handleOfferFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingOfferImg(true);
      const fd = new FormData();
      fd.append('image', file);
      const res = await uploadApi.uploadImage(fd);
      if (res?.url) {
        setOfferForm((prev) => ({ ...prev, heroBannerUrl: res.url }));
        toast.success('Offer banner image uploaded!');
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploadingOfferImg(false);
      if (offerFileRef.current) offerFileRef.current.value = '';
    }
  };

  const handleSaveOfferBanner = async (e) => {
    e.preventDefault();
    if (!store?._id) {
      toast.error('Store not loaded yet. Please refresh and try again.');
      return;
    }
    try {
      setSavingOffer(true);
      const nextHomeBanners = {
        ...(store.homeBanners || {}),
        specialOfferSubtitle: offerForm.promoSubtitle.trim(),
        specialOfferLink: offerForm.promoLink.trim() || '/shop',
      };
      const payload = {
        promoDiscount: offerForm.promoDiscount.trim(),
        promoCode: offerForm.promoCode.trim().toUpperCase(),
        heroBannerUrl: offerForm.heroBannerUrl.trim(),
        homeBanners: nextHomeBanners,
      };
      const res = await storeApi.updateStore(store._id, payload);
      if (res?.success) {
        setStore((prev) => ({ ...prev, ...res.store }));
        toast.success('Special Offer Banner updated live!');
        refreshStore?.();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update offer banner');
    } finally {
      setSavingOffer(false);
    }
  };

  const getCardData = (section, idx) => {
    const custom = store?.homeBanners?.[section.key]?.[idx];
    const def = section.cards[idx];
    return {
      title: custom?.title || custom?.name || def.title,
      subtitle: custom?.subtitle || custom?.desc || def.subtitle,
      link: custom?.link || def.link,
      image: custom?.image || custom?.imageUrl || def.image,
      isCustom: Boolean(custom),
    };
  };

  const openCardEditor = (section, idx) => {
    const current = getCardData(section, idx);
    setEditingCard({
      sectionKey: section.key,
      sectionTitle: section.title,
      cardIndex: idx,
      defaultCards: section.cards,
    });
    setCardTitle(current.title);
    setCardSubtitle(current.subtitle);
    setCardLink(current.link);
    setCardImageUrl(current.image);
  };

  const handleCardFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCardImg(true);
      const fd = new FormData();
      fd.append('image', file);
      const res = await uploadApi.uploadImage(fd);
      if (res?.url) {
        setCardImageUrl(res.url);
        toast.success('Banner image uploaded!');
      }
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploadingCardImg(false);
      if (cardFileRef.current) cardFileRef.current.value = '';
    }
  };

  const handleSaveCard = async (e) => {
    e.preventDefault();
    if (!store?._id || !editingCard) return;
    if (!cardImageUrl.trim()) {
      toast.error('Please upload or enter an image URL');
      return;
    }

    try {
      setSavingCard(true);
      const currentBanners = { ...(store.homeBanners || {}) };
      const existingList =
        Array.isArray(currentBanners[editingCard.sectionKey]) && currentBanners[editingCard.sectionKey].length
          ? [...currentBanners[editingCard.sectionKey]]
          : editingCard.defaultCards.map((c) => ({ ...c }));

      const cleanTitle = cardTitle.trim() || editingCard.defaultCards[editingCard.cardIndex].title;
      const cleanSubtitle = cardSubtitle.trim() || editingCard.defaultCards[editingCard.cardIndex].subtitle;
      const cleanLink = cardLink.trim() || editingCard.defaultCards[editingCard.cardIndex].link;

      existingList[editingCard.cardIndex] = {
        ...(existingList[editingCard.cardIndex] || {}),
        title: cleanTitle,
        name: cleanTitle,
        subtitle: cleanSubtitle,
        desc: cleanSubtitle,
        link: cleanLink,
        image: cardImageUrl.trim(),
        imageUrl: cardImageUrl.trim(),
      };
      currentBanners[editingCard.sectionKey] = existingList;

      const res = await storeApi.updateStore(store._id, { homeBanners: currentBanners });
      if (res?.success) {
        setStore((prev) => ({ ...prev, ...res.store }));
        toast.success(`Updated "${cleanTitle}" banner card!`);
        setEditingCard(null);
        refreshStore?.();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save card');
    } finally {
      setSavingCard(false);
    }
  };

  const handleResetCardToDefault = () => {
    if (!editingCard) return;
    const def = editingCard.defaultCards[editingCard.cardIndex];
    setCardTitle(def.title);
    setCardSubtitle(def.subtitle);
    setCardLink(def.link);
    setCardImageUrl(def.image);
    toast('Default values restored — click Save Banner to apply.');
  };

  return (
    <AdminLayout title="Banners">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
          <div>
            <h1 className="font-serif text-2xl font-bold text-brandText flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-gold" />
              Homepage Banners
            </h1>
            <p className="text-xs text-brandText-muted">
              Manage Homepage Hero Images, Special Offer Banner, and showcase cards live on your storefront
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              refreshStore?.();
              toast.success('Synced banners with live store');
            }}
            className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {/* 0. Homepage Hero Section Images (3 Slides — Desktop 3-Panel & Mobile Carousel) */}
        <form
          onSubmit={handleSaveHeroPanels}
          className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#2B0A13] via-[#3E101D] to-[#2B0A13] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold">
                Top Storefront Banner
              </span>
              <h2 className="font-serif text-lg font-bold text-cream">
                Homepage Hero Images (3 Panels)
              </h2>
            </div>
            <ImageIcon className="w-5 h-5 text-gold shrink-0" />
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {heroPanels.map((panel, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-stone-200 overflow-hidden bg-stone-50 flex flex-col"
                >
                  <div className="relative aspect-[3/4] bg-stone-200 overflow-hidden">
                    <img
                      src={panel.image || DEFAULT_HERO_PANELS[idx].image}
                      alt={panel.title || `Hero ${idx + 1}`}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold uppercase tracking-wider">
                      Panel {idx + 1}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      ref={(el) => {
                        heroFileRefs.current[idx] = el;
                      }}
                      onChange={(e) => handleHeroFileUpload(idx, e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingHeroIdx === idx}
                      onClick={() => heroFileRefs.current[idx]?.click()}
                      className="absolute bottom-2.5 right-2.5 px-3 py-1.5 rounded-lg bg-black/80 hover:bg-black text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      {uploadingHeroIdx === idx ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-gold" />
                      ) : (
                        <Camera className="w-3.5 h-3.5 text-gold" />
                      )}
                      <span>Upload</span>
                    </button>
                  </div>

                  <div className="p-3 space-y-2 text-xs">
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">Caption / Alt</label>
                      <input
                        type="text"
                        value={panel.title}
                        onChange={(e) =>
                          setHeroPanels((prev) =>
                            prev.map((p, i) => (i === idx ? { ...p, title: e.target.value } : p))
                          )
                        }
                        placeholder="e.g. Royal Banarasi Silk"
                        className="w-full p-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">Image URL</label>
                      <input
                        type="text"
                        value={panel.image}
                        onChange={(e) =>
                          setHeroPanels((prev) =>
                            prev.map((p, i) => (i === idx ? { ...p, image: e.target.value } : p))
                          )
                        }
                        placeholder="https://... or /hero/hero-1.jpg"
                        className="w-full p-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
              <p className="text-[11px] text-stone-500">
                Desktop par teeno panels side-by-side aur mobile par auto-slide carousel mein dikhte hain. Best ratio: 3:4 portrait.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHeroPanels(DEFAULT_HERO_PANELS.map((d) => ({ ...d })));
                    toast('Default hero images restored — click Save Hero Images to apply.');
                  }}
                  className="px-3.5 py-2 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="submit"
                  disabled={savingHero}
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-secondary text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow transition disabled:opacity-50 cursor-pointer"
                >
                  {savingHero ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5 text-gold" />
                  )}
                  <span>Save Hero Images</span>
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* 1. Special Promotion Offer Banner */}
        <form
          onSubmit={handleSaveOfferBanner}
          className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#2B0A13] via-[#3E101D] to-[#2B0A13] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold">
                Main Promotional Banner
              </span>
              <h2 className="font-serif text-lg font-bold text-cream">
                Special Offer Banner
              </h2>
            </div>
            <Tag className="w-5 h-5 text-gold" />
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center text-xs">
            <div className="lg:col-span-5">
              <div className="relative h-48 rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
                <img
                  src={offerForm.heroBannerUrl}
                  alt="Special Offer Banner"
                  className="w-full h-full object-cover object-center"
                />
                <input
                  type="file"
                  ref={offerFileRef}
                  onChange={handleOfferFileUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingOfferImg}
                  onClick={() => offerFileRef.current?.click()}
                  className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-black/80 hover:bg-black text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingOfferImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-gold" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 text-gold" />
                  )}
                  <span>Change Image</span>
                </button>
              </div>
              <p className="text-[11px] text-stone-400 mt-1.5">
                Tip: Landscape (wide) image looks best in this banner.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Offer Heading</label>
                  <input
                    type="text"
                    value={offerForm.promoDiscount}
                    onChange={(e) => setOfferForm((p) => ({ ...p, promoDiscount: e.target.value }))}
                    placeholder="Flat 30% Off Bridal"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Promo Code (Display)</label>
                  <input
                    type="text"
                    value={offerForm.promoCode}
                    onChange={(e) => setOfferForm((p) => ({ ...p, promoCode: e.target.value }))}
                    placeholder="SUBHLAGAN30"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Offer Subtitle</label>
                  <input
                    type="text"
                    value={offerForm.promoSubtitle}
                    onChange={(e) => setOfferForm((p) => ({ ...p, promoSubtitle: e.target.value }))}
                    placeholder="Handcrafted wedding & festive silks."
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Button Link</label>
                  <input
                    type="text"
                    value={offerForm.promoLink}
                    onChange={(e) => setOfferForm((p) => ({ ...p, promoLink: e.target.value }))}
                    placeholder="/shop"
                    className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Banner Image URL</label>
                <input
                  type="text"
                  value={offerForm.heroBannerUrl}
                  onChange={(e) => setOfferForm((p) => ({ ...p, heroBannerUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setOfferForm({
                      promoDiscount: 'Flat 30% Off Bridal',
                      promoSubtitle: 'Handcrafted wedding & festive silks.',
                      promoCode: 'SUBHLAGAN30',
                      promoLink: '/shop',
                      heroBannerUrl: DEFAULT_OFFER_IMAGE,
                    })
                  }
                  className="px-3.5 py-2.5 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 font-bold text-xs flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="submit"
                  disabled={savingOffer}
                  className="px-5 py-2.5 rounded-lg bg-primary hover:bg-secondary text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow transition disabled:opacity-50"
                >
                  {savingOffer ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-gold" />}
                  <span>Save Offer Banner</span>
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* 2. Homepage Showcase Card Sections */}
        {BANNER_SECTIONS.map((section) => (
          <div
            key={section.key}
            className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-5 space-y-4"
          >
            <div className="border-b border-stone-100 pb-3">
              <h2 className="font-serif text-lg font-bold text-stone-900">
                {section.title}
              </h2>
              <p className="text-xs text-stone-500">{section.subtitle}</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {section.cards.map((_, idx) => {
                const card = getCardData(section, idx);
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-stone-200 overflow-hidden bg-stone-50 flex flex-col justify-between"
                  >
                    <div className="relative h-44 bg-stone-200">
                      <img
                        src={card.image}
                        alt={card.title}
                        className="w-full h-full object-cover object-center"
                      />
                      {card.isCustom && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold uppercase shadow">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-2">
                      <div>
                        <p className="font-bold text-xs text-stone-900 truncate">
                          {card.title}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {card.subtitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCardEditor(section, idx)}
                        className="w-full py-1.5 rounded-lg bg-primary hover:bg-secondary text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Camera className="w-3.5 h-3.5 text-gold" />
                        <span>Edit Banner</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Edit Showcase Card Modal */}
      {editingCard && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingCard(null)}
        >
          <form
            onSubmit={handleSaveCard}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-5 shadow-2xl border border-stone-200 space-y-3.5 text-xs"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold-dark">
                  {editingCard.sectionTitle}
                </p>
                <h3 className="font-serif text-lg font-bold text-stone-900">
                  Edit Banner Card
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="h-44 rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
              <img
                src={cardImageUrl}
                alt="Preview"
                className="w-full h-full object-cover object-center"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Card Title</label>
              <input
                type="text"
                value={cardTitle}
                onChange={(e) => setCardTitle(e.target.value)}
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-sm"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={cardSubtitle}
                onChange={(e) => setCardSubtitle(e.target.value)}
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Link</label>
              <input
                type="text"
                value={cardLink}
                onChange={(e) => setCardLink(e.target.value)}
                placeholder="/shop?category=banarasi"
                className="w-full p-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">Image</label>
              <input
                type="file"
                ref={cardFileRef}
                onChange={handleCardFileUpload}
                accept="image/*"
                className="hidden"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cardImageUrl}
                  onChange={(e) => setCardImageUrl(e.target.value)}
                  className="flex-1 p-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  disabled={uploadingCardImg}
                  onClick={() => cardFileRef.current?.click()}
                  className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold flex items-center gap-1.5 shrink-0"
                >
                  {uploadingCardImg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Upload</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={handleResetCardToDefault}
                className="px-3 py-2 rounded-lg text-stone-600 hover:bg-stone-100 font-bold flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className="px-4 py-2 rounded-lg border border-stone-300 font-bold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCard}
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-secondary text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingCard ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 text-gold" />}
                  <span>Save Banner</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminBanners;
