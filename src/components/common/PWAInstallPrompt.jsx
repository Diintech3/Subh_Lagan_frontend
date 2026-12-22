import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, X, Share2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';

const PWAInstallPrompt = () => {
  const location = useLocation();
  const { activeTemplateKey } = useStore();
  const isTemplate02 = activeTemplateKey === 'saree-t2';
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);
  const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setHasScrolledPastHero(window.scrollY > 280);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    // 1. Check if already running as installed PWA
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (isStandalone) {
      return;
    }

    // 2. Check if user dismissed recently (in last 5 days)
    const dismissedTime = localStorage.getItem('sls_pwa_dismissed');
    if (dismissedTime && Date.now() - Number(dismissedTime) < 5 * 24 * 60 * 60 * 1000) {
      return;
    }

    // 3. Detect iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent) && !/crios|fxios/i.test(userAgent);
    if (isIosDevice) {
      setIsIOS(true);
      // Wait 3.5s before showing gently to iOS visitors
      const timer = setTimeout(() => setShowPrompt(true), 3500);
      return () => clearTimeout(timer);
    }

    // 4. Android / Chrome / Edge standard beforeinstallprompt
    // Also consume early-captured event so lazy-loaded templates (Template 02) never miss it
    let timer;
    if (window.__slsDeferredInstallPrompt) {
      setDeferredPrompt(window.__slsDeferredInstallPrompt);
      timer = setTimeout(() => setShowPrompt(true), 2000);
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      window.__slsDeferredInstallPrompt = e;
      setDeferredPrompt(e);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setShowPrompt(true), 2500);
    };

    const handleAppInstalled = () => {
      window.__slsDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setShowPrompt(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSInstructions(true);
      return;
    }

    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    window.__slsDeferredInstallPrompt = null;
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIOSInstructions(false);
    localStorage.setItem('sls_pwa_dismissed', Date.now().toString());
  };

  const hideOnRoutes = ['/product', '/cart', '/checkout', '/wishlist', '/profile', '/shop'];
  const shouldHideOnRoute =
    hideOnRoutes.some((p) => location.pathname.startsWith(p)) ||
    location.pathname.endsWith('/shop');
  const isHomeRoute = location.pathname === '/' || location.pathname.startsWith('/store/');

  // On Template 01 Home mobile, wait until user scrolls past Hero so the Saree Price Card is never covered
  // On Template 02 Home, show cleanly above WhatsApp button without waiting for scroll
  if (!showPrompt || shouldHideOnRoute) return null;
  const hideOverHeroMobile =
    !isTemplate02 && isHomeRoute && !hasScrolledPastHero ? 'hidden sm:block' : 'block';

  return (
    <>
      {/* Compact floating Install App pill matching active template palette */}
      <div
        role="region"
        aria-label="Install App"
        className={`${hideOverHeroMobile} fixed ${
          isTemplate02 ? 'bottom-[180px] right-3.5 sm:bottom-[132px] sm:right-5' : 'bottom-[184px] right-3 sm:bottom-[140px] sm:right-5'
        } z-40 select-none`}
      >
        <div
          className={`relative inline-flex items-center transition-all duration-300 hover:scale-105 ${
            isTemplate02
              ? 'bg-[#4E342E] hover:bg-[#3A2621] text-white border border-[#9A7D43]/60 rounded-none shadow-[0_6px_20px_rgba(27,36,59,0.28)]'
              : 'bg-[#681B2C] hover:bg-[#521523] text-white border border-gold/45 rounded-full shadow-[0_6px_20px_rgba(104,27,44,0.32)] hover:shadow-[0_10px_28px_rgba(104,27,44,0.42)]'
          }`}
        >
          {/* Subtle gold pulse halo */}
          {!isTemplate02 && (
            <span className="absolute inset-0 rounded-full bg-[#C6A15B] opacity-20 animate-ping pointer-events-none -z-10"></span>
          )}

          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-1.5 pl-3 pr-2 py-2 sm:pl-3.5 sm:pr-2.5 sm:py-2.5 text-[11px] sm:text-xs font-bold whitespace-nowrap active:scale-95 transition-transform cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-gold-light shrink-0" />
            <span>Install App</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="pr-2.5 pl-1.5 py-2 sm:py-2.5 border-l border-white/20 text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* iOS Safari Instruction Modal */}
      {showIOSInstructions && (
        <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-stone-200">
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#681B2C] p-1 flex items-center justify-center">
                  <img src="/pwa-192x192.png" alt="Subh Lagan" className="w-full h-full object-contain rounded-lg" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-stone-900">Install on iPhone</h3>
                  <p className="text-[11px] text-stone-500">2 easy steps to add to home screen</p>
                </div>
              </div>
              <button
                onClick={() => setShowIOSInstructions(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-3 text-xs text-stone-700 my-4 bg-stone-50 p-3.5 rounded-2xl border border-stone-100">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
                <span>
                  Tap the <strong className="inline-flex items-center gap-1 font-semibold text-stone-900"><Share2 className="w-3.5 h-3.5 inline text-blue-500" /> Share</strong> button in Safari's bottom toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
                <span>
                  Scroll down and select <strong className="font-semibold text-stone-900">"Add to Home Screen"</strong>.
                </span>
              </li>
            </ol>

            <button
              onClick={() => setShowIOSInstructions(false)}
              className="w-full py-2.5 bg-[#681B2C] text-white rounded-xl text-xs font-bold hover:bg-[#521523] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default PWAInstallPrompt;

