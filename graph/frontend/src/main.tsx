import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import '@fontsource-variable/ibm-plex-sans';
import '@fontsource-variable/space-grotesk';
import './styles/global.css';
import './styles/layout.css';
import './styles/ui.css';
import './styles/map.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);