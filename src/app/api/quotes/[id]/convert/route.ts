import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export const runtime = 'nodejs';

// POST /api/quotes/[id]/convert
// Converts an accepted quote into a new invoice
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Auth check with companyId
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    // Fetch the quote by id, verify it belongs to the company
    const quote = await prisma.quote.findUnique({
      where: { id },
    });

    if (!quote) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }

    if (quote.company_id !== companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify quote.status === 'accepted' — return 400 if not
    if (quote.status !== 'accepted') {
      return NextResponse.json(
        { error: "Quote must be accepted before converting to invoice" },
        { status: 400 }
      );
    }

    // Generate a new invoice number using the same format as existing invoices
    const year = new Date().getFullYear();
    const count = await prisma.invoice.count({
      where: { company_id: companyId }
    });
    const broj_racuna = `INV-${year}-${String(count + 1).padStart(4, '0')}`;

    // Calculate due date (30 days from now)
    const datum_dospijeca = new Date();
    datum_dospijeca.setDate(datum_dospijeca.getDate() + 30);

    // Calculate invoice totals from quote
    const stavke = quote.stavke as any[] || [];
    const pdv_posto = 25; // Default VAT rate
    
    // Calculate subtotal (ukupno_bez_pdv) from line items
    const ukupno_bez_pdv = stavke.reduce((sum, item) => {
      return sum + ((item.cijena || 0) * (item.kolicina || 1));
    }, 0);
    
    // Calculate VAT amount
    const pdv_iznos = (ukupno_bez_pdv * pdv_posto) / 100;
    
    // Total with VAT - use quote.ukupno if available, otherwise calculate
    const ukupno_s_pdv = Number(quote.ukupno || 0) || (ukupno_bez_pdv + pdv_iznos);

    // Create a new invoice with quote data
    const invoice = await prisma.invoice.create({
      data: {
        company_id: quote.company_id,
        klijent_id: quote.klijent_id,
        broj_racuna: broj_racuna,
        datum_izdavanja: new Date(),
        datum_dospijeca: datum_dospijeca,
        stavke: stavke,
        ukupno_bez_pdv: ukupno_bez_pdv,
        pdv_posto: pdv_posto,
        pdv_iznos: pdv_iznos,
        ukupno_s_pdv: ukupno_s_pdv,
        status: 'draft',
        napomena: null, // Quote model doesn't have napomena field
      },
    });

    // Update the quote status to 'converted' so it cannot be converted again
    await prisma.quote.update({
      where: { id },
      data: { status: 'converted' as any },
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error("Error converting quote to invoice:", error);
    return NextResponse.json(
      { error: "Failed to convert quote to invoice" },
      { status: 500 }
    );
  }
}
