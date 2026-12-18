'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { getMovieById } from '../actions';
import Comments from './Comments';
import Image from 'next/image';
import Icon from '@/components/Icon';
import { scenes, MovieFacts, ReserveButton } from '../MovieParts';

const MovieDetail = () => {
  const { movieId } = useParams();

  const [movie, setMovie] = useState(undefined);
  const [revealed, setRevealed] = React.useState(new Set());

  useEffect(() => {
    async function fetchMovie() {
      const movieData = await getMovieById(movieId);
      setMovie(movieData);
    }
    fetchMovie();
  }, [movieId]);

  const handleReveal = (index) => {
    setRevealed((prev) => new Set(prev).add(index));
  };

  if (movie === undefined)
    return (
      <div role="status" className="loader">
        Cargando película…
      </div>
    );
  if (!movie)
    return (
      <p className="empty" role="status">
        Película no encontrada.
      </p>
    );
  const poster = '/images/' + movie.poster;
  const trailer = movie.trailer_url?.trim();
  return (
    <article>
      <div className="movie-backdrop">
        <Image
          className="still"
          src={scenes[movie.poster] || poster}
          sizes="100vw"
          fill
          alt=""
          priority
        />
      </div>
      <div className="wrap detail">
        <div className="cover">
          <Image
            src={poster}
            sizes="(max-width: 700px) 34vw, 320px"
            fill
            alt={'Póster de ' + movie.title}
            priority
          />
        </div>
        <header>
          <span className="kicker">En cartelera</span>
          <h1 className="feature-title">{movie.title}</h1>
          <MovieFacts movie={movie} />
        </header>
        <div className="synopsis">
          <div className="actions">
            <ReserveButton movieId={movieId} movie={movie} />
            {/^https?:\/\//i.test(trailer) && (
              <a
                className="btn glass"
                href={trailer.replace('youtube.com/embed/', 'youtube.com/watch?v=')}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir tráiler en una pestaña nueva"
              >
                Tráiler <Icon name="external" size={17} />
              </a>
            )}
          </div>
          <h2>Sinopsis</h2>
          <p>{movie.description}</p>
          <dl>
            <div>
              <dt>País</dt>
              <dd>{movie.country}</dd>
            </div>
            <div>
              <dt>Estreno</dt>
              <dd>
                {new Date(movie.release_date).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </dd>
            </div>
          </dl>
        </div>
        <section className="reviews">
          <h2 className="section-title">Comentarios</h2>
          <Comments movieId={movieId} revealed={revealed} onReveal={handleReveal} />
        </section>
      </div>
    </article>
  );
};
export default MovieDetail;
