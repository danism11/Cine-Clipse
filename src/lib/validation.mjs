export function id(value) {
  if (typeof value === "string" && /^[1-9]\d{0,14}$/.test(value)) value = Number(value);
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error("Identificador inválido");
  return value;
}

export function field(value, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max || value.includes("\0"))
    throw new Error("Campo inválido");
  return value.trim();
}

export function emailAddress(value) {
  const email = field(value, 150).toLowerCase();
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) throw new Error("Correo inválido");
  return email;
}

export function passwordValid(value, min = 1) {
  return typeof value === "string" && value.length >= min && Buffer.byteLength(value) <= 72 && !value.includes("\0");
}

export function cents(value) {
  if (!["string", "number"].includes(typeof value) || !/^\d{1,3}(\.\d{1,2})?$/.test(String(value)) || Number(value) <= 0)
    throw new Error("Importe inválido");
  return Math.round(Number(value) * 100);
}

export function dateTime(value) {
  if (value instanceof Date && Number.isFinite(value.getTime())) return value;
  if (typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)
      && new Date(value).toISOString() === value) return new Date(value);
  throw new Error("Fecha inválida");
}
