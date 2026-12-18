"use server";

import { scheduleConflict } from "@/lib/sql.mjs";
import { transaction } from "@/lib/db";
import { ensureAdmin } from "@/lib/access";
import { id, field } from "@/lib/validation.mjs";

export async function createSchedule(movieId, roomId, dateHour) {
  try {
    await ensureAdmin();
    const movie = id(movieId);
    const room = id(roomId);
    const start = field(dateHour, 16);
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(start) ||
        new Date(start + ":00Z").toISOString().slice(0,16) !== start) throw new Error("Fecha inválida");
    const time = start.replace("T", " ") + ":00";
    return await transaction(async q => {
      const [hall] = await q("SELECT room_id FROM room WHERE room_id=? FOR UPDATE", [room]);
      const [film] = await q("SELECT duration FROM movie WHERE movie_id=? AND status=1 AND ? >= NOW() FOR UPDATE", [movie, time]);
      if (!hall || !film) return { success: false, error: "Comprueba la sala, la película y la fecha." };
      const conflicts = await q(scheduleConflict,
        [room, time, id(film.duration), time]);
      if (conflicts.length) return { success: false, error: "El horario se solapa con otro en esta sala." };
      await q("INSERT INTO schedule (movie_id, room_id, date_hour) VALUES (?, ?, ?)", [movie, room, time]);
      return { success: true };
    });
  } catch {
    return { success: false, error: "No se pudo crear el horario." };
  }
}
