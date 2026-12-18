import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { X509Certificate } from "node:crypto";
import { isIP } from "node:net";

export function trustFile(host, home = homedir()) {
  // mysql2 omite la comprobación DNS para IP. El host también forma parte de una ruta.
  if (typeof host !== "string" || isIP(host) || host.length > 253 ||
      !host.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) {
    throw new Error("Se requiere el nombre DNS verificado de MySQL");
  }
  return join(home, ".cine-clipse", "mysql", `ca-${host.toLowerCase()}.pem`);
}

function validateCA(pem) {
  const cert = new X509Certificate(pem);
  if (!cert.ca || Date.now() < Date.parse(cert.validFrom) || Date.now() >= Date.parse(cert.validTo) ||
      pem.replace(/\s/g, "") !== cert.toString().replace(/\s/g, "")) {
    throw new Error("Se requiere una única CA de MySQL válida en formato PEM");
  }
  return cert.toString();
}

export function mysqlTransport(host, mode, configuredCA) {
  if (mode === "development" && (host === "localhost" || host === "127.0.0.1")) {
    // Fijar el destino a loopback evita depender de cómo se resuelva localhost.
    // caching_sha2_password solicita la clave RSA en el primer acceso sin TLS.
    return { host: "127.0.0.1", ssl: false, allowPublicKeyRetrieval: true };
  }
  return { host, ssl: mysqlTls(host, undefined, configuredCA) };
}

export function mysqlTls(host, home, configuredCA) {
  const options = { rejectUnauthorized: true, verifyIdentity: true, minVersion: "TLSv1.2" };
  const file = trustFile(host, home);
  if (configuredCA?.trim()) {
    // Los paneles de despliegue pueden conservar los saltos de línea como texto.
    const pem = configuredCA.trim().replace(/\\r\\n|\\n/g, "\n");
    try {
      return { ...options, ca: validateCA(pem) };
    } catch {
      throw new Error("MYSQL_SSL_CA debe contener un único certificado CA válido en formato PEM");
    }
  }
  let pem;
  try {
    pem = readFileSync(file, "utf8");
  } catch (error) {
    // Solo la ausencia de configuración usa las raíces predeterminadas de Node.
    if (error.code === "ENOENT") return options;
    throw error;
  }
  return { ...options, ca: validateCA(pem) };
}
