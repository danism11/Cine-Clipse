import { accounts } from "@/lib/sql.mjs";
import { matchesSession } from "./identity.mjs";
import { emailAddress, passwordValid, id } from "./validation.mjs";
import { allowAttempt } from "./limits.mjs";

import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { query } from "@/lib/db";

const dummy = bcrypt.hash(crypto.randomUUID(), 10);

export const authOptions = {
  logger: { error() { console.error("AUTH_ERROR", crypto.randomUUID()); } },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          const email = emailAddress(credentials?.email);
          const password = credentials.password;
          if (!passwordValid(password) || !allowAttempt("login", email)) return null;
          const results = await query(
            `SELECT u.user_id, u.email, u.password, u.rol_id, r.name AS role_name
             FROM ${accounts} u
             JOIN rol r ON u.rol_id = r.rol_id
             WHERE u.email = ?`,
            [email]
          );

          const user = results[0];
          const valid = await bcrypt.compare(password, user?.password ?? await dummy);
          if (!valid || results.length !== 1) return null;

          return {
            id: user.user_id,
            email: user.email,
            role: user.role_name,
          };
        } catch {
          return null;
        }
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 2400, // 40 minutos en segundos
  },

  pages: {
    signIn: "/login",
  },

  secret: process.env.NEXTAUTH_SECRET,

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.started = Date.now();
        token.id = user.id;
        token.role = user.role;
      }
      if (!Number.isFinite(token.started) || Date.now() - token.started >= 8 * 3600000) throw new Error("Sesión expirada");
      return token;
    },
    async session({ session, token }) {
      const [account] = await query(
        `SELECT u.user_id AS id, u.email, r.name AS role
         FROM ${accounts} u JOIN rol r ON r.rol_id=u.rol_id WHERE u.user_id=?`,
        [id(token.id)]
      );
      if (!matchesSession(token, account)) throw new Error("Sesión invalidada");
      session.user = { id: account.id, email: account.email, role: account.role };
      return session;
    },
  },
};
