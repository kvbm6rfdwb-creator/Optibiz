// src/app/api/tasks/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const kolona = searchParams.get("kolona");
    const prioritet = searchParams.get("prioritet");

    const where: any = { company_id: session.user.companyId };
    if (kolona) where.kolona = kolona;
    if (prioritet) where.prioritet = prioritet;

    const tasks = await prisma.task.findMany({
      where,
      include: { klijent: { select: { ime: true, prezime: true } } },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(tasks, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    if (!body.naslov) {
      return NextResponse.json({ error: "Naslov je obavezan" }, { status: 400 });
    }

    const task = await prisma.task.create({
      data: {
        company_id: session.user.companyId,
        klijent_id: body.klijent_id || null,
        naslov: body.naslov,
        opis: body.opis || null,
        rok: body.rok ? new Date(body.rok) : null,
        prioritet: body.prioritet || "medium",
        kolona: body.kolona || "todo",
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
