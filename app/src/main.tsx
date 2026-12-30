import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { inClaude } from './core/brain';
import { initLanguage } from './core/i18n';
import { settings } from './core/user';
import './styles/main.css';

// a new version went online while this page was open: its old files are gone, so load the page again
addEventListener('vite:preloadError', () => location.reload());

settings(); // read (and update) the saved data before the first screen
await initLanguage();
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// works without internet, and can be installed as an app
if (import.meta.env.PROD && !inClaude && 'serviceWorker' in navigator && location.protocol === 'https:')
  navigator.serviceWorker.register('sw.js').catch(() => {});
