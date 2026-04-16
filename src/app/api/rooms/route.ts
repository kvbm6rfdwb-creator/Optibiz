// src/app/api/rooms/route.ts
// API route for room CRUD operations (Hotel module)

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/rooms - List all rooms for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    const rooms = await prisma.room.findMany({
      where: { company_id: companyId },
      orderBy: { broj: "asc" },
    });

    return NextResponse.json(rooms, { status: 200 });
  } catch (error) {
    console.error("Error fetching rooms:", error);
    return NextResponse.json(
      { error: "Failed to fetch rooms" },
      { status: 500 }
    );
  }
}

// POST /api/rooms - Create a new room
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    // Validate required fields
    if (!body.broj || !body.tip) {
      return NextResponse.json(
        { error: "Broj sobe i tip su obavezni" },
        { status: 400 }
      );
    }

    const room = await prisma.room.create({
      data: {
        company_id: companyId,
        broj: body.broj,
        tip: body.tip,
        kapacitet: body.kapacitet || 1,
        cijena_po_noci: body.cijena_po_noci || 0,
        status: body.status || "slobodna",
        kat: body.kat || null,
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(room, { status: 201 });
  } catch (error) {
    console.error("Error creating room:", error);
    return NextResponse.json(
      { error: "Failed to create room" },
      { status: 500 }
    );
  }
}
