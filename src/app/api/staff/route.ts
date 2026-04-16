// src/app/api/staff/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const staff = await prisma.staffMember.findMany({
      where: { company_id: session.user.companyId },
      orderBy: { prezime: "asc" },
    });

    return NextResponse.json(staff, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch staff" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body.ime || !body.prezime) {
      return NextResponse.json({ error: "Ime i prezime su obavezni" }, { status: 400 });
    }

    const staff = await prisma.staffMember.create({
      data: {
        company_id: session.user.companyId,
        ime: body.ime,
        prezime: body.prezime,
        pozicija: body.pozicija || null,
        telefon: body.telefon || null,
        email: body.email || null,
      },
    });

    return NextResponse.json(staff, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create staff member" }, { status: 500 });
  }
}
