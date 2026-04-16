// src/app/api/quotes/[id]/pdf/route.ts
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

    // Fetch quote with related data
    const quote = await prisma.quote.findFirst({
      where: {
        id,
        company_id: session.user.companyId,
      },
      include: {
        klijent: true,
        company: true,
      },
    });

    if (!quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 });
    }

    // Parse stavke from JSON
    const stavke = Array.isArray(quote.stavke) ? quote.stavke : [];

    // Dynamically import @react-pdf/renderer to avoid bundling issues
    const { renderToBuffer } = await import('@react-pdf/renderer');
    const { QuotePDF } = await import('@/lib/pdf/QuotePDF');

    // Render PDF to buffer
    const pdfBuffer = await renderToBuffer(
      QuotePDF({
        quote: {
          id: quote.id,
          broj_ponude: quote.broj_ponude,
          datum: quote.datum,
          rok_valjanosti: quote.rok_valjanosti,
          stavke: stavke.map((item: any) => ({
            naziv: item.naziv || '',
            kolicina: Number(item.kolicina) || 0,
            cijena: Number(item.cijena) || 0,
            pdv_stopa: Number(item.pdv_stopa) || 25,
            ukupno: Number(item.ukupno) || 0,
            pdv_iznos: Number(item.pdv_iznos) || 0,
          })),
          ukupno: Number(quote.ukupno),
          status: quote.status,
        },
        company: {
          name: quote.company?.name || '',
          oib: quote.company?.oib,
          address: '',
          city: '',
        },
        client: {
          ime: quote.klijent?.ime || '',
          prezime: quote.klijent?.prezime || '',
          oib: quote.klijent?.oib,
          adresa: quote.klijent?.adresa || '',
          grad: quote.klijent?.grad || '',
        },
      })
    );

    // Return PDF response
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="quote-${quote.broj_ponude}.pdf"`,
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
