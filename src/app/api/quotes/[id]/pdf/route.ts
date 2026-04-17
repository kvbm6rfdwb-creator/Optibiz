// src/app/api/quotes/[id]/pdf/route.ts
// @ts-nocheck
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
    const { renderToBuffer, Document, Page, View, Text, StyleSheet } = await import('@react-pdf/renderer');

    // Create styles
    const styles = StyleSheet.create({
      page: {
        padding: 40,
        fontSize: 10,
        fontFamily: 'Helvetica',
      },
      header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 30,
      },
      companyInfo: {
        flex: 1,
      },
      quoteInfo: {
        flex: 1,
        alignItems: 'flex-end',
      },
      title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10,
      },
      label: {
        fontWeight: 'bold',
        marginBottom: 3,
      },
      value: {
        marginBottom: 5,
      },
      section: {
        marginBottom: 20,
      },
      table: {
        marginTop: 20,
      },
      tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#f0f0f0',
        padding: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
      },
      tableRow: {
        flexDirection: 'row',
        padding: 8,
        borderBottomWidth: 0.5,
        borderBottomColor: '#ccc',
      },
      col1: { flex: 3 },
      col2: { flex: 1, textAlign: 'center' },
      col3: { flex: 1, textAlign: 'right' },
      col4: { flex: 1, textAlign: 'right' },
      col5: { flex: 1, textAlign: 'right' },
      totals: {
        marginTop: 20,
        alignItems: 'flex-end',
      },
      totalRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginBottom: 3,
      },
      totalLabel: {
        width: 100,
        textAlign: 'right',
        marginRight: 10,
      },
      totalValue: {
        width: 80,
        textAlign: 'right',
      },
      grandTotal: {
        fontWeight: 'bold',
        fontSize: 12,
        marginTop: 5,
        paddingTop: 5,
        borderTopWidth: 1,
        borderTopColor: '#000',
      },
      statusBadge: {
        marginTop: 10,
        padding: 5,
        backgroundColor: '#e0e0e0',
        borderRadius: 3,
      },
    });

    // Format date helper
    const formatDate = (date: Date | null) => {
      if (!date) return 'N/A';
      return new Date(date).toLocaleDateString('hr-HR');
    };

    // Create PDF element
    const quoteElement = Document({
      children: [
        Page({
          size: 'A4',
          style: styles.page,
          children: [
            // Header
            View({ style: styles.header, children: [
              View({ style: styles.companyInfo, children: [
                Text({ style: styles.title, children: ['Ponuda'] }),
                Text({ children: [quote.company?.name || ''] }),
                Text({ children: [quote.company?.oib ? `OIB: ${quote.company.oib}` : ''] }),
              ]}),
              View({ style: styles.quoteInfo, children: [
                Text({ style: styles.label, children: ['Broj ponude:'] }),
                Text({ style: styles.value, children: [quote.broj_ponude] }),
                Text({ style: styles.label, children: ['Datum:'] }),
                Text({ style: styles.value, children: [formatDate(quote.datum)] }),
                Text({ style: styles.label, children: ['Rok valjanosti:'] }),
                Text({ style: styles.value, children: [formatDate(quote.rok_valjanosti)] }),
              ]}),
            ]}),

            // Client info
            View({ style: styles.section, children: [
              Text({ style: styles.label, children: ['Klijent:'] }),
              Text({ children: [`${quote.klijent?.ime || ''} ${quote.klijent?.prezime || ''}`] }),
              Text({ children: [quote.klijent?.oib ? `OIB: ${quote.klijent.oib}` : ''] }),
              Text({ children: [quote.klijent?.adresa || ''] }),
              Text({ children: [quote.klijent?.grad || ''] }),
            ]}),

            // Table header
            View({ style: [styles.table, styles.tableHeader], children: [
              Text({ style: styles.col1, children: ['Naziv'] }),
              Text({ style: styles.col2, children: ['Količina'] }),
              Text({ style: styles.col3, children: ['Cijena'] }),
              Text({ style: styles.col4, children: ['PDV %'] }),
              Text({ style: styles.col5, children: ['Ukupno'] }),
            ]}),

            // Table rows
            ...stavke.map((item: any) =>
              View({ style: styles.tableRow, children: [
                Text({ style: styles.col1, children: [item.naziv || ''] }),
                Text({ style: styles.col2, children: [String(item.kolicina || 0)] }),
                Text({ style: styles.col3, children: [`${Number(item.cijena || 0).toFixed(2)} €`] }),
                Text({ style: styles.col4, children: [`${item.pdv_stopa || 25}%`] }),
                Text({ style: styles.col5, children: [`${Number(item.ukupno || 0).toFixed(2)} €`] }),
              ]})
            ),

            // Totals
            View({ style: styles.totals, children: [
              View({ style: [styles.totalRow, styles.grandTotal], children: [
                Text({ style: styles.totalLabel, children: ['UKUPNO:'] }),
                Text({ style: styles.totalValue, children: [`${Number(quote.ukupno || 0).toFixed(2)} €`] }),
              ]}),
            ]}),

            // Status
            View({ style: styles.statusBadge, children: [
              Text({ children: [`Status: ${quote.status || 'draft'}`] }),
            ]}),
          ],
        }),
      ],
    });

    // Render PDF to buffer
    const pdfBuffer = await renderToBuffer(quoteElement);

    // Return PDF response
    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="quote-${quote.broj_ponude}.pdf"`,
        'Cache-Control': 'no-store',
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
