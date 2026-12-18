import { accounts } from "@/lib/sql.mjs";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { transaction } from "@/lib/db";
import { emailAddress, field, passwordValid } from "@/lib/validation.mjs";
import { allowAttempt } from "@/lib/limits.mjs";

const fail = (status, error) => NextResponse.json({ error }, { status });

import { boundedBody } from "@/lib/request-body.mjs";

export async function POST(req) {
  const origin = req.headers.get("origin");
  const expected = new URL(process.env.NEXTAUTH_URL || req.url).origin;
  if (origin !== expected || !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") ?? ""))
    return fail(403, "Solicitud no permitida");
  let name, surnames, email, password;
  try {
    const body = JSON.parse((await boundedBody(req, 8192)).toString("utf8"));
    name = field(body.name, 50);
    surnames = field(body.surnames, 100);
    email = emailAddress(body.email);
    password = body.password;
    if (!passwordValid(password, 8) || password !== body.confirmPassword)
      return fail(400, "Las contraseñas deben coincidir y tener al menos 8 caracteres y hasta 72 bytes.");
  } catch {
    return fail(400, "Comprueba los datos del registro.");
  }
  if (!allowAttempt("register", email)) return fail(429, "Espera antes de volver a intentarlo.");
  try {
    const hash = await bcrypt.hash(password, 10);
    await transaction(async q => {
      // Tomar los bloqueos en el mismo orden para altas simultáneas.
      const [role] = await q("SELECT name FROM rol WHERE rol_id=1 FOR UPDATE");
      if (role?.name?.trim().toLowerCase() !== "cliente") throw new Error("Rol inválido");
      const existing = await q(`SELECT user_id FROM ${accounts} WHERE email=? FOR UPDATE`, [email]);
      if (existing.length) return;
      await q(
        `INSERT INTO ${accounts} (name, surnames, email, password, rol_id) VALUES (?, ?, ?, ?, 1)`,
        [name, surnames, email, hash]
      );
    });
    return NextResponse.json({ message: "Solicitud procesada. Puedes iniciar sesión." }, { status: 201 });
  } catch {
    return fail(503, "No se pudo completar el registro.");
  }
}
