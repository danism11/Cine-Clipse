import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";

// NextAuth comprueba identidad y rol contra MySQL en cada lectura de sesión.
async function currentUser() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ? session.user : null;
}

export async function getAuthenticatedUser() {
  const user = await currentUser();
  if (!user) throw new Error("Sesión no válida");
  return user;
}

export async function ensureAdmin() {
  const user = await getAuthenticatedUser();
  if (user.role !== "administrador") throw new Error("Acceso denegado");
  return user;
}

export async function protectPage(admin = false) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (admin && user.role !== "administrador") redirect("/");
}
