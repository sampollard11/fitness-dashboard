import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// When running via a tunnel (ngrok), add the bypass header so the interstitial
// warning page doesn't intercept API requests.
const _apiBase = import.meta.env.VITE_API_URL
if (_apiBase) {
  const _orig = window.fetch
  window.fetch = (url, opts = {}) => {
    if (typeof url === 'string' && url.startsWith(_apiBase)) {
      opts.headers = { 'ngrok-skip-browser-warning': '1', ...opts.headers }
    }
    return _orig(url, opts)
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
