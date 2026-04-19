// src/app/api/invoices/route.ts
// API route for invoice CRUD operations

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { invoiceSchema } from "@/lib/validations";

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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const where: any = { company_id: companyId };
    if (status) where.status = status;

    const clientId = searchParams.get('client_id');
    if (clientId) where.klijent_id = clientId;

    // Auto-update overdue invoices: sent + past due date -> overdue
    await prisma.invoice.updateMany({
      where: {
        company_id: companyId,
        status: 'sent',
        datum_dospijeca: { lt: new Date() },
      },
      data: {
        status: 'overdue',
      },
    });

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: { klijent: { select: { ime: true, prezime: true } } },
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      prisma.invoice.count({ where }),
    ]);

    return NextResponse.json({
      data: invoices,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json({ error: "Failed to fetch invoices" }, { status: 500 });
  }
}

// POST /api/invoices - Create a new invoice
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    console.log('[POST /api/invoices] session:', JSON.stringify(session));
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const body = await request.json();
    console.log('[POST /api/invoices] body:', JSON.stringify(body));

    // Validate with Zod
    const result = invoiceSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "Neispravni podaci", details: result.error.flatten() },
        { status: 400 }
      );
    }
    const data = result.data;

    // Auto-generate invoice number if not provided
    let broj_racuna = body.broj_racuna;
    if (!broj_racuna) {
      const year = new Date().getFullYear();
      const count = await prisma.invoice.count({
        where: { company_id: companyId }
      });
      broj_racuna = `INV-${year}-${String(count + 1).padStart(4, '0')}`;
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

    const invoice = await prisma.invoice.create({
      data: {
        company_id: companyId,
        klijent_id: body.klijent_id,
        broj_racuna: broj_racuna,
        datum_izdavanja: body.datum_izdavanja ? new Date(body.datum_izdavanja) : new Date(),
        datum_dospijeca: body.datum_dospijeca ? new Date(body.datum_dospijeca) : null,
        stavke: stavke,
        ukupno_bez_pdv: ukupno_bez_pdv,
        pdv_posto: pdv_posto,
        pdv_iznos: pdv_iznos,
        ukupno_s_pdv: ukupno_s_pdv,
        status: body.status || "draft",
        napomena: body.napomena || null,
        is_recurring: body.is_recurring || false,
        recurring_period: body.recurring_period || null,
        recurring_end: body.recurring_end ? new Date(body.recurring_end) : null,
      },
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error("Error creating invoice:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
