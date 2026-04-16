// src/app/api/production/[id]/route.ts
// API route for single production order operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/production/[id] - Get a single production order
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

    const order = await prisma.productionOrder.findFirst({
      where: { id, company_id: companyId },
      include: { quality_checks: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Production order not found" }, { status: 404 });
    }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    console.error("Error fetching production order:", error);
    return NextResponse.json(
      { error: "Failed to fetch production order" },
      { status: 500 }
    );
  }
}

// PUT /api/production/[id] - Update a production order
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

    // Check if order exists and belongs to company
    const existingOrder = await prisma.productionOrder.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: "Production order not found" }, { status: 404 });
    }

    const updatedOrder = await prisma.productionOrder.update({
      where: { id },
      data: {
        naziv: body.naziv,
        opis: body.opis,
        kolicina: body.kolicina,
        kolicina_gotova: body.kolicina_gotova,
        status: body.status,
        prioritet: body.prioritet,
        rok: body.rok ? new Date(body.rok) : null,
      },
    });

    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    console.error("Error updating production order:", error);
    return NextResponse.json(
      { error: "Failed to update production order" },
      { status: 500 }
    );
  }
}

// DELETE /api/production/[id] - Delete a production order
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

    // Check if order exists and belongs to company
    const existingOrder = await prisma.productionOrder.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: "Production order not found" }, { status: 404 });
    }

    await prisma.productionOrder.delete({
      where: { id },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting production order:", error);
    return NextResponse.json(
      { error: "Failed to delete production order" },
      { status: 500 }
    );
  }
}
