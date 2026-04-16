// src/app/api/housekeeping/route.ts
// API route for housekeeping task CRUD operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/housekeeping - List all housekeeping tasks for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    const tasks = await prisma.housekeepingTask.findMany({
      where: { company_id: companyId },
      include: { room: true },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(tasks, { status: 200 });
  } catch (error) {
    console.error("Error fetching housekeeping tasks:", error);
    return NextResponse.json(
      { error: "Failed to fetch housekeeping tasks" },
      { status: 500 }
    );
  }
}

// POST /api/housekeeping - Create a new housekeeping task
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    // Validate required fields
    if (!body.room_id || !body.tip) {
      return NextResponse.json(
        { error: "Soba i tip zadatka su obavezni" },
        { status: 400 }
      );
    }

    const task = await prisma.housekeepingTask.create({
      data: {
        company_id: companyId,
        room_id: body.room_id,
        tip: body.tip,
        status: body.status || "na_cekanju",
        prioritet: body.prioritet || "normal",
        dodijeljeno: body.dodijeljeno || null,
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    console.error("Error creating housekeeping task:", error);
    return NextResponse.json(
      { error: "Failed to create housekeeping task" },
      { status: 500 }
    );
  }
}
