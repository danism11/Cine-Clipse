import { NextResponse } from "next/server";

// Todas las mutaciones de la aplicación proceden de su propio navegador.
export function middleware(request) {
  if (request.method !== "POST") return NextResponse.next();
  const expected = new URL(process.env.NEXTAUTH_URL || request.url).origin;
  if (request.headers.get("origin") !== expected ||
      request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Solicitud no permitida" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.next();
}
