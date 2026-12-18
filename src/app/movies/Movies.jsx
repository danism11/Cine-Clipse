'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Icon from '@/components/Icon';
import { Score } from './MovieParts';
import Carousel from './Carousel';
import Link from 'next/link';
import scrollToListing from '@/components/scrollToListing';
import Filter from './Filter';

// Solo la cartelera utiliza estas ediciones de los carteles.
const posters = {
  'Thunderbolts_.avif': '/images/cartelera/thunderbolts.webp',
  'Lilo_Y_Stitch.webp': '/images/cartelera/lilo-y-stitch.webp',
  '1749245827377_R.jpg': '/images/cartelera/mision-imposible.webp',
};

const Movies = ({ movies }) => {
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (window.location.hash !== '#cartelera') return;
    const frame = requestAnimationFrame(scrollToListing);
    return () => cancelAnimationFrame(frame);
  }, []);

  const [filters, setFilters] = useState({
    genre: 'Todos',
    year: '',
    rating: '',
    ratingScore: '',
  });

  const [filteredMovies, setFilteredMovies] = useState(movies);

  const applyFilters = () => {
    let filtered = [...movies];

    // Filtro por género
    if (filters.genre && filters.genre !== 'Todos') {
      filtered = filtered.filter((movie) => movie.genre === filters.genre);
    }

    // Filtro por año
    if (filters.year) {
      filtered = filtered.filter((movie) => movie.year === parseInt(filters.year));
    }

    // Filtro por clasificación por edad
    if (filters.rating) {
      filtered = filtered.filter((movie) => movie.age_rating === filters.rating);
    }

    // Filtro por ratingScore
    if (filters.ratingScore === 'N/A') {
      filtered = filtered.filter(
        (movie) => movie.average_rating === null || movie.average_rating === undefined,
      );
    } else if (filters.ratingScore !== '') {
      const selected = parseInt(filters.ratingScore, 10);
      if (!isNaN(selected)) {
        filtered = filtered.filter(
          (movie) =>
            movie.average_rating !== null &&
            movie.average_rating !== undefined &&
            movie.average_rating >= selected &&
            movie.average_rating < selected + 1,
        );
      }
    }

    setFilteredMovies(filtered);
  };

  useEffect(() => {
    applyFilters();
  }, [filters]);

  const count = [filters.genre !== 'Todos', filters.year, filters.rating, filters.ratingScore].filter(
    Boolean,
  ).length;
  return (
    <>
      <Carousel movies={movies} />
      <section className="wrap listing" id="cartelera" tabIndex={-1}>
        <div className="bar">
          <h1 className="section-title">En cartelera</h1>
          <button
            className="btn glass compact"
            aria-expanded={showFilters}
            aria-controls="filters"
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <Icon name={showFilters ? 'close' : 'filter'} size={18} />
            Filtros {count > 0 && <span>({count})</span>}
          </button>
        </div>
        <Filter
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          filters={filters}
          setFilters={setFilters}
          onApply={applyFilters}
        />
        <div className="lineup" aria-live="polite">
          {filteredMovies.map((movie) => (
            <Link className="film" key={movie.movie_id} href={'/movies/' + movie.movie_id}>
              <div className="cover">
                <Image
                  src={posters[movie.poster] ?? '/images/' + movie.poster}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 45vw, (max-width: 960px) 30vw, (max-width: 1640px) 18vw, 280px"
                />
              </div>
              <div className="film-caption">
                <h2>{movie.title}</h2>
                <Score value={movie.average_rating} />
              </div>
              <p>
                {movie.genre} <span>·</span> {movie.year}
              </p>
            </Link>
          ))}
        </div>
        {!filteredMovies.length && (
          <p className="empty" role="status">
            {movies.length
              ? 'Ninguna película coincide con los filtros seleccionados.'
              : 'No hay películas en cartelera.'}
          </p>
        )}
      </section>
    </>
  );
};

export default Movies;
