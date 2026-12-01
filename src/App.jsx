import CatalogPage from './pages/CatalogPage.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div>
            <p className="eyebrow">RAWG Proxy Seguro</p>
            <h1>GameVault</h1>
          </div>
          <span className="security-badge">API Key protegida en servidor</span>
        </div>
      </header>

      <main className="main-content">
        <CatalogPage />
      </main>
    </div>
  );
}
