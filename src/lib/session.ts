// src/lib/session.ts
// Helper to get session in API routes and server components
// Updated for NextAuth v5

import { auth } from "./auth";

export async function getSession() {
  return await auth();
}

export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.companyId) {
    return null;
  }
  return session;
}
