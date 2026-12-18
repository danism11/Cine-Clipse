import NextAuth from "next-auth";
import { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";
import { boundedBody } from "@/lib/request-body.mjs";

const handler = NextAuth(authOptions);
export { handler as GET };

export async function POST(request, context) {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!["application/x-www-form-urlencoded", "application/json"].includes(type))
    return new Response(null, { status: 415 });
  let body;
  try {
    body = await boundedBody(request, 16384);
    if (type === "application/json") {
      const value = JSON.parse(body.toString("utf8"));
      if (!value || Array.isArray(value) || typeof value !== "object") throw new Error();
    }
  } catch (error) {
    return new Response(null, { status: error instanceof RangeError ? 413 : 400 });
  }
  return handler(new NextRequest(request.url, { method: "POST", headers: request.headers, body }), context);
}
