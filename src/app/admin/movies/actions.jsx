"use server";

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { query } from "@/lib/db";
import { ensureAdmin } from "@/lib/access";
import { id } from "@/lib/validation.mjs";
import { movieFields, encodePoster } from "@/lib/media.mjs";

import { allowMutation } from "@/lib/limits.mjs";

async function savePoster(file, adminId) {
  if (!allowMutation("poster", adminId)) throw new Error("Límite de imágenes");
  const bytes = await encodePoster(file);
  const name = crypto.randomUUID() + ".webp";
  await writeFile(path.join(process.cwd(), "public/images", name), bytes, { flag: "wx" });
  return name;
}

const failure = { success: false, error: "No se pudo guardar. Revisa los datos, el enlace de YouTube y el póster (JPG, PNG o WebP de hasta 5 MB)." };

export async function deleteMovie(movieId) {
  try {
    await ensureAdmin();
    await query("UPDATE movie SET status=0 WHERE movie_id=?", [id(movieId)]);
    return { success: true };
  } catch {
    return { success: false, error: "No se pudo desactivar la película." };
  }
}

export async function createMovie(data, posterFile) {
  try {
    const admin = await ensureAdmin();
    const fields = movieFields(data);
    const poster = await savePoster(posterFile, admin.id);
    await query(`INSERT INTO movie (title, description, duration, release_date, country, age_rating,
      genre, trailer_url, price, poster, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [...fields, poster]);
    return { success: true };
  } catch {
    return failure;
  }
}

export async function getMovieById(movieId) {
  try {
    await ensureAdmin();
    const [movie] = await query(`SELECT movie_id, title, description, duration, release_date, country,
      age_rating, genre, trailer_url, price, poster, status FROM movie WHERE movie_id=?`, [id(movieId)]);
    return movie ?? null;
  } catch {
    return null;
  }
}

export async function updateMovie(movieId, data, posterFile) {
  try {
    const admin = await ensureAdmin();
    const key = id(movieId);
    const fields = movieFields(data);
    const poster = posterFile ? await savePoster(posterFile, admin.id) : null;
    await query(`UPDATE movie SET title=?, description=?, duration=?, release_date=?, country=?,
      age_rating=?, genre=?, trailer_url=?, price=?, poster=COALESCE(?, poster), status=?
      WHERE movie_id=?`, [...fields, poster, data.status, key]);
    return { success: true };
  } catch {
    return failure;
  }
}
