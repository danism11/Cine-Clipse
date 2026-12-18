import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import pg from "pg";
import { connectionOptions } from "../src/lib/connection.mjs";
import { postgres, accounts } from "../src/lib/sql.mjs";
import { emailAddress, passwordValid } from "../src/lib/validation.mjs";

async function credentials() {
  const { stdin, stdout } = process;
  if (!stdin.isTTY || !stdout.isTTY) throw new Error("Terminal requerida");
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) stdout.write(chunk);
      done();
    }
  });
  const reader = createInterface({ input: stdin, output, terminal: true, historySize: 0 });
  reader.once("SIGINT", () => reader.close());
  try {
    const email = emailAddress(await reader.question("Correo nuevo: "));
    hidden = true;
    stdout.write("Contraseña (mínimo 12 caracteres, máximo 72 bytes): ");
    const password = await reader.question("");
    stdout.write("\nRepite la contraseña: ");
    const repeat = await reader.question("");
    if (!passwordValid(password, 12) || password !== repeat || !password.trim()) {
      console.error("\nComprueba la longitud y la confirmación de la contraseña.");
      return;
    }
    return { email, hash: await bcrypt.hash(password, 12) };
  } finally {
    reader.close();
    stdout.write("\n");
  }
}

async function main() {
  const { NODE_ENV, MYSQL_HOST } = process.env;
  if ((NODE_ENV && NODE_ENV !== "development") || !["localhost", "127.0.0.1"].includes(MYSQL_HOST)) {
    console.error("Solo se admite desarrollo local con localhost o 127.0.0.1.");
    process.exitCode = 1;
    return;
  }
  const options = connectionOptions("development");
  const user = await credentials();
  if (!user) {
    process.exitCode = 1;
    return;
  }

  // Un único INSERT. La restricción UNIQUE impide reemplazar o ascender cuentas.
  const markers = postgres ? "$1, $2" : "?, ?";
  const sql = `INSERT INTO ${accounts} (name, surnames, email, password, rol_id)
    SELECT 'Admin', 'Local', ${markers}, rol_id FROM rol
    WHERE rol_id = 2 AND LOWER(TRIM(name)) = 'administrador'`;
  const values = [user.email, user.hash];
  let client;
  try {
    if (postgres) {
      client = new pg.Client({ ...options, connectionTimeoutMillis: 8000 });
      await client.connect();
      if ((await client.query(sql, values)).rowCount !== 1) throw new Error("Rol inválido");
    } else {
      client = await mysql.createConnection({ ...options, connectTimeout: 8000, multipleStatements: false });
      const [result] = await client.execute(sql, values);
      if (result.affectedRows !== 1) throw new Error("Rol inválido");
    }
    console.log("Administrador local creado. Ya puedes iniciar sesión en /login.");
  } finally {
    await client?.end();
  }
}

main().catch(error => {
  const duplicate = ["ER_DUP_ENTRY", "23505"].includes(error.code);
  console.error(duplicate ? "Ese correo ya existe. Usa otro correo." :
    "No se pudo crear el administrador. Revisa la terminal, el correo, la conexión y el esquema local.");
  process.exitCode = 1;
});
