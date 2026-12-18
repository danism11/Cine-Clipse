import { releaseYear } from "@/lib/sql.mjs";
import { connection } from "next/server";
import Movies from './movies/Movies';
import { query } from '@/lib/db';

const page = async () => {

  await connection();
  const movies = await query(
    ` SELECT
      m.movie_id,
      m.title,
      m.description,
      m.duration,
      m.release_date,
      ${releaseYear} AS year,
      m.country,
      m.age_rating,
      m.genre,
      m.poster,
      m.trailer_url,
      ROUND(AVG(c.rating), 1) AS average_rating
    FROM movie m
    LEFT JOIN comment c ON m.movie_id = c.movie_id AND c.status = 1
    WHERE m.status = 1
    GROUP BY
      m.movie_id,
      m.title,
      m.description,
      m.duration,
      m.release_date,
      m.country,
      m.age_rating,
      m.genre,
      m.poster,
      m.trailer_url;
  `
  ).catch(() => null);

  if (!movies) {
    return <p className="empty" role="alert">La cartelera no está disponible en este momento. Inténtalo más tarde.</p>;
  }

  return (
    <>
      <Movies movies={movies} />
    </>
  );
};

export default page;
