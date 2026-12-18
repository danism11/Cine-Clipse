import { createHash } from "node:crypto";

// Presupuesto por proceso. El perímetro debe limitar por IP real de origen.
const attempts = new Map();
export function allowAttempt(kind, email, now = Date.now()) {
  const minute = Math.floor(now / 60000);
  const digest = createHash("sha256").update(email).digest("hex");
  for (const [k,v] of attempts) if (now >= v.until) attempts.delete(k);
  const global = kind + minute;
  const key = kind + ":" + digest;
  const total = attempts.get(global) ?? { count: 0, until: (minute+1)*60000 };
  const entry = attempts.get(key) ?? { count: 0, until: now + 600000 };
  if (total.count >= (kind === "login" ? 120 : 30) || entry.count >= (kind === "login" ? 10 : 4)) return false;
  total.count++;
  entry.count++;
  attempts.set(global, total);
  attempts.set(key, entry);
  return true;
}


const operations = new Map();

// Presupuesto por cuenta para las mutaciones, separado de login y registro.
export function allowMutation(kind, userId, now = Date.now()) {
  const limits = { reservation: 12, review: 10, poster: 12 };
  const max = limits[kind];
  if (!Number.isInteger(max)) return false;
  const key = kind + ":" + userId;
  let entry = operations.get(key);
  if (!entry || entry.until <= now) {
    if (operations.size >= 4096) {
      for (const [k,v] of operations) if (v.until <= now) operations.delete(k);
      if (operations.size >= 4096) return false;
    }
    entry = { count: 0, until: now + 60000 };
    operations.set(key, entry);
  }
  if (entry.count >= max) return false;
  entry.count++;
  return true;
}
