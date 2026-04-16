// src/app/api/inventory/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const item = await prisma.inventoryItem.findFirst({
      where: { id, company_id: session.user.companyId },
    });

    if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(item, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.inventoryItem.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await request.json();
    const item = await prisma.inventoryItem.update({
      where: { id },
      data: {
        naziv: body.naziv ?? existing.naziv,
        sku: body.sku ?? existing.sku,
        kategorija: body.kategorija ?? existing.kategorija,
        kolicina: body.kolicina ?? existing.kolicina,
        min_kolicina: body.min_kolicina ?? existing.min_kolicina,
        jedinica_mjere: body.jedinica_mjere ?? existing.jedinica_mjere,
        nabavna_cijena: body.nabavna_cijena ?? existing.nabavna_cijena,
        prodajna_cijena: body.prodajna_cijena ?? existing.prodajna_cijena,
      },
    });

    return NextResponse.json(item, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.inventoryItem.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.inventoryItem.delete({ where: { id } });
    return NextResponse.json({ message: "Deleted" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
