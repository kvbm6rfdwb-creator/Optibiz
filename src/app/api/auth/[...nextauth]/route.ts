// src/app/api/auth/[...nextauth]/route.ts
// NextAuth.js v5 (Auth.js) API route

import { handlers } from "@/lib/auth";

export const { GET, POST } = handlers;
