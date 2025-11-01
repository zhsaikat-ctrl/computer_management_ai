import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { registerSW } from './registerSW'; // 🔹 সব import উপরে নিয়ে আসা হয়েছে

// 🔹 React render part
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 🔹 Service Worker register (PWA enable)
registerSW();
