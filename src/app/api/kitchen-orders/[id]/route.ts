// src/app/api/kitchen-orders/[id]/route.ts
// API route for single kitchen order operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/kitchen-orders/[id] - Get a single kitchen order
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

    const order = await prisma.kitchenOrder.findFirst({
      where: { id, company_id: companyId },
      include: { table: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Kitchen order not found" }, { status: 404 });
    }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    console.error("Error fetching kitchen order:", error);
    return NextResponse.json(
      { error: "Failed to fetch kitchen order" },
      { status: 500 }
    );
  }
}

// PUT /api/kitchen-orders/[id] - Update a kitchen order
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
    const existingOrder = await prisma.kitchenOrder.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: "Kitchen order not found" }, { status: 404 });
    }

    const updatedOrder = await prisma.kitchenOrder.update({
      where: { id },
      data: {
        table_id: body.table_id,
        stavke: body.stavke,
        status: body.status,
        napomena: body.napomena,
      },
    });

    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    console.error("Error updating kitchen order:", error);
    return NextResponse.json(
      { error: "Failed to update kitchen order" },
      { status: 500 }
    );
  }
}

// DELETE /api/kitchen-orders/[id] - Delete a kitchen order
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
    const existingOrder = await prisma.kitchenOrder.findFirst({
      where: { id, company_id: companyId },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: "Kitchen order not found" }, { status: 404 });
    }

    await prisma.kitchenOrder.delete({
      where: { id },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting kitchen order:", error);
    return NextResponse.json(
      { error: "Failed to delete kitchen order" },
      { status: 500 }
    );
  }
}
