// src/app/api/invoices/route.ts
// API route for invoice CRUD operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/invoices - List all invoices for the user's company
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const where: any = { company_id: companyId };
    if (status) where.status = status;

    const invoices = await prisma.invoice.findMany({
      where,
      include: { klijent: { select: { ime: true, prezime: true } } },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(invoices, { status: 200 });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }
}

// POST /api/invoices - Create a new invoice
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();

    console.log("Invoice POST body:", JSON.stringify(body, null, 2));

    if (!body.klijent_id || !body.broj_racuna) {
      return NextResponse.json({ error: "Klijent i broj računa su obavezni" }, { status: 400 });
    }

    // Calculate totals from stavke (line items)
    const stavke = body.stavke || [];
    const pdv_posto = body.pdv_posto || 25;

    // Calculate ukupno_bez_pdv from line items
    const ukupno_bez_pdv = stavke.reduce((sum: number, item: any) => {
      const itemTotal = parseFloat(item.ukupno || item.total || 0);
      return sum + (isNaN(itemTotal) ? 0 : itemTotal);
    }, 0);

    // Calculate PDV and total with PDV
    const pdv_iznos = (ukupno_bez_pdv * pdv_posto) / 100;
    const ukupno_s_pdv = ukupno_bez_pdv + pdv_iznos;

    console.log("Creating invoice with calculated totals:", {
      stavkeCount: stavke.length,
      ukupno_bez_pdv,
      pdv_posto,
      pdv_iznos,
      ukupno_s_pdv,
    });

    const invoice = await prisma.invoice.create({
      data: {
        company_id: companyId,
        klijent_id: body.klijent_id,
        broj_racuna: body.broj_racuna,
        datum_izdavanja: body.datum_izdavanja ? new Date(body.datum_izdavanja) : new Date(),
        datum_dospijeca: body.datum_dospijeca ? new Date(body.datum_dospijeca) : null,
        stavke: stavke,
        ukupno_bez_pdv: ukupno_bez_pdv,
        pdv_posto: pdv_posto,
        pdv_iznos: pdv_iznos,
        ukupno_s_pdv: ukupno_s_pdv,
        status: body.status || "draft",
        napomena: body.napomena || null,
      },
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error("Error creating invoice:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
