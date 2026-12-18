import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

// npm ci elimina node_modules. Limitarlo al primer arranque de una copia limpia.
if (!existsSync("node_modules")) {
  console.log("Primer arranque: instalando las dependencias de package-lock.json…");
  execFileSync(process.execPath, [process.env.npm_execpath, "ci", "--no-fund"], { stdio: "inherit" });
}
