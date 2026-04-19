// src/app/api/clients/route.ts
// API route for client CRUD operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { clientSchema } from "@/lib/validations";

// GET /api/clients - List all clients for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where: { company_id: companyId },
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      prisma.client.count({ where: { company_id: companyId } }),
    ]);

    return NextResponse.json({
      data: clients,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching clients:", error);
    return NextResponse.json(
      { error: "Failed to fetch clients" },
      { status: 500 }
    );
  }
}

// POST /api/clients - Create a new client
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    // Validate with Zod
    const result = clientSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "Neispravni podaci", details: result.error.flatten() },
        { status: 400 }
      );
    }
    const data = result.data;

    const client = await prisma.client.create({
      data: {
        company_id: companyId,
        ime: data.ime,
        prezime: data.prezime,
        email: data.email || null,
        telefon: data.telefon || null,
        oib: data.oib || null,
        adresa: data.adresa || null,
        grad: data.grad || null,
        postanski_broj: body.postanski_broj || null,
        drzava: body.drzava || "Hrvatska",
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(client, { status: 201 });
  } catch (error) {
    console.error("Error creating client:", error);
    return NextResponse.json(
      { error: "Failed to create client" },
      { status: 500 }
    );
  }
}
