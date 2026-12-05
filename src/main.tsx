import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const CHUNK_RELOAD_KEY = 'swd_chunk_reload_at';

function triggerOneShotChunkReload() {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    if (Date.now() - last < 15_000) return;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
  window.location.reload();
}

// Recover automatically when an open tab tries to load a lazy JS chunk from a previous deployment
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  triggerOneShotChunkReload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
