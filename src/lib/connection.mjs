import { postgres } from "./sql.mjs";
import { mysqlTransport } from "./mysql-tls.mjs";

export function connectionOptions(mode) {
  const { MYSQL_HOST: host, MYSQL_PORT, MYSQL_DATABASE: database, MYSQL_USER: user, MYSQL_PASSWORD: password } = process.env;
  const port = Number(MYSQL_PORT || (postgres ? 5432 : 3306));
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !database || !user)
    throw new Error("Configuración de base de datos incompleta");
  const transport = mysqlTransport(host, mode, postgres ? undefined : process.env.MYSQL_SSL_CA);
  if (!password && transport.ssl) throw new Error("Falta la contraseña de la base de datos");
  if (postgres) {
    return { host: transport.host, port, user, password, database, ssl: transport.ssl };
  }
  return { ...transport, port, user, password, database };
}
