// src/app/api/invoices/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const invoice = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
      include: { klijent: true },
    });

    if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    return NextResponse.json(invoice, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch invoice" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const existing = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    const body = await request.json();
    const invoice = await prisma.invoice.update({
      where: { id },
      data: {
        broj_racuna: body.broj_racuna ?? existing.broj_racuna,
        datum_izdavanja: body.datum_izdavanja ? new Date(body.datum_izdavanja) : existing.datum_izdavanja,
        datum_dospijeca: body.datum_dospijeca ? new Date(body.datum_dospijeca) : existing.datum_dospijeca,
        stavke: body.stavke ?? existing.stavke,
        ukupno_bez_pdv: body.ukupno_bez_pdv ?? existing.ukupno_bez_pdv,
        pdv_posto: body.pdv_posto ?? existing.pdv_posto,
        pdv_iznos: body.pdv_iznos ?? existing.pdv_iznos,
        ukupno_s_pdv: body.ukupno_s_pdv ?? existing.ukupno_s_pdv,
        status: body.status ?? existing.status,
        napomena: body.napomena ?? existing.napomena,
      },
    });

    return NextResponse.json(invoice, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const existing = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    await prisma.invoice.delete({ where: { id } });
    return NextResponse.json({ message: "Invoice deleted" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete invoice" }, { status: 500 });
  }
}
