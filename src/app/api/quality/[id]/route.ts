// src/app/api/quality/[id]/route.ts
// API route for single quality check operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/quality/[id] - Get a single quality check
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

    const check = await prisma.qualityCheck.findFirst({
      where: { id, company_id: companyId },
      include: { production_order: true },
    });

    if (!check) {
      return NextResponse.json({ error: "Quality check not found" }, { status: 404 });
    }

    return NextResponse.json(check, { status: 200 });
  } catch (error) {
    console.error("Error fetching quality check:", error);
    return NextResponse.json(
      { error: "Failed to fetch quality check" },
      { status: 500 }
    );
  }
}

// PUT /api/quality/[id] - Update a quality check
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

    // Check if check exists and belongs to company
    const existingCheck = await prisma.qualityCheck.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingCheck) {
      return NextResponse.json({ error: "Quality check not found" }, { status: 404 });
    }

    const updatedCheck = await prisma.qualityCheck.update({
      where: { id },
      data: {
        production_order_id: body.production_order_id,
        naziv: body.naziv,
        opis: body.opis,
        status: body.status,
        inspektor: body.inspektor,
        napomena: body.napomena,
      },
    });

    return NextResponse.json(updatedCheck, { status: 200 });
  } catch (error) {
    console.error("Error updating quality check:", error);
    return NextResponse.json(
      { error: "Failed to update quality check" },
      { status: 500 }
    );
  }
}

// DELETE /api/quality/[id] - Delete a quality check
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

    // Check if check exists and belongs to company
    const existingCheck = await prisma.qualityCheck.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingCheck) {
      return NextResponse.json({ error: "Quality check not found" }, { status: 404 });
    }

    await prisma.qualityCheck.delete({
      where: { id },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting quality check:", error);
    return NextResponse.json(
      { error: "Failed to delete quality check" },
      { status: 500 }
    );
  }
}
