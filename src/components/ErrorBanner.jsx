export default function ErrorBanner({ error, onRetry }) {
  if (!error) return null;

  return (
    <section className="status-banner status-error" role="alert">
      <p>
        <strong>Error {error.status}:</strong> {error.message}
      </p>
      {typeof onRetry === 'function' && (
        <button type="button" className="btn-secondary" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </section>
  );
}
