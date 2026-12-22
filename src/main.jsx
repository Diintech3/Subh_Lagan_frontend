import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { registerServiceWorker } from './registerServiceWorker.js';

// Capture beforeinstallprompt early so lazy-loaded templates (e.g. Template 02) never miss it
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__slsDeferredInstallPrompt = e;
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Register PWA Service Worker
registerServiceWorker();

