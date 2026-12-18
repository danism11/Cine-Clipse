import sharp from "sharp";
import { field, cents, id } from "./validation.mjs";

export function trailerUrl(value) {
  const url = new URL(field(value, 2048));
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port)
    throw new Error("URL inválida");
  let video;
  if (url.hostname === "youtu.be") video = url.pathname.slice(1);
  if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
    video = url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/embed\/([^/]+)$/)?.[1];
  }
  if (!video || !/^[a-zA-Z0-9_-]{11}$/.test(video)) throw new Error("Tráiler inválido");
  return "https://www.youtube.com/embed/" + video;
}

export function movieFields(data) {
  const release = field(data.release_date, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(release) || new Date(release).toISOString().slice(0,10) !== release ||
      id(data.duration) > 1440 || ![0,1].includes(data.status))
    throw new Error("Ficha inválida");
  return [field(data.title, 50), field(data.description, 10000), id(data.duration), release,
    field(data.country, 30), field(data.age_rating, 25), field(data.genre, 30),
    trailerUrl(data.trailer_url), (cents(data.price)/100).toFixed(2)];
}

export async function encodePoster(file) {
  if (!(file instanceof Blob) || !file.size || file.size > 5 * 1024 * 1024)
    throw new Error("Tamaño inválido");
  const input = sharp(Buffer.from(await file.arrayBuffer()), {
    failOn: "warning", limitInputPixels: 20000000
  });
  const meta = await input.metadata();
  if (!["jpeg", "png", "webp"].includes(meta.format) || (meta.pages ?? 1) !== 1 ||
      meta.width > 8192 || meta.height > 8192)
    throw new Error("Imagen inválida");
  return input.rotate().resize(2000, 3000, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 91 }).toBuffer();
}
