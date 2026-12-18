import { accounts } from "@/lib/sql.mjs";
import { protectPage } from "@/lib/access";
import Comments from './Comments';
import { query } from '@/lib/db';

const page = async () => {
  await protectPage(true);
  const comments = await query(`
    SELECT 
      c.user_id,
      c.movie_id,
      c.message,
      c.rating,
      c.status,
      c.spoiler,
      c.created_at,
      m.title AS movie_title,
      u.name,
      u.surnames
    FROM comment c
    JOIN movie m ON c.movie_id = m.movie_id
    JOIN ${accounts} u ON c.user_id = u.user_id
    ORDER BY c.created_at DESC
  `);

  return (
    <>
      <Comments comments={comments} />
    </>
  );
};

export default page;
