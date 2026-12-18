"use server";

import { accounts } from "@/lib/sql.mjs";
import { query } from "@/lib/db";

import { getAuthenticatedUser } from "@/lib/access";
import { id } from "@/lib/validation.mjs";

export const getBillsByUserId = async () => {
  try {
    const { id: userId } = await getAuthenticatedUser();
    const bills = await query(
      `
      SELECT 
        b.bill_id,
        b.bill_date,
        b.ticket_price,
        b.quantity,
        b.movie_id,
        b.room_id,
        b.date_hour,
        m.title AS movie_title,
        r.number AS room_number,
        u.name AS user_name,
        u.surnames AS user_surname,
        u.email AS user_email
      FROM bill b
      JOIN movie m ON b.movie_id = m.movie_id
      JOIN room r ON b.room_id = r.room_id
      JOIN ${accounts} u ON b.user_id = u.user_id
      WHERE b.user_id = ?
      ORDER BY b.bill_date DESC
      `,
      [userId]
    );

    return bills;
  } catch {
    return [];
  }
};


export const getSeatsByBillId = async (billId) => {
  try {
    const user = await getAuthenticatedUser();
    const seats = await query(
      `
      SELECT 
        s.seat_row,
        s.seat_number
      FROM bill_detail bd
      JOIN seat s ON bd.seat_id = s.seat_id
      JOIN bill b ON b.bill_id = bd.bill_id
      WHERE bd.bill_id = ? AND b.user_id = ?
      `,
      [id(billId), user.id]
    );

    return seats;
  } catch {
    return [];
  }
};
