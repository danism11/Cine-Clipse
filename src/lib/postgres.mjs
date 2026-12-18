import pg from "pg";

export function postgresPool(options) {
  const pool = new pg.Pool({ ...options, max: 5, connectionTimeoutMillis: 8000 });
  pool.on("error", () => console.error("PG_IDLE_CONNECTION", crypto.randomUUID()));

  async function getConnection() {
    if (pool.waitingCount >= 40) throw new Error("Demasiadas conexiones pendientes");
    const client = await pool.connect();
    return {
      async execute(sql, values) {
        // Las consultas estáticas de la aplicación solo usan ? como marcador.
        let index = 0;
        const text = sql.replace(/\?/g, () => "$" + (++index));
        if (index !== values.length) throw new Error("Parámetros SQL inválidos");
        const result = await client.query({ text, values, queryMode: "extended" });
        return [result.command === "SELECT" ? result.rows : {
          affectedRows: result.rowCount, insertId: result.rows[0]?.bill_id
        }];
      },
      beginTransaction: () => client.query("BEGIN ISOLATION LEVEL READ COMMITTED"),
      commit: () => client.query("COMMIT"),
      rollback: () => client.query("ROLLBACK"),
      destroy: () => client.release(true),
      release: () => client.release()
    };
  }

  return {
    getConnection,
    async execute(sql, values) {
      const connection = await getConnection();
      try {
        return await connection.execute(sql, values);
      } finally {
        connection.release();
      }
    },
    end: () => pool.end()
  };
}
