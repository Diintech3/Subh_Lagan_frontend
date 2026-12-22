import React from 'react';
import { useTryOn } from '../../../context/TryOnContext.jsx';
import AnnouncementBar from '../../../components/common/AnnouncementBar.jsx';
import Navbar from '../../../components/common/Navbar.jsx';
import Footer from '../../../components/common/Footer.jsx';
import FittingRoomPanel from '../../../components/tryon/FittingRoomPanel.jsx';
import WhatsAppButton from '../../../components/common/WhatsAppButton.jsx';
import MobileBottomNav from '../../../components/common/MobileBottomNav.jsx';
import PWAInstallPrompt from '../../../components/common/PWAInstallPrompt.jsx';

/**
 * Template 01 (saree-t1) Layout Wrapper
 * 100% preserves the existing Subh Lagan Sarees chrome, styles, and split-screen Try-On panel.
 */
const Template01Layout = ({ children, hideChrome = false }) => {
  const { isOpen: isSplitOpen } = useTryOn();
  const splitActive = !hideChrome && isSplitOpen;

  return (
    <div
      className={`${
        splitActive ? 'lg:h-screen lg:overflow-hidden' : ''
      } min-h-screen flex flex-col bg-cream/30 text-brandText selection:bg-gold/30 selection:text-primary`}
      data-template="saree-t1"
    >
      {!hideChrome && <AnnouncementBar />}
      {!hideChrome && <Navbar />}

      <div
        className={`flex-1 min-h-0 flex flex-col ${
          splitActive ? 'lg:flex-row lg:overflow-hidden' : ''
        }`}
      >
        {!hideChrome && <FittingRoomPanel />}
        <div
          className={`flex-1 min-w-0 flex flex-col ${
            splitActive ? 'lg:h-full lg:overflow-y-auto' : ''
          }`}
        >
          <main className={`flex-1 ${!hideChrome ? 'pb-16 lg:pb-0' : ''}`}>
            {children}
          </main>
          {!hideChrome && <WhatsAppButton />}
          {!hideChrome && <MobileBottomNav />}
          {!hideChrome && <PWAInstallPrompt />}
          {!hideChrome && <Footer />}
        </div>
      </div>
    </div>
  );
};

export default Template01Layout;
