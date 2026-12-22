import React, { Suspense } from 'react';
import { useStore } from '../context/StoreContext.jsx';
import { resolveTemplateEntry, TEMPLATE_REGISTRY } from './registry.js';
import TemplatePreviewBar from './TemplatePreviewBar.jsx';

const TemplateFallbackLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-white">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-[#1B243B]/20 border-t-[#1B243B] animate-spin" />
      <p className="text-[11px] uppercase tracking-[0.2em] text-[#1B243B]/70 font-medium">
        Loading Storefront...
      </p>
    </div>
  </div>
);

/**
 * Wraps storefront routes in the active template's Layout (Template 01 or Template 02)
 */
export const StorefrontLayout = ({ children, hideChrome = false }) => {
  const { activeTemplateKey, storeType, isStoreResolved, previewTemplateKey } = useStore();
  if (!isStoreResolved && !previewTemplateKey) {
    return <TemplateFallbackLoader />;
  }
  const entry = resolveTemplateEntry(activeTemplateKey, storeType);
  const Layout = entry.Layout || TEMPLATE_REGISTRY['saree-t1'].Layout;

  return (
    <Suspense fallback={<TemplateFallbackLoader />}>
      <Layout hideChrome={hideChrome}>{children}</Layout>
      <TemplatePreviewBar />
    </Suspense>
  );
};

/**
 * Renders the requested page slot ('home' | 'shop' | 'productDetail')
 * from the active template, safely falling back to Template 01 if missing.
 */
export const TemplatePage = ({ page }) => {
  const { activeTemplateKey, storeType, isStoreResolved, previewTemplateKey } = useStore();
  if (!isStoreResolved && !previewTemplateKey) {
    return <TemplateFallbackLoader />;
  }
  const entry = resolveTemplateEntry(activeTemplateKey, storeType);
  const PageComponent =
    entry.pages?.[page] || TEMPLATE_REGISTRY['saree-t1'].pages?.[page];

  if (!PageComponent) return null;

  return (
    <Suspense fallback={<TemplateFallbackLoader />}>
      <PageComponent />
    </Suspense>
  );
};
