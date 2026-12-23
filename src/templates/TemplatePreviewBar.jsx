import React from 'react';
import { Eye, X, ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

const TemplatePreviewBar = () => {
  const { previewTemplateKey, clearPreviewTemplate, store } = useStore();

  if (!previewTemplateKey) return null;

  const label =
    previewTemplateKey === 'saree-t2'
      ? 'Template 02 — Editorial Women Couture'
      : previewTemplateKey === 'saree-t1'
      ? 'Template 01 — Classic Heritage Saree'
      : previewTemplateKey;

  return (
    <div
      className="bottom-[76px] lg:bottom-4"
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9980,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: '#1B243B',
        color: '#FFFFFF',
        padding: '8px 12px',
        border: '1px solid rgba(255,255,255,0.2)',
        boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11,
        maxWidth: '94vw',
      }}
    >
      <Eye style={{ width: 15, height: 15, color: '#E2C78E', flexShrink: 0 }} />
      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        <strong>Preview Mode:</strong> {label}
        {store?.name ? ` · ${store.name}` : ''}
      </span>
      <button
        type="button"
        onClick={() => {
          clearPreviewTemplate();
          window.location.href = '/admin-portal?tab=templates';
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          background: 'rgba(255,255,255,0.12)',
          color: '#FFFFFF',
          border: '1px solid rgba(255,255,255,0.25)',
          padding: '5px 10px',
          fontSize: 11,
          fontWeight: 600,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        <ArrowLeft style={{ width: 12, height: 12 }} />
        Panel
      </button>
      <button
        type="button"
        onClick={clearPreviewTemplate}
        title="Exit Preview Mode"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          background: '#FFFFFF',
          color: '#1B243B',
          border: 'none',
          padding: '5px 10px',
          fontSize: 11,
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        <X style={{ width: 12, height: 12 }} />
        Exit
      </button>
    </div>
  );
};

export default TemplatePreviewBar;
