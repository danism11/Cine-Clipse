import { protectPage } from "@/lib/access";
import { query } from '@/lib/db';
import Schedules from './Schedules';

const page = async () => {
  await protectPage(true);
  const schedules = await query(`
    SELECT 
      s.movie_id,
      s.room_id,
      s.date_hour,
      m.title AS movie_title,
      m.release_date,
      m.poster,
      m.duration,
      r.number AS room_number,
      r.capacity
    FROM schedule s
    JOIN movie m ON s.movie_id = m.movie_id
    JOIN room r ON s.room_id = r.room_id
    WHERE s.date_hour >= NOW()
    ORDER BY s.date_hour ASC
  `);

  return (
    <>
        <Schedules schedules={schedules} />
    </>
  );
};

export default page;
