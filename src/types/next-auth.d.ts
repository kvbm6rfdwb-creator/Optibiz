// src/types/next-auth.d.ts
// Type declarations for NextAuth

declare module "next-auth" {
  interface User {
    id?: string;
    companyId?: string;
    companyName?: string;
    featureFlags?: Record<string, boolean>;
  }

  interface Session {
    user: User;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    companyId?: string;
    companyName?: string;
    featureFlags?: Record<string, boolean>;
  }
}
