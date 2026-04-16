// src/app/api/appointments/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const datumOd = searchParams.get("datumOd");
    const datumDo = searchParams.get("datumDo");

    const where: any = { company_id: session.user.companyId };
    if (datumOd || datumDo) {
      where.datum = {};
      if (datumOd) where.datum.gte = new Date(datumOd);
      if (datumDo) where.datum.lte = new Date(datumDo);
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: { klijent: { select: { ime: true, prezime: true } } },
      orderBy: { datum: "asc" },
    });

    return NextResponse.json(appointments, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch appointments" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    if (!body.naslov || !body.datum) {
      return NextResponse.json({ error: "Naslov i datum su obavezni" }, { status: 400 });
    }

    const appointment = await prisma.appointment.create({
      data: {
        company_id: session.user.companyId,
        klijent_id: body.klijent_id || null,
        naslov: body.naslov,
        datum: new Date(body.datum),
        vrijeme_od: body.vrijeme_od || "09:00",
        vrijeme_do: body.vrijeme_do || "10:00",
        napomena: body.napomena || null,
        status: body.status || "scheduled",
      },
    });

    return NextResponse.json(appointment, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 });
  }
}
