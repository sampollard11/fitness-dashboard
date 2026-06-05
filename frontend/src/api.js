// In development: VITE_API_URL is unset → falls back to /api (Vite proxy handles it)
// In production:  VITE_API_URL = your Cloudflare tunnel URL, e.g. https://abc.trycloudflare.com
const base = import.meta.env.VITE_API_URL

export const apiUrl = path => base ? `${base}${path}` : `/api${path}`
