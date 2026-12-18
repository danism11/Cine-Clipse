// Solo fragmentos constantes. Todos los datos siguen viajando como parámetros.
const engine = process.env.DB_ENGINE?.trim().toLowerCase() || "mysql";
if (!["mysql", "mariadb", "postgres", "postgresql"].includes(engine))
  throw new Error("DB_ENGINE debe ser mysql, mariadb o postgresql");

export const postgres = engine === "postgres" || engine === "postgresql";
export const accounts = postgres ? "app_user" : "user";
export const releaseYear = postgres ? "EXTRACT(YEAR FROM m.release_date)::integer" : "YEAR(m.release_date)";
export const scheduleConflict = postgres
  ? `SELECT s.date_hour FROM schedule s JOIN movie m ON s.movie_id=m.movie_id
     WHERE s.room_id=? AND s.date_hour < CAST(? AS timestamp) + ?::integer * INTERVAL '1 minute'
     AND s.date_hour + m.duration * INTERVAL '1 minute' > ? FOR UPDATE`
  : `SELECT s.date_hour FROM schedule s JOIN movie m ON s.movie_id=m.movie_id
     WHERE s.room_id=? AND s.date_hour < DATE_ADD(?, INTERVAL ? MINUTE)
     AND DATE_ADD(s.date_hour, INTERVAL m.duration MINUTE) > ? FOR UPDATE`;

const required = "('movie','schedule','seat','schedule_seat','bill','bill_detail')";
export const storageCheck = postgres
  ? `SELECT COUNT(*) AS n FROM pg_catalog.pg_class
     WHERE relkind='r' AND relpersistence='p' AND pg_catalog.pg_table_is_visible(oid)
     AND relname IN ${required}`
  : `SELECT COUNT(*) AS n FROM information_schema.tables
     WHERE table_schema=DATABASE() AND ENGINE='InnoDB' AND table_name IN ${required}`;
