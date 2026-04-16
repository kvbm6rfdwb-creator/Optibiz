// src/app/api/inventory/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const kategorija = searchParams.get("kategorija");
    const niskiZalihe = searchParams.get("niskiZalihe");

    const where: any = { company_id: session.user.companyId };
    if (kategorija) where.kategorija = kategorija;
    if (niskiZalihe === "true") {
      where.kolicina = { lt: prisma.inventoryItem.fields.min_kolicina };
    }

    const items = await prisma.inventoryItem.findMany({
      where,
      orderBy: { naziv: "asc" },
    });

    return NextResponse.json(items, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch inventory" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    console.log('SESSION:', JSON.stringify(session));

    if (!session?.user?.companyId) {
      console.log('ERROR: No session or companyId');
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    console.log('BODY:', JSON.stringify(body));

    if (!body.naziv) {
      console.log('ERROR: Missing naziv field');
      return NextResponse.json({ error: "Naziv je obavezan" }, { status: 400 });
    }

    const item = await prisma.inventoryItem.create({
      data: {
        company_id: session.user.companyId,
        naziv: body.naziv,
        sku: body.sku || `SKU-${Math.floor(10000 + Math.random() * 90000)}`,
        kategorija: body.kategorija || null,
        kolicina: body.kolicina || 0,
        min_kolicina: body.min_kolicina || null,
        jedinica_mjere: body.jedinica_mjere || "kom",
        nabavna_cijena: body.nabavna_cijena || null,
        prodajna_cijena: body.prodajna_cijena || null,
      },
    });

    console.log('SUCCESS: Created item:', JSON.stringify(item));
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('PRISMA ERROR:', error);
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}
