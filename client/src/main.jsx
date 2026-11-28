
import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import './styles.css';

if (window.location.search.includes('utm_source=chatgpt.com')) {
  window.history.replaceState(
    {},
    document.title,
    window.location.pathname + window.location.hash
  );
}

createRoot(document.getElementById('root')).render(
  <HashRouter>
    <App />
  </HashRouter>
);
