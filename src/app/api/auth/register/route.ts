// src/app/api/auth/register/route.ts
// Registration endpoint - creates User and Company in one transaction

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";

// POST /api/auth/register
export async function POST(request: NextRequest) {
  console.log("[REGISTER] DATABASE_URL exists:", !!process.env.DATABASE_URL);
  
  try {
    // Import prisma dynamically to avoid module-level errors
    const { prisma } = await import("@/lib/prisma");
    console.log("[REGISTER] Prisma imported successfully");
    
    const body = await request.json();
    const { companyName, name, email, password } = body;

    // Validation
    if (!companyName || !name || !email || !password) {
      return NextResponse.json(
        { error: "Sva polja su obavezna" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Lozinka mora imati najmanje 6 znakova" },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Email je već registriran" },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create User and Company in a transaction
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // Create user first
      const user = await tx.user.create({
        data: {
          email,
          name,
          password_hash: passwordHash,
        },
      });

      // Create company with user as owner
      const company = await tx.company.create({
        data: {
          name: companyName,
          owner_id: user.id,
        },
      });

      return { user, company };
    });

    return NextResponse.json(
      {
        message: "Registracija uspješna",
        userId: result.user.id,
        companyId: result.company.id,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Greška pri registraciji", details: error.message },
      { status: 500 }
    );
  }
}
