// src/app/api/invoices/[id]/pdf/route.ts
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
      invoiceInfo: {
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
      footer: {
        position: 'absolute',
        bottom: 30,
        left: 40,
        right: 40,
        fontSize: 8,
        color: '#666',
        textAlign: 'center',
      },
    });

    // Format date helper
    const formatDate = (date: Date | null) => {
      if (!date) return 'N/A';
      return new Date(date).toLocaleDateString('hr-HR');
    };

    // Create PDF element
    const invoiceElement = Document({
      children: [
        Page({
          size: 'A4',
          style: styles.page,
          children: [
            // Header
            View({ style: styles.header, children: [
              View({ style: styles.companyInfo, children: [
                Text({ style: styles.title, children: ['Račun'] }),
                Text({ children: [invoice.company?.name || ''] }),
                Text({ children: [invoice.company?.oib ? `OIB: ${invoice.company.oib}` : ''] }),
              ]}),
              View({ style: styles.invoiceInfo, children: [
                Text({ style: styles.label, children: ['Broj računa:'] }),
                Text({ style: styles.value, children: [invoice.broj_racuna] }),
                Text({ style: styles.label, children: ['Datum izdavanja:'] }),
                Text({ style: styles.value, children: [formatDate(invoice.datum_izdavanja)] }),
                Text({ style: styles.label, children: ['Datum dospijeća:'] }),
                Text({ style: styles.value, children: [formatDate(invoice.datum_dospijeca)] }),
              ]}),
            ]}),

            // Client info
            View({ style: styles.section, children: [
              Text({ style: styles.label, children: ['Klijent:'] }),
              Text({ children: [`${invoice.klijent?.ime || ''} ${invoice.klijent?.prezime || ''}`] }),
              Text({ children: [invoice.klijent?.oib ? `OIB: ${invoice.klijent.oib}` : ''] }),
              Text({ children: [invoice.klijent?.adresa || ''] }),
              Text({ children: [invoice.klijent?.grad || ''] }),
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
              View({ style: styles.totalRow, children: [
                Text({ style: styles.totalLabel, children: ['Ukupno bez PDV:'] }),
                Text({ style: styles.totalValue, children: [`${Number(invoice.ukupno_bez_pdv || 0).toFixed(2)} €`] }),
              ]}),
              View({ style: styles.totalRow, children: [
                Text({ style: styles.totalLabel, children: [`PDV (${invoice.pdv_posto || 25}%):`] }),
                Text({ style: styles.totalValue, children: [`${Number(invoice.pdv_iznos || 0).toFixed(2)} €`] }),
              ]}),
              View({ style: [styles.totalRow, styles.grandTotal], children: [
                Text({ style: styles.totalLabel, children: ['UKUPNO:'] }),
                Text({ style: styles.totalValue, children: [`${Number(invoice.ukupno_s_pdv || 0).toFixed(2)} €`] }),
              ]}),
            ]}),

            // Footer
            invoice.napomena ? View({ style: { marginTop: 40 }, children: [
              Text({ style: styles.label, children: ['Napomena:'] }),
              Text({ children: [invoice.napomena] }),
            ]}) : null,
          ],
        }),
      ],
    });

    // Render PDF to buffer
    const pdfBuffer = await renderToBuffer(invoiceElement);

    // Return PDF response
    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${invoice.broj_racuna}.pdf"`,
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
