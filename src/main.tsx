import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { unlockAudio } from './lib/alarm';
import './index.css';

// iOS only plays sounds after a user gesture: unlock the audio context on taps.
document.addEventListener('pointerdown', unlockAudio, { passive: true, capture: true });

// ask the browser to keep the data (no eviction under storage pressure)
void navigator.storage?.persist?.().catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
