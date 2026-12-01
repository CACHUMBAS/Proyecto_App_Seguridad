import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import CatalogPage from './pages/CatalogPage.jsx';
import GameDetailPage from './pages/GameDetailPage.jsx';

export function AppRoutes() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div>
            <p className="eyebrow">RAWG Proxy Seguro</p>
            <h1>
              <Link to="/" className="brand-link">
                GameVault
              </Link>
            </h1>
          </div>
          <span className="security-badge">API Key protegida en servidor</span>
        </div>
      </header>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/games/:id" element={<GameDetailPage />} />
          <Route path="*" element={<CatalogPage />} />
        </Routes>
      </main>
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
