import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// React render part
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// ✅ Service Worker register (PWA enable)
import { registerSW } from './registerSW';
registerSW();
