// src/app/(dashboard)/layout.tsx
// Server-side dashboard layout with NextAuth session protection

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import DashboardLayoutClient from "./DashboardLayoutClient";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // 1. Check if logged in and has company
  if (!session?.user?.companyId) {
    redirect("/login");
  }

  // 2. Fetch the real company from database to ensure we have correct data
  const company = await prisma.company.findUnique({
    where: { id: session.user.companyId },
    include: { owner: true },
  });

  if (!company) {
    redirect("/login");
  }

  // 3. Transform to match client component expectations
  // Note: Prisma schema has: id, name, oib, industry_code, feature_flags, created_at
  const sessionCompany = {
    id: company.id,
    name: company.name,
    oib: company.oib || '',
    industry_code: company.industry_code || 'ostalo',
    feature_flags: (company.feature_flags as Record<string, boolean>) || {},
    createdAt: company.created_at,
  };

  const sessionUser = {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name || company.owner.name,
    companyId: company.id,
  };

  const userData = {
    id: sessionUser.id,
    email: sessionUser.email,
    name: sessionUser.name,
    role: 'owner' as const,
    companyId: sessionCompany.id,
    createdAt: new Date(),
  };

  return (
    <DashboardLayoutClient
      sessionUser={userData}
      sessionCompany={sessionCompany}
    >
      {children}
    </DashboardLayoutClient>
  );
}
