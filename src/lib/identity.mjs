export function matchesSession(session, user) {
  return !!user && !!session && String(session.id) === String(user.id)
    && session.email === user.email && session.role === user.role;
}
