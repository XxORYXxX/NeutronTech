// API Configuration
// Production backend on Render. Update this if your Render service gets a different URL.
const RENDER_API_URL = 'https://neutrontech-api.onrender.com';

// Pick the backend URL based on where the page is served from:
// - Served by the backend itself (Render or localhost:3000): use the same origin
// - Local static server (Live Server, IDE preview, etc.): use the local backend
// - Anywhere else (Vercel): use the Render backend
const API_URL = (() => {
    const { hostname, port, origin } = window.location;
    const isLocal = ['localhost', '127.0.0.1', ''].includes(hostname);

    if (hostname.endsWith('.onrender.com') || (isLocal && port === '3000')) return origin;
    if (isLocal) return 'http://localhost:3000';
    return RENDER_API_URL;
})();
