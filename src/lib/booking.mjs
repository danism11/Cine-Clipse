import { id, cents, dateTime } from "./validation.mjs";
import { postgres } from "./sql.mjs";

export async function bookTickets(q, owner, input) {
  const key = [id(input.movieId), id(input.roomId), dateTime(input.dateHour)];
  const user = id(owner);
  const quote = cents(input.price);
  if (!Array.isArray(input.seatIds) || !input.seatIds.length || input.seatIds.length > 127)
    throw new Error("Selección inválida");
  const ids = Array.from(input.seatIds, id).sort((a,b) => a-b);
  if (new Set(ids).size !== ids.length) throw new Error("Butacas repetidas");

  // Serializa las confirmaciones incluso si aún no existen filas en schedule_seat.
  const [show] = await q(`SELECT m.price FROM schedule s JOIN movie m ON m.movie_id=s.movie_id
    WHERE s.movie_id=? AND s.room_id=? AND s.date_hour=? AND m.status=1
    AND s.date_hour >= NOW() FOR UPDATE`, key);
  if (!show || cents(show.price) !== quote) throw new Error("Sesión o tarifa no disponible");

  const marks = ids.map(() => "?").join(",");
  const seats = await q(`SELECT seat_id FROM seat WHERE room_id=? AND seat_id IN (${marks}) FOR UPDATE`, [key[1], ...ids]);
  if (seats.length !== ids.length) throw new Error("Sala incorrecta");
  const inventory = await q(`SELECT seat_id, status FROM schedule_seat
    WHERE movie_id=? AND room_id=? AND date_hour=? AND seat_id IN (${marks}) FOR UPDATE`, [...key, ...ids]);
  if (inventory.some(row => row.status !== 0)) throw new Error("Butaca ocupada");
  const sold = await q(`SELECT d.seat_id FROM bill b JOIN bill_detail d ON d.bill_id=b.bill_id
    WHERE b.movie_id=? AND b.room_id=? AND b.date_hour=? AND d.seat_id IN (${marks}) FOR UPDATE`, [...key, ...ids]);
  if (sold.length) throw new Error("Butaca ya facturada");

  const { insertId } = await q(`INSERT INTO bill (ticket_price, quantity, user_id, movie_id, room_id, date_hour)
    VALUES (?, ?, ?, ?, ?, ?) ${postgres ? "RETURNING bill_id" : ""}`, [show.price, ids.length, user, ...key]);
  const existing = new Set(inventory.map(row => Number(row.seat_id)));
  for (const seat of ids) {
    const result = existing.has(seat)
      ? await q(`UPDATE schedule_seat SET status=1 WHERE movie_id=? AND room_id=? AND date_hour=? AND seat_id=? AND status=0`, [...key, seat])
      : await q(`INSERT INTO schedule_seat (movie_id, room_id, date_hour, seat_id, status) VALUES (?, ?, ?, ?, 1)`, [...key, seat]);
    if (result.affectedRows !== 1) throw new Error("Butaca no disponible");
    await q("INSERT INTO bill_detail (bill_id, seat_id) VALUES (?, ?)", [id(insertId), seat]);
  }
  return { success: true };
}
