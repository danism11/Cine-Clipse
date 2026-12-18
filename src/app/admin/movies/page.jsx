import { releaseYear } from "@/lib/sql.mjs";
import { protectPage } from "@/lib/access";
import AdminMovies from './AdminMovies'
import { query } from '@/lib/db';
export const dynamic = 'force-dynamic';

const page = async () => {
  await protectPage(true);

  const movies = await query(`
    SELECT 
      m.movie_id,
      m.title,
      m.poster AS image,
      m.status,
      ${releaseYear} AS year,
      ROUND(AVG(c.rating), 1) AS rating
    FROM movie m
    LEFT JOIN comment c ON m.movie_id = c.movie_id AND c.status = 1
    GROUP BY m.movie_id, m.title, m.poster, m.release_date
    ORDER BY m.release_date DESC
  `);
  return (
    <>
      <AdminMovies movies={movies} />
    </>
  )
}

export default page
