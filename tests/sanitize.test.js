import { describe, expect, it } from 'vitest';
import { formatReleaseYear, getMetacriticTier, sanitizeHttpsUrl } from '../src/utils/sanitize.js';

describe('sanitize helpers', () => {
  it('allows valid https URLs and blocks unsafe schemes', () => {
    expect(sanitizeHttpsUrl('https://media.rawg.io/media/games/cover.jpg')).toBe(
      'https://media.rawg.io/media/games/cover.jpg'
    );
    expect(sanitizeHttpsUrl('javascript:alert("xss")')).toBeNull();
    expect(sanitizeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeHttpsUrl('http://insecure.example.com/img.png')).toBeNull();
    expect(sanitizeHttpsUrl('')).toBeNull();
  });

  it('formats release year safely', () => {
    expect(formatReleaseYear('2022-02-25')).toBe('2022');
    expect(formatReleaseYear(null)).toBe('Año N/D');
    expect(formatReleaseYear('invalid')).toBe('Año N/D');
  });

  it('classifies Metacritic score tiers', () => {
    expect(getMetacriticTier(92)).toBe('high');
    expect(getMetacriticTier(64)).toBe('mid');
    expect(getMetacriticTier(40)).toBe('low');
    expect(getMetacriticTier(null)).toBe('none');
  });
});
