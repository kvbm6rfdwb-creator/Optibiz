// src/app/api/housekeeping/[id]/route.ts
// API route for single housekeeping task operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/housekeeping/[id] - Get a single housekeeping task
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const { id } = await params;

    const task = await prisma.housekeepingTask.findFirst({
      where: { id, company_id: companyId },
      include: { room: true },
    });

    if (!task) {
      return NextResponse.json({ error: "Housekeeping task not found" }, { status: 404 });
    }

    return NextResponse.json(task, { status: 200 });
  } catch (error) {
    console.error("Error fetching housekeeping task:", error);
    return NextResponse.json(
      { error: "Failed to fetch housekeeping task" },
      { status: 500 }
    );
  }
}

// PUT /api/housekeeping/[id] - Update a housekeeping task
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const { id } = await params;
    const body = await request.json();

    // Check if task exists and belongs to company
    const existingTask = await prisma.housekeepingTask.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingTask) {
      return NextResponse.json({ error: "Housekeeping task not found" }, { status: 404 });
    }

    const updatedTask = await prisma.housekeepingTask.update({
      where: { id },
      data: {
        room_id: body.room_id,
        tip: body.tip,
        status: body.status,
        prioritet: body.prioritet,
        dodijeljeno: body.dodijeljeno,
        napomena: body.napomena,
      },
    });

    return NextResponse.json(updatedTask, { status: 200 });
  } catch (error) {
    console.error("Error updating housekeeping task:", error);
    return NextResponse.json(
      { error: "Failed to update housekeeping task" },
      { status: 500 }
    );
  }
}

// DELETE /api/housekeeping/[id] - Delete a housekeeping task
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const { id } = await params;

    // Check if task exists and belongs to company
    const existingTask = await prisma.housekeepingTask.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingTask) {
      return NextResponse.json({ error: "Housekeeping task not found" }, { status: 404 });
    }

    await prisma.housekeepingTask.delete({
      where: { id },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting housekeeping task:", error);
    return NextResponse.json(
      { error: "Failed to delete housekeeping task" },
      { status: 500 }
    );
  }
}
