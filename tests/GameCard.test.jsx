import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import GameCard from '../src/components/GameCard.jsx';

describe('GameCard component', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders validated cover image, escaped title, Metacritic score and platforms', () => {
    render(
      <GameCard
        game={{
          id: 1,
          slug: 'elden-ring',
          name: 'Elden Ring <script>alert(1)</script>',
          released: '2022-02-25',
          backgroundImage: 'https://media.rawg.io/media/elden.jpg',
          metacritic: 96,
          platforms: ['PC', 'PlayStation', 'Xbox', 'Nintendo', 'Steam Deck'],
          genres: ['Action', 'RPG']
        }}
      />
    );

    const img = screen.getByRole('img', { name: /Portada de Elden Ring/i });
    expect(img).toHaveAttribute('src', 'https://media.rawg.io/media/elden.jpg');
    expect(screen.getByText('96')).toBeInTheDocument();
    expect(screen.getByText('PC')).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
    expect(document.querySelector('script')).toBeNull();
  });

  it('renders safe fallbacks when Metacritic is null and cover URL is unsafe', () => {
    render(
      <GameCard
        game={{
          id: 2,
          slug: 'test-game',
          name: 'Indie Quest',
          released: null,
          backgroundImage: 'javascript:alert(1)',
          metacritic: null,
          platforms: [],
          genres: []
        }}
      />
    );

    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByLabelText('Sin portada disponible')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
    expect(screen.getByText('Plataforma N/D')).toBeInTheDocument();
  });
});
