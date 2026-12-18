'use server';

import { accounts, releaseYear, storageCheck } from "@/lib/sql.mjs";
import { query, transaction } from '@/lib/db';
import { getAuthenticatedUser } from '@/lib/access';
import { id, dateTime, field } from '@/lib/validation.mjs';
import { trailerUrl } from '@/lib/media.mjs';
import { allowMutation } from '@/lib/limits.mjs';
import { bookTickets } from '@/lib/booking.mjs';

export async function getMovieById(movieId) {
  try {
    const movieRows = await query(
      `SELECT 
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
       LEFT JOIN comment c 
         ON m.movie_id = c.movie_id AND c.status = 1
       WHERE m.movie_id = ? AND m.status = 1
       GROUP BY 
         m.movie_id, m.title, m.description, m.duration, m.release_date, m.country, m.age_rating, m.genre, m.poster, m.trailer_url`,
      [id(movieId)]
    );

    const movie = movieRows[0];
    if (!movie) return null;
    try {
      movie.trailer_url = trailerUrl(movie.trailer_url);
    } catch {
      movie.trailer_url = null;
    }
    return movie;
  } catch {
    return null;
  }
}

export async function getCommentsByMovieId(movieId) {
  try {
    const commentRows = await query(
      `SELECT 
     c.user_id,
     u.name AS user_name,
     c.message,
     c.rating,
     c.spoiler
   FROM comment c
   JOIN ${accounts} u ON c.user_id = u.user_id
   WHERE c.status = 1 AND c.movie_id = ?`,
      [id(movieId)]
    );


    return commentRows ?? [];
  } catch {
    return [];
  }
}


export async function addComment(input) {
  try {
    const user = await getAuthenticatedUser();
    if (!allowMutation("review", user.id)) return { success: false, error: "Espera antes de enviar otra reseña." };
    const movie = id(input.movieId);
    const message = field(input.message, 2000);
    const rating = id(input.rating);
    if (rating > 5 || typeof input.spoiler !== "boolean") throw new Error("Reseña inválida");
    return await transaction(async q => {
      const [active] = await q("SELECT movie_id FROM movie WHERE movie_id=? AND status=1 FOR UPDATE", [movie]);
      if (!active) return { success: false, error: "Película no disponible." };
      const existing = await q("SELECT user_id FROM comment WHERE user_id=? AND movie_id=?", [user.id, movie]);
      if (existing.length) return { success: false, error: "Ya has escrito una reseña para esta película" };
      await q(`INSERT INTO comment (user_id, movie_id, message, rating, status, spoiler)
        VALUES (?, ?, ?, ?, 0, ?)`, [user.id, movie, message, rating, Number(input.spoiler)]);
      return { success: true, message: "Tu comentario será evaluado por un administrador para su publicación." };
    });
  } catch {
    return { success: false, error: "Revisa tu sesión y la reseña (máximo 2000 caracteres)." };
  }
}

export async function deleteCommentById(movieId, author) {
  try {
    const user = await getAuthenticatedUser();
    if (user.role !== "administrador" && id(user.id) !== id(author)) throw new Error("Acceso denegado");
    const result = await query("DELETE FROM comment WHERE user_id=? AND movie_id=?", [id(author), id(movieId)]);
    if (!result.affectedRows) throw new Error("No disponible");
    return { success: true, message: "Comentario eliminado correctamente." };
  } catch {
    return { success: false, error: "No se pudo eliminar el comentario." };
  }
}

export async function getSchedulesByMovie(movieId) {
  await getAuthenticatedUser();
  const rows = await query(`
    SELECT 
      s.room_id,
      CAST(s.date_hour AS DATE) AS date,
      CAST(s.date_hour AS TIME) AS time,
      s.date_hour,
      m.price as price,
      m.title AS title
    FROM schedule s
    JOIN movie m ON s.movie_id = m.movie_id
    WHERE s.movie_id = ? AND m.status = 1
      AND s.date_hour >= NOW()
    ORDER BY s.date_hour ASC
  `, [id(movieId)]);

  return rows;
}



export async function getSeatsWithStatus(movieId, roomId, when) {
  await getAuthenticatedUser();
  const key = [id(movieId), id(roomId), dateTime(when)];
  return query(
    `SELECT s.seat_id, s.seat_row, s.seat_number,
       CASE WHEN EXISTS (
         SELECT 1 FROM bill b JOIN bill_detail d ON b.bill_id=d.bill_id
         WHERE b.movie_id=h.movie_id AND b.room_id=h.room_id
         AND b.date_hour=h.date_hour AND d.seat_id=s.seat_id
       ) THEN 1 ELSE COALESCE(ss.status, 0) END AS status
     FROM schedule h
     JOIN movie m ON m.movie_id=h.movie_id AND m.status=1
     JOIN seat s ON s.room_id=h.room_id
     LEFT JOIN schedule_seat ss ON ss.seat_id=s.seat_id
       AND ss.movie_id=h.movie_id AND ss.room_id=h.room_id AND ss.date_hour=h.date_hour
     WHERE h.movie_id=? AND h.room_id=? AND h.date_hour=? AND h.date_hour >= NOW()
     ORDER BY s.seat_row, s.seat_number`, key
  );
}


export async function confirmPayment(input) {
  try {
    const user = await getAuthenticatedUser();
    if (!allowMutation("reservation", user.id)) return { success: false, error: "Espera antes de volver a reservar." };
    const allowed = ["movieId", "roomId", "dateHour", "price", "seatIds"];
    if (!input || Object.keys(input).some(key => !allowed.includes(key)))
      return { success: false, error: "Datos de reserva no válidos." };
    return await transaction(async q => {
      const [storage] = await q(storageCheck);
      if (Number(storage.n) !== 6) throw new Error("Almacenamiento no transaccional");
      return bookTickets(q, user.id, input);
    });
  } catch {
    return { success: false, error: "No se pudo confirmar. Comprueba tus entradas, la sesión, el precio y las butacas disponibles." };
  }
}
