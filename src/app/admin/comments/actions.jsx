'use server';

import { query } from '@/lib/db';
import { ensureAdmin } from "@/lib/access";
import { id } from "@/lib/validation.mjs";

export async function updateCommentStatus(userId, movieId, status) {
  try {
    await ensureAdmin();
    if (![1, 2].includes(status)) throw new Error("Estado incorrecto");

    await query(
      `UPDATE comment SET status = ? WHERE user_id = ? AND movie_id = ?`,
      [status, id(userId), id(movieId)]
    );
    return { success: true };
  } catch {
    return { success: false, error: "No se pudo completar la operación." };
  }
}


export async function deleteComment(userId, movieId) {
  try {
    await ensureAdmin();
    
    await query(
      `DELETE FROM comment WHERE user_id = ? AND movie_id = ?`,
      [id(userId), id(movieId)]
    );
    return { success: true };
  } catch {
    return { success: false, error: "No se pudo completar la operación." };
  }
}
