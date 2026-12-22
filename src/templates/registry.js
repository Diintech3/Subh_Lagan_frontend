import React from 'react';

// Template 01 — Existing untouched UI (eager import for instant default load)
import Template01Layout from './saree/template-01/Template01Layout.jsx';
import Home from '../pages/Home.jsx';
import Shop from '../pages/Shop.jsx';
import ProductDetail from '../pages/ProductDetail.jsx';

// Template 02 — Twamev-inspired Women's Couture Editorial UI (lazy loaded!)
const Template02Layout = React.lazy(() => import('./saree/template-02/Template02Layout.jsx'));
const T2Home = React.lazy(() => import('./saree/template-02/pages/T2Home.jsx'));
const T2Shop = React.lazy(() => import('./saree/template-02/pages/T2Shop.jsx'));
const T2ProductDetail = React.lazy(() => import('./saree/template-02/pages/T2ProductDetail.jsx'));

export const DEFAULT_TEMPLATE_BY_TYPE = {
  saree: 'saree-t1',
  hair: 'saree-t1',
  jewellery: 'saree-t1',
  general: 'saree-t1',
};

/**
 * Central Template Registry
 * To add Template 03 / Template 04 / Salon / Jewellery templates in the future:
 * 1. Create frontend/src/templates/<storeType>/<template-folder>/
 * 2. Register an entry below with { storeType, Layout, pages }
 * 3. Add a matching record in Admin Portal -> Templates
 */
export const TEMPLATE_REGISTRY = {
  'saree-t1': {
    key: 'saree-t1',
    name: 'Classic Heritage Saree (Template 01)',
    storeType: 'saree',
    Layout: Template01Layout,
    pages: {
      home: Home,
      shop: Shop,
      productDetail: ProductDetail,
    },
  },
  'saree-t2': {
    key: 'saree-t2',
    name: 'Editorial Women Couture (Template 02)',
    storeType: 'saree',
    Layout: Template02Layout,
    pages: {
      home: T2Home,
      shop: T2Shop,
      productDetail: T2ProductDetail,
    },
  },
};

export const resolveTemplateEntry = (templateKey, storeType = 'saree') => {
  const cleanKey = (templateKey || '').toLowerCase().trim();
  if (cleanKey && TEMPLATE_REGISTRY[cleanKey]) {
    const entry = TEMPLATE_REGISTRY[cleanKey];
    // Ensure strict storeType compatibility unless fallback
    if (!storeType || entry.storeType === storeType || cleanKey === 'saree-t1') {
      return entry;
    }
  }
  const fallbackKey = DEFAULT_TEMPLATE_BY_TYPE[storeType] || 'saree-t1';
  return TEMPLATE_REGISTRY[fallbackKey] || TEMPLATE_REGISTRY['saree-t1'];
};
