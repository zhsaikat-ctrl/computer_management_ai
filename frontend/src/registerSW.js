// src/registerSW.js
export function registerSW() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/service-worker.js')
        .then(() => console.log('✅ Service Worker registered successfully!'))
        .catch((err) => console.error('❌ Service Worker registration failed:', err));
    });
  } else {
    console.log('⚠️ Service Worker not supported in this browser.');
  }
}
