import { describe, expect, it } from 'vitest';
import {
  formatReleaseYear,
  getMetacriticTier,
  sanitizeGameHtml,
  sanitizeHttpsUrl
} from '../src/utils/sanitize.js';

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

  it('sanitizes external HTML removing scripts, iframes, event handlers and unsafe attrs', () => {
    const dirty = `
      <p onclick="alert(1)">Historia <strong>épica</strong></p>
      <script>window.hacked = true;</script>
      <img src="x" onerror="alert(2)" />
      <iframe src="https://evil.example"></iframe>
      <a href="javascript:alert(3)">Click</a>
    `;

    const clean = sanitizeGameHtml(dirty);
    expect(clean).toContain('<p>Historia <strong>épica</strong></p>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('javascript:');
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
