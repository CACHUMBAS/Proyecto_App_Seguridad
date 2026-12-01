export default function Pagination({ page, totalPages, hasPrevious, hasNext, onPageChange, disabled = false }) {
  return (
    <nav className="pagination" aria-label="Paginación">
      <button
        type="button"
        className="btn-secondary"
        disabled={disabled || !hasPrevious || page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      >
        Anterior
      </button>
      <span className="pagination-info">
        Página {page} de {totalPages}
      </span>
      <button
        type="button"
        className="btn-secondary"
        disabled={disabled || !hasNext}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente
      </button>
    </nav>
  );
}
