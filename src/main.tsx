import '@fontsource/anek-latin/latin-400.css';
import '@fontsource/anek-latin/latin-500.css';
import '@fontsource/anek-latin/latin-600.css';
import '@fontsource/anek-latin/latin-700.css';
import '@fontsource/anek-devanagari/devanagari-400.css';
import '@fontsource/anek-devanagari/devanagari-500.css';
import '@fontsource/anek-devanagari/devanagari-600.css';
import '@fontsource/anek-devanagari/devanagari-700.css';
import '@fontsource/yatra-one/devanagari-400.css';
import '@fontsource/yatra-one/latin-400.css';
import '@fontsource/tiro-devanagari-marathi/devanagari-400.css';
import '@fontsource/tiro-devanagari-marathi/latin-400.css';
import '@fontsource/tiro-devanagari-hindi/devanagari-400.css';
import '@fontsource/tiro-devanagari-hindi/latin-400.css';
import '@fontsource/source-serif-4/latin-400.css';
import '@fontsource/source-serif-4/latin-600.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root mount element #root not found');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
