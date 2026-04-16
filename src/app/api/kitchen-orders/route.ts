// src/app/api/kitchen-orders/route.ts
// API route for kitchen order CRUD operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/kitchen-orders - List all kitchen orders for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    const orders = await prisma.kitchenOrder.findMany({
      where: { company_id: companyId },
      include: { table: true },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(orders, { status: 200 });
  } catch (error) {
    console.error("Error fetching kitchen orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch kitchen orders" },
      { status: 500 }
    );
  }
}

// POST /api/kitchen-orders - Create a new kitchen order
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    const order = await prisma.kitchenOrder.create({
      data: {
        company_id: companyId,
        table_id: body.table_id || null,
        stavke: body.stavke || [],
        status: body.status || "novo",
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("Error creating kitchen order:", error);
    return NextResponse.json(
      { error: "Failed to create kitchen order" },
      { status: 500 }
    );
  }
}
