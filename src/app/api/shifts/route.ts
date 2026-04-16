// src/app/api/shifts/route.ts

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
    const staffId = searchParams.get("staffId");

    const where: any = { company_id: session.user.companyId };
    if (staffId) where.staff_id = staffId;
    if (datumOd || datumDo) {
      where.datum = {};
      if (datumOd) where.datum.gte = new Date(datumOd);
      if (datumDo) where.datum.lte = new Date(datumDo);
    }

    const shifts = await prisma.shift.findMany({
      where,
      include: { staff: { select: { ime: true, prezime: true } } },
      orderBy: { datum: "asc" },
    });

    return NextResponse.json(shifts, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch shifts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body.staff_id || !body.datum) {
      return NextResponse.json({ error: "Zaposlenik i datum su obavezni" }, { status: 400 });
    }

    const shift = await prisma.shift.create({
      data: {
        company_id: session.user.companyId,
        staff_id: body.staff_id,
        datum: new Date(body.datum),
        od: body.od || "08:00",
        do: body.do || "16:00",
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(shift, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create shift" }, { status: 500 });
  }
}
