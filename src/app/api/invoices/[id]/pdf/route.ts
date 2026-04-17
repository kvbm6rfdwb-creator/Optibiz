// src/app/api/invoices/[id]/pdf/route.ts
// @ts-nocheck
export const runtime = 'nodejs';

console.log('[MODULE LOAD] Invoice PDF route file loaded');

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  console.log('STEP 0: Starting PDF route function');
  try {
    console.log('STEP 1: Entering PDF route');
    const session = await auth();
    console.log('STEP 2: Auth completed, session:', session ? 'exists' : 'null');
    if (!session?.user?.companyId) {
      console.log('STEP 2a: Unauthorized - no companyId');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    console.log('STEP 3: Got ID:', id);

    // Fetch invoice with related data
    // Try by UUID first, then by invoice number (broj_racuna)
    console.log('STEP 4: Fetching invoice...');
    let invoice = await prisma.invoice.findFirst({
      where: {
        id,
        company_id: session.user.companyId,
      },
      include: {
        klijent: true,
        company: true,
      },
    });
    console.log('STEP 4b: Invoice fetched by UUID:', invoice ? invoice.broj_racuna : 'NOT FOUND');

    // If not found by UUID, try by invoice number
    if (!invoice) {
      console.log('STEP 4a: Not found by UUID, trying broj_racuna...');
      invoice = await prisma.invoice.findFirst({
        where: {
          broj_racuna: id,
          company_id: session.user.companyId,
        },
        include: {
          klijent: true,
          company: true,
        },
      });
      console.log('STEP 4c: Invoice fetched by broj_racuna:', invoice ? invoice.broj_racuna : 'NOT FOUND');
    }

    console.log('STEP 5: Invoice fetched:', invoice ? invoice.broj_racuna : 'NOT FOUND');
    if (!invoice) {
      console.log('STEP 5a: Invoice not found, returning 404');
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // Parse stavke from JSON
    const stavke = Array.isArray(invoice.stavke) ? invoice.stavke : [];
    console.log('STEP 6: Parsed stavke, count:', stavke.length);
    console.log('STEP 6: Parsed stavke, count:', stavke.length);

    // Dynamically import @react-pdf/renderer and React to avoid bundling issues
    console.log('STEP 7: Importing React and @react-pdf/renderer...');
    const React = await import('react');
    const { renderToBuffer, Document, Page, View, Text, StyleSheet } = await import('@react-pdf/renderer');
    console.log('STEP 8: Imports successful');
    console.log('STEP 8: Imports successful');

    let styles;
    try {
      styles = StyleSheet.create({
        page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica' },
        header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
        companyInfo: { flex: 1 },
        invoiceInfo: { flex: 1, alignItems: 'flex-end' },
        title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
        label: { fontWeight: 'bold', marginBottom: 3 },
        value: { marginBottom: 5 },
        section: { marginBottom: 20 },
        table: { marginTop: 20 },
        tableHeader: { flexDirection: 'row', backgroundColor: '#f0f0f0', padding: 8, borderBottomWidth: 1, borderBottomColor: '#000' },
        tableRow: { flexDirection: 'row', padding: 8, borderBottomWidth: 0.5, borderBottomColor: '#ccc' },
        col1: { flex: 3 },
        col2: { flex: 1, textAlign: 'center' },
        col3: { flex: 1, textAlign: 'right' },
        col4: { flex: 1, textAlign: 'right' },
        col5: { flex: 1, textAlign: 'right' },
        totals: { marginTop: 20, alignItems: 'flex-end' },
        totalRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 3 },
        totalLabel: { width: 120, textAlign: 'right', marginRight: 10 },
        totalValue: { width: 80, textAlign: 'right' },
        grandTotal: { fontWeight: 'bold', fontSize: 12, marginTop: 5, paddingTop: 5, borderTopWidth: 1, borderTopColor: '#000' },
        note: { marginTop: 40 },
      });
      console.log('STEP 8: StyleSheet.create successful');
    } catch (styleError) {
      console.error('STEP 8 ERROR in StyleSheet.create:', styleError);
      throw new Error(`StyleSheet.create failed: ${styleError instanceof Error ? styleError.message : String(styleError)}`);
    }

    const formatDate = (date: Date | null) => date ? new Date(date).toLocaleDateString('hr-HR') : 'N/A';
    const e = React.createElement;

    const element = e(Document, null,
      e(Page, { size: 'A4', style: styles.page },
        e(View, { style: styles.header },
          e(View, { style: styles.companyInfo },
            e(Text, { style: styles.title }, 'Račun'),
            e(Text, null, invoice.company?.name || ''),
            e(Text, null, invoice.company?.oib ? `OIB: ${invoice.company.oib}` : ''),
          ),
          e(View, { style: styles.invoiceInfo },
            e(Text, { style: styles.label }, 'Broj računa:'),
            e(Text, { style: styles.value }, invoice.broj_racuna),
            e(Text, { style: styles.label }, 'Datum izdavanja:'),
            e(Text, { style: styles.value }, formatDate(invoice.datum_izdavanja)),
            e(Text, { style: styles.label }, 'Datum dospijeća:'),
            e(Text, { style: styles.value }, formatDate(invoice.datum_dospijeca)),
          ),
        ),
        e(View, { style: styles.section },
          e(Text, { style: styles.label }, 'Klijent:'),
          e(Text, null, `${invoice.klijent?.ime || ''} ${invoice.klijent?.prezime || ''}`),
          invoice.klijent?.oib ? e(Text, null, `OIB: ${invoice.klijent.oib}`) : null,
          invoice.klijent?.adresa ? e(Text, null, invoice.klijent.adresa) : null,
          invoice.klijent?.grad ? e(Text, null, invoice.klijent.grad) : null,
        ),
        e(View, { style: [styles.table, styles.tableHeader] },
          e(Text, { style: styles.col1 }, 'Naziv'),
          e(Text, { style: styles.col2 }, 'Količina'),
          e(Text, { style: styles.col3 }, 'Cijena'),
          e(Text, { style: styles.col4 }, 'PDV %'),
          e(Text, { style: styles.col5 }, 'Ukupno'),
        ),
        ...stavke.map((item: any, i: number) =>
          e(View, { style: styles.tableRow, key: i },
            e(Text, { style: styles.col1 }, item.naziv || ''),
            e(Text, { style: styles.col2 }, String(item.kolicina || 0)),
            e(Text, { style: styles.col3 }, `${Number(item.cijena || 0).toFixed(2)} €`),
            e(Text, { style: styles.col4 }, `${item.pdv_stopa || 25}%`),
            e(Text, { style: styles.col5 }, `${Number(item.ukupno || 0).toFixed(2)} €`),
          )
        ),
        e(View, { style: styles.totals },
          e(View, { style: styles.totalRow },
            e(Text, { style: styles.totalLabel }, 'Ukupno bez PDV:'),
            e(Text, { style: styles.totalValue }, `${Number(invoice.ukupno_bez_pdv || 0).toFixed(2)} €`),
          ),
          e(View, { style: styles.totalRow },
            e(Text, { style: styles.totalLabel }, `PDV (${invoice.pdv_posto || 25}%):`),
            e(Text, { style: styles.totalValue }, `${Number(invoice.pdv_iznos || 0).toFixed(2)} €`),
          ),
          e(View, { style: [styles.totalRow, styles.grandTotal] },
            e(Text, { style: styles.totalLabel }, 'UKUPNO:'),
            e(Text, { style: styles.totalValue }, `${Number(invoice.ukupno_s_pdv || 0).toFixed(2)} €`),
          ),
        ),
        invoice.napomena ? e(View, { style: styles.note },
          e(Text, { style: styles.label }, 'Napomena:'),
          e(Text, null, invoice.napomena),
        ) : null,
      )
    );

    console.log('STEP 9: Creating React element...');
    let element;
    try {
      element = e(Document, null,
        e(Page, { size: 'A4', style: styles.page },
          e(View, { style: styles.header },
            e(View, { style: styles.companyInfo },
              e(Text, { style: styles.title }, 'Račun'),
              e(Text, null, invoice.company?.name || ''),
              e(Text, null, invoice.company?.oib ? `OIB: ${invoice.company.oib}` : ''),
            ),
            e(View, { style: styles.invoiceInfo },
              e(Text, { style: styles.label }, 'Broj računa:'),
              e(Text, { style: styles.value }, invoice.broj_racuna),
              e(Text, { style: styles.label }, 'Datum izdavanja:'),
              e(Text, { style: styles.value }, formatDate(invoice.datum_izdavanja)),
              e(Text, { style: styles.label }, 'Datum dospijeća:'),
              e(Text, { style: styles.value }, formatDate(invoice.datum_dospijeca)),
            ),
          ),
          e(View, { style: styles.section },
            e(Text, { style: styles.label }, 'Klijent:'),
            e(Text, null, `${invoice.klijent?.ime || ''} ${invoice.klijent?.prezime || ''}`),
            invoice.klijent?.oib ? e(Text, null, `OIB: ${invoice.klijent.oib}`) : null,
            invoice.klijent?.adresa ? e(Text, null, invoice.klijent.adresa) : null,
            invoice.klijent?.grad ? e(Text, null, invoice.klijent.grad) : null,
          ),
          e(View, { style: [styles.table, styles.tableHeader] },
            e(Text, { style: styles.col1 }, 'Naziv'),
            e(Text, { style: styles.col2 }, 'Količina'),
            e(Text, { style: styles.col3 }, 'Cijena'),
            e(Text, { style: styles.col4 }, 'PDV %'),
            e(Text, { style: styles.col5 }, 'Ukupno'),
          ),
          ...stavke.map((item: any, i: number) =>
            e(View, { style: styles.tableRow, key: i },
              e(Text, { style: styles.col1 }, item.naziv || ''),
              e(Text, { style: styles.col2 }, String(item.kolicina || 0)),
              e(Text, { style: styles.col3 }, `${Number(item.cijena || 0).toFixed(2)} €`),
              e(Text, { style: styles.col4 }, `${item.pdv_stopa || 25}%`),
              e(Text, { style: styles.col5 }, `${Number(item.ukupno || 0).toFixed(2)} €`),
            )
          ),
          e(View, { style: styles.totals },
            e(View, { style: styles.totalRow },
              e(Text, { style: styles.totalLabel }, 'Ukupno bez PDV:'),
              e(Text, { style: styles.totalValue }, `${Number(invoice.ukupno_bez_pdv || 0).toFixed(2)} €`),
            ),
            e(View, { style: styles.totalRow },
              e(Text, { style: styles.totalLabel }, `PDV (${invoice.pdv_posto || 25}%):`),
              e(Text, { style: styles.totalValue }, `${Number(invoice.pdv_iznos || 0).toFixed(2)} €`),
            ),
            e(View, { style: [styles.totalRow, styles.grandTotal] },
              e(Text, { style: styles.totalLabel }, 'UKUPNO:'),
              e(Text, { style: styles.totalValue }, `${Number(invoice.ukupno_s_pdv || 0).toFixed(2)} €`),
            ),
          ),
          invoice.napomena ? e(View, { style: styles.note },
            e(Text, { style: styles.label }, 'Napomena:'),
            e(Text, null, invoice.napomena),
          ) : null,
        )
      );
      console.log('STEP 9a: React element created successfully');
    } catch (elementError) {
      console.error('STEP 9 ERROR in React.createElement:', elementError);
      throw new Error(`React element creation failed: ${elementError instanceof Error ? elementError.message : String(elementError)}`);
    }

    console.log('STEP 10: Calling renderToBuffer...');
    let pdfBuffer;
    try {
      pdfBuffer = await renderToBuffer(element);
      console.log('STEP 10a: renderToBuffer completed, buffer type:', typeof pdfBuffer, 'isBuffer:', Buffer.isBuffer(pdfBuffer), 'size:', pdfBuffer?.length);
    } catch (renderError) {
      console.error('STEP 10 ERROR in renderToBuffer:', renderError);
      throw new Error(`PDF render failed: ${renderError instanceof Error ? renderError.message : String(renderError)}`);
    }

    // Ensure pdfBuffer is a proper Buffer
    if (!Buffer.isBuffer(pdfBuffer)) {
      pdfBuffer = Buffer.from(pdfBuffer);
    }

    console.log('STEP 11: SUCCESS - Returning PDF with filename:', `racun-${invoice.broj_racuna}.pdf`);
    console.log('STEP 11: SUCCESS - Returning PDF with filename:', `racun-${invoice.broj_racuna}.pdf`);
    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="racun-${invoice.broj_racuna}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('CATCH BLOCK ENTERED - PDF generation failed');
    console.error('CATCH BLOCK ENTERED - PDF generation failed');
    console.error('PDF generation error:', error);
    console.error('Error message:', error instanceof Error ? error.message : String(error));
    console.error('Error stack:', error instanceof Error ? error.stack : 'no stack');
    return new Response(
      JSON.stringify({
        error: 'Failed to generate PDF',
        message: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
