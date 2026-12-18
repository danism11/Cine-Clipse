export async function runTransaction(connection, execute, work) {
  let reusable = true;
  try {
    await connection.beginTransaction();
    const result = await work((sql, values) => execute(connection, sql, values));
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      reusable = false;
      connection.destroy();
    }
    throw error;
  } finally {
    if (reusable) connection.release();
  }
}
