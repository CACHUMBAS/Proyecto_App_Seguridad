import DOMPurify from 'dompurify';

const ALLOWED_DESCRIPTION_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'h3', 'h4'];

/**
 * Sanitizes external HTML descriptions using DOMPurify with a strict tag allowlist and zero attributes.
 */
export function sanitizeGameHtml(rawHtml) {
  if (typeof rawHtml !== 'string' || !rawHtml.trim()) {
    return '';
  }

  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: ALLOWED_DESCRIPTION_TAGS,
    ALLOWED_ATTR: []
  }).trim();
}

/**
 * Validates that an external URL uses HTTPS strictly, rejecting javascript:, data:, http:, etc.
 */
export function sanitizeHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Formats an ISO release date string into a 4-digit year or fallback text.
 */
export function formatReleaseYear(released) {
  if (typeof released !== 'string') {
    return 'Año N/D';
  }
  const match = released.match(/^(\d{4})/);
  return match ? match[1] : 'Año N/D';
}

/**
 * Classifies a Metacritic score into a visual tier.
 */
export function getMetacriticTier(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) {
    return 'none';
  }
  if (score >= 75) return 'high';
  if (score >= 50) return 'mid';
  return 'low';
}
