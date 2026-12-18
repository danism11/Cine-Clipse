import { protectPage } from "@/lib/access";
import { query } from '@/lib/db';
import Create from './Create';

const page = async () => {
  await protectPage(true);
  const movies = await query(`
    SELECT movie_id, title FROM movie WHERE status = 1 ORDER BY title ASC
  `);

  const rooms = await query(`
    SELECT room_id, number FROM room ORDER BY number ASC
  `);

  return (
    <>
      <Create movies={movies} rooms={rooms} />
    </>
  );
};

export default page;
