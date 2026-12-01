import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import CatalogPage from './pages/CatalogPage.jsx';
import GameDetailPage from './pages/GameDetailPage.jsx';

export function AppRoutes() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <Link to="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12h6" />
                <path d="M12 9v6" />
              </svg>
            </span>
            <div>
              <p className="eyebrow">RAWG Proxy Seguro</p>
              <h1>GameVault</h1>
            </div>
          </Link>

          <span className="security-badge">
            <span className="status-dot" aria-hidden="true" />
            API Key protegida en servidor
          </span>
        </div>
      </header>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/games/:id" element={<GameDetailPage />} />
          <Route path="*" element={<CatalogPage />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span>GameVault · Catálogo seguro impulsado por RAWG API</span>
          <span>Proxy Serverless /api/* · Sanitización DOMPurify + CSP</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
