// src/app/api/production/route.ts
// API route for production order CRUD operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/production - List all production orders for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    const orders = await prisma.productionOrder.findMany({
      where: { company_id: companyId },
      include: { quality_checks: true },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(orders, { status: 200 });
  } catch (error) {
    console.error("Error fetching production orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch production orders" },
      { status: 500 }
    );
  }
}

// POST /api/production - Create a new production order
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    // Validate required fields
    if (!body.naziv || !body.kolicina) {
      return NextResponse.json(
        { error: "Naziv i kolicina su obavezni" },
        { status: 400 }
      );
    }

    const order = await prisma.productionOrder.create({
      data: {
        company_id: companyId,
        naziv: body.naziv,
        opis: body.opis || null,
        kolicina: body.kolicina,
        kolicina_gotova: body.kolicina_gotova || 0,
        status: body.status || "planirano",
        prioritet: body.prioritet || "normal",
        rok: body.rok ? new Date(body.rok) : null,
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("Error creating production order:", error);
    return NextResponse.json(
      { error: "Failed to create production order" },
      { status: 500 }
    );
  }
}
