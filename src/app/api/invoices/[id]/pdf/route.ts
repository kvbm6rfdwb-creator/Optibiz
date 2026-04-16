// src/app/api/invoices/[id]/pdf/route.ts
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Fetch invoice with related data
    const invoice = await prisma.invoice.findFirst({
      where: {
        id,
        company_id: session.user.companyId,
      },
      include: {
        klijent: true,
        company: true,
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // Parse stavke from JSON
    const stavke = Array.isArray(invoice.stavke) ? invoice.stavke : [];

    // Dynamically import @react-pdf/renderer to avoid bundling issues
    const { renderToBuffer } = await import('@react-pdf/renderer');
    const { InvoicePDF } = await import('@/lib/pdf/InvoicePDF');

    // Render PDF to buffer
    const pdfBuffer = await renderToBuffer(
      InvoicePDF({
        invoice: {
          id: invoice.id,
          broj_racuna: invoice.broj_racuna,
          datum_izdavanja: invoice.datum_izdavanja,
          datum_dospijeca: invoice.datum_dospijeca,
          stavke: stavke.map((item: any) => ({
            naziv: item.naziv || '',
            kolicina: Number(item.kolicina) || 0,
            cijena: Number(item.cijena) || 0,
            pdv_stopa: Number(item.pdv_stopa) || 25,
            ukupno: Number(item.ukupno) || 0,
            pdv_iznos: Number(item.pdv_iznos) || 0,
          })),
          ukupno_bez_pdv: Number(invoice.ukupno_bez_pdv),
          pdv_posto: Number(invoice.pdv_posto),
          pdv_iznos: Number(invoice.pdv_iznos),
          ukupno_s_pdv: Number(invoice.ukupno_s_pdv),
          napomena: invoice.napomena,
        },
        company: {
          name: invoice.company?.name || '',
          oib: invoice.company?.oib,
          address: '',
          city: '',
        },
        client: {
          ime: invoice.klijent?.ime || '',
          prezime: invoice.klijent?.prezime || '',
          oib: invoice.klijent?.oib,
          adresa: invoice.klijent?.adresa || '',
          grad: invoice.klijent?.grad || '',
        },
      })
    );

    // Return PDF response
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${invoice.broj_racuna}.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF' },
      { status: 500 }
    );
  }
}
