import mysql from "mysql2/promise";
import { runTransaction } from "./transaction.mjs";

import { connectionOptions } from "./connection.mjs";
import { postgres } from "./sql.mjs";
import { postgresPool } from "./postgres.mjs";

const options = connectionOptions(process.env.NODE_ENV);
const pool = postgres ? postgresPool(options) : mysql.createPool({
  ...options,
  connectionLimit: 5,
  queueLimit: 40,
  connectTimeout: 8000,
  multipleStatements: false,
});

async function execute(connection, sql, values = []) {
  if (!Array.isArray(values) || !values.every(v => v === null || typeof v === "string" ||
      Number.isFinite(v) || (v instanceof Date && Number.isFinite(v.getTime())))) {
    throw new Error("Parámetros inválidos");
  }
  const [results] = await connection.execute(sql, values);
  return results;
}

async function safe(operation) {
  try {
    return await operation();
  } catch (error) {
    const ref = crypto.randomUUID();
    const category = ["ER_DUP_ENTRY", "ER_LOCK_DEADLOCK", "HANDSHAKE_SSL_ERROR", "ETIMEDOUT"].includes(error.code)
      ? error.code : "DB_OPERATION";
    console.error(category, ref);
    throw new Error("Operación no disponible. Referencia " + ref);
  }
}

export function query(sql, values) {
  return safe(() => execute(pool, sql, values));
}

export function transaction(work) {
  return safe(async () => runTransaction(await pool.getConnection(), execute, work));
}
