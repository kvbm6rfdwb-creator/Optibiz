// src/app/api/transactions/route.ts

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
    const datumOd = searchParams.get("datumOd");
    const datumDo = searchParams.get("datumDo");

    const where: any = { company_id: session.user.companyId };
    if (datumOd || datumDo) {
      where.created_at = {};
      if (datumOd) where.created_at.gte = new Date(datumOd);
      if (datumDo) where.created_at.lte = new Date(datumDo);
    }

    const transactions = await prisma.cashTransaction.findMany({
      where,
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(transactions, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    const transaction = await prisma.cashTransaction.create({
      data: {
        company_id: session.user.companyId,
        stavke: body.stavke || [],
        ukupno: body.ukupno || 0,
      },
    });

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create transaction" }, { status: 500 });
  }
}
