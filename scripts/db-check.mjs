import mysql from "mysql2/promise";
import pg from "pg";
import { postgres } from "../src/lib/sql.mjs";
import { connectionOptions } from "../src/lib/connection.mjs";

let client;
try {
  const mode = process.env.NODE_ENV ?? (process.argv.includes("--dev") ? "development" : "production");
  const options = connectionOptions(mode);
  let socket;
  if (postgres) {
    client = new pg.Client({ ...options, connectionTimeoutMillis: 10000 });
    await client.connect();
    socket = client.connection.stream;
  } else {
    client = await mysql.createConnection({ ...options, connectTimeout: 10000, multipleStatements: false });
    socket = client.connection.stream;
  }
  await client.query("SELECT 1");
  if (options.ssl) {
    if (!socket.authorized || !socket.encrypted) throw new Error("TLS requerido");
    console.log("Conexión verificada", socket.getProtocol());
  } else {
    if (socket.remoteAddress !== "127.0.0.1") throw new Error("Conexión local inesperada");
    console.log("Conexión de desarrollo verificada en 127.0.0.1");
  }
} catch (error) {
  console.error("No se pudo verificar la conexión. Revisa .env.local y el modo de conexión.", error.code || "");
  process.exitCode = 1;
} finally {
  if (client) await client.end();
}
