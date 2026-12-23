import React from 'react';
import { useLocation } from 'react-router-dom';
import { useTryOn } from '../../../context/TryOnContext.jsx';
import FittingRoomPanel from '../../../components/tryon/FittingRoomPanel.jsx';
import VirtualTryOn from '../../../components/home/VirtualTryOn.jsx';
import MobileBottomNav from '../../../components/common/MobileBottomNav.jsx';
import PWAInstallPrompt from '../../../components/common/PWAInstallPrompt.jsx';
import T2Header from './components/T2Header.jsx';
import T2Footer from './components/T2Footer.jsx';
import './styles/template02.css';

/**
 * Template 02 (saree-t2) Layout Wrapper
 * Completely isolated under data-template="saree-t2" so Template 01 stays 100% untouched.
 * Reuses the EXACT default VirtualTryOn floating pill (bottom-left), FittingRoomPanel
 * (left split-screen), and MobileBottomNav (center Virtual Trial button) for 100% parity.
 */
const Template02Layout = ({ children, hideChrome = false }) => {
  const { isOpen: isSplitOpen } = useTryOn();
  const location = useLocation();
  const splitActive = !hideChrome && isSplitOpen;

  const isHomeRoute =
    location.pathname === '/' ||
    /^\/store\/[^/]+\/?$/.test(location.pathname);

  return (
    <div
      data-template="saree-t2"
      className={`${splitActive ? 'lg:h-screen lg:overflow-hidden' : ''
        } min-h-screen flex flex-col bg-white text-[#1B243B]`}
    >
      {!hideChrome && <T2Header isHome={isHomeRoute} isSplitOpen={splitActive} />}

      <div
        className={`flex-1 min-h-0 flex flex-col ${splitActive ? 'lg:flex-row lg:overflow-hidden' : ''
          }`}
      >
        {!hideChrome && <FittingRoomPanel />}
        <div
          className={`flex-1 min-w-0 flex flex-col ${splitActive ? 'lg:h-full lg:overflow-y-auto' : ''
            }`}
        >
          <main className="flex-1 bg-white">
            {children}
          </main>
          {!hideChrome && <VirtualTryOn />}
          {!hideChrome && <MobileBottomNav />}
          {!hideChrome && <PWAInstallPrompt />}
          {!hideChrome && (
            <div className="pb-16 lg:pb-0 bg-[#FBF8EE]">
              <T2Footer />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Template02Layout;
