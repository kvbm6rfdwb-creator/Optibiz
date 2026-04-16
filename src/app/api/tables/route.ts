// src/app/api/tables/route.ts
// API route for table CRUD operations (Hospitality module)

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/tables - List all tables for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    const tables = await prisma.table.findMany({
      where: { company_id: companyId },
      orderBy: { broj: "asc" },
    });

    return NextResponse.json(tables, { status: 200 });
  } catch (error) {
    console.error("Error fetching tables:", error);
    return NextResponse.json(
      { error: "Failed to fetch tables" },
      { status: 500 }
    );
  }
}

// POST /api/tables - Create a new table
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    // Validate required fields
    if (!body.broj || !body.kapacitet) {
      return NextResponse.json(
        { error: "Broj stola i kapacitet su obavezni" },
        { status: 400 }
      );
    }

    const table = await prisma.table.create({
      data: {
        company_id: companyId,
        broj: body.broj,
        kapacitet: body.kapacitet,
        status: body.status || "slobodan",
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(table, { status: 201 });
  } catch (error) {
    console.error("Error creating table:", error);
    return NextResponse.json(
      { error: "Failed to create table" },
      { status: 500 }
    );
  }
}
