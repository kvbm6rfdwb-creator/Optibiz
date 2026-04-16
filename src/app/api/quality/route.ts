// src/app/api/quality/route.ts
// API route for quality check CRUD operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/quality - List all quality checks for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    const checks = await prisma.qualityCheck.findMany({
      where: { company_id: companyId },
      include: { production_order: true },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(checks, { status: 200 });
  } catch (error) {
    console.error("Error fetching quality checks:", error);
    return NextResponse.json(
      { error: "Failed to fetch quality checks" },
      { status: 500 }
    );
  }
}

// POST /api/quality - Create a new quality check
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    // Validate required fields
    if (!body.naziv) {
      return NextResponse.json(
        { error: "Naziv kontrole je obavezan" },
        { status: 400 }
      );
    }

    const check = await prisma.qualityCheck.create({
      data: {
        company_id: companyId,
        production_order_id: body.production_order_id || null,
        naziv: body.naziv,
        opis: body.opis || null,
        status: body.status || "na_cekanju",
        inspektor: body.inspektor || null,
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(check, { status: 201 });
  } catch (error) {
    console.error("Error creating quality check:", error);
    return NextResponse.json(
      { error: "Failed to create quality check" },
      { status: 500 }
    );
  }
}
