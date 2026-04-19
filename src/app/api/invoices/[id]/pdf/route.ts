// src/app/api/invoices/[id]/pdf/route.ts
// @ts-nocheck
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { readFile } from 'fs/promises';
import { join } from 'path';

// Helper function to convert logo URL to base64
async function getLogoBase64(logoUrl: string | null | undefined): Promise<string | null> {
  if (!logoUrl) return null;

  try {
    if (logoUrl.startsWith('/')) {
      // Local file from public directory
      const filepath = join(process.cwd(), 'public', logoUrl);
      const buffer = await readFile(filepath);
      const ext = logoUrl.split('.').pop()?.toLowerCase() || 'png';
      const mimeType = ext === 'svg' || ext === 'svg+xml' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
      return `data:${mimeType};base64,${buffer.toString('base64')}`;
    }
    // External URL - return as is
    return logoUrl;
  } catch (error) {
    console.error('Error loading logo:', error);
    return null;
  }
}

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

    // If not found by UUID, try by invoice number
    if (!invoice) {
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
    }

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // Parse stavke from JSON
    const stavke = Array.isArray(invoice.stavke) ? invoice.stavke : [];
    const formatDate = (date: Date | null) => date ? new Date(date).toLocaleDateString('hr-HR') : 'N/A';

    // Get logo as base64 for PDF
    const logoBase64 = await getLogoBase64(invoice.company?.logo);

    // Generate HTML for PDF
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; font-size: 12px; }
    .header { display: flex; justify-content: space-between; margin-bottom: 30px; }
    .company-info { flex: 1; }
    .invoice-info { flex: 1; text-align: right; }
    .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
    .label { font-weight: bold; margin-bottom: 3px; }
    .value { margin-bottom: 5px; }
    .section { margin-bottom: 20px; }
    table { width: 100%; margin-top: 20px; border-collapse: collapse; }
    th { background-color: #f0f0f0; padding: 8px; text-align: left; border-bottom: 1px solid #000; }
    td { padding: 8px; border-bottom: 1px solid #ccc; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .totals { margin-top: 20px; text-align: right; }
    .total-row { display: flex; justify-content: flex-end; margin-bottom: 3px; }
    .grand-total { font-weight: bold; font-size: 14px; margin-top: 10px; padding-top: 10px; border-top: 1px solid #000; }
    .note { margin-top: 40px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-info">
      <div class="title">Račun</div>
      <div>${invoice.company?.name || ''}</div>
      ${invoice.company?.oib ? `<div>OIB: ${invoice.company.oib}</div>` : ''}
      ${invoice.company?.adresa ? `<div>${invoice.company.adresa}</div>` : ''}
      ${invoice.company?.grad ? `<div>${invoice.company.grad}</div>` : ''}
      ${invoice.company?.email ? `<div>${invoice.company.email}</div>` : ''}
    </div>
    <div class="invoice-info">
      <div class="label">Broj računa:</div>
      <div class="value">${invoice.broj_racuna}</div>
      <div class="label">Datum izdavanja:</div>
      <div class="value">${formatDate(invoice.datum_izdavanja)}</div>
      <div class="label">Datum dospijeća:</div>
      <div class="value">${formatDate(invoice.datum_dospijeca)}</div>
    </div>
  </div>

  <div class="section">
    <div class="label">Klijent:</div>
    <div>${`${(invoice.klijent?.ime || '').trim()} ${(invoice.klijent?.prezime || '').trim()}`.trim()}</div>
    ${invoice.klijent?.oib ? `<div>OIB: ${invoice.klijent.oib}</div>` : ''}
    ${invoice.klijent?.adresa ? `<div>${invoice.klijent.adresa}</div>` : ''}
    ${invoice.klijent?.grad ? `<div>${invoice.klijent.grad}</div>` : ''}
  </div>

  <table>
    <thead>
      <tr>
        <th>Naziv</th>
        <th class="text-center">Količina</th>
        <th class="text-right">Cijena</th>
        <th class="text-center">PDV %</th>
        <th class="text-right">Ukupno</th>
      </tr>
    </thead>
    <tbody>
      ${stavke.map(item => `
        <tr>
          <td>${item.naziv || ''}</td>
          <td class="text-center">${item.kolicina || 0}</td>
          <td class="text-right">${Number(item.cijena || 0).toFixed(2)} €</td>
          <td class="text-center">${item.pdv_stopa || 25}%</td>
          <td class="text-right">${Number(item.ukupno || 0).toFixed(2)} €</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row">
      <span>Ukupno bez PDV: ${Number(invoice.ukupno_bez_pdv || 0).toFixed(2)} €</span>
    </div>
    <div class="total-row">
      <span>PDV (${invoice.pdv_posto || 25}%): ${Number(invoice.pdv_iznos || 0).toFixed(2)} €</span>
    </div>
    <div class="total-row grand-total">
      <span>UKUPNO: ${Number(invoice.ukupno_s_pdv || 0).toFixed(2)} €</span>
    </div>
  </div>

  ${invoice.napomena ? `
    <div class="note">
      <div class="label">Napomena:</div>
      <div>${invoice.napomena}</div>
    </div>
  ` : ''}
</body>
</html>`;

    // Generate PDF using pdfmake (pure JS, no binary dependencies)
    const pdfMake = await import('pdfmake/build/pdfmake');
    const pdfFonts = await import('pdfmake/build/vfs_fonts');
    
    pdfMake.default.vfs = pdfFonts.default.vfs;

    // Build company info stack with optional logo
    const companyInfoStack: any[] = [];

    if (logoBase64) {
      companyInfoStack.push({
        image: logoBase64,
        width: 120,
        margin: [0, 0, 0, 10],
      });
    } else {
      companyInfoStack.push({ text: 'Račun', style: 'title' });
    }

    companyInfoStack.push(
      { text: invoice.company?.name || '', style: 'companyName' },
      invoice.company?.oib ? { text: `OIB: ${invoice.company.oib}` } : {},
      invoice.company?.adresa ? { text: invoice.company.adresa } : {},
      invoice.company?.grad ? { text: invoice.company.grad } : {},
      invoice.company?.email ? { text: invoice.company.email } : {}
    );

    const docDefinition = {
      content: [
        {
          columns: [
            {
              stack: companyInfoStack,
              width: '*',
            },
            {
              stack: [
                ...(logoBase64 ? [{ text: 'Račun', style: 'title' }] : []),
                { text: 'Broj računa:', style: 'label' },
                { text: invoice.broj_racuna, style: 'value' },
                { text: 'Datum izdavanja:', style: 'label' },
                { text: formatDate(invoice.datum_izdavanja), style: 'value' },
                { text: 'Datum dospijeća:', style: 'label' },
                { text: formatDate(invoice.datum_dospijeca), style: 'value' },
              ],
              width: '*',
              alignment: 'right',
            },
          ],
          margin: [0, 0, 0, 20],
        },
        {
          stack: [
            { text: 'Klijent:', style: 'label' },
            { text: `${(invoice.klijent?.ime || '').trim()} ${(invoice.klijent?.prezime || '').trim()}`.trim() },
            invoice.klijent?.oib ? { text: `OIB: ${invoice.klijent.oib}` } : {},
            invoice.klijent?.adresa ? { text: invoice.klijent.adresa } : {},
            invoice.klijent?.grad ? { text: invoice.klijent.grad, margin: [0, 0, 0, 4] } : {},
            invoice.klijent?.email ? { text: invoice.klijent.email } : {},
          ],
          margin: [0, 0, 0, 20],
        },
        {
          table: {
            headerRows: 1,
            widths: ['*', 'auto', 'auto', 'auto', 'auto'],
            body: [
              [
                { text: 'Naziv', style: 'tableHeader' },
                { text: 'Količina', style: 'tableHeader', alignment: 'center' },
                { text: 'Cijena', style: 'tableHeader', alignment: 'right' },
                { text: 'PDV %', style: 'tableHeader', alignment: 'center' },
                { text: 'Ukupno', style: 'tableHeader', alignment: 'right' },
              ],
              ...stavke.map(item => [
                item.naziv || '',
                { text: String(item.kolicina || 0), alignment: 'center' },
                { text: `${Number(item.cijena || 0).toFixed(2)} €`, alignment: 'right' },
                { text: `${item.pdv_stopa || 25}%`, alignment: 'center' },
                { text: `${Number(item.ukupno || 0).toFixed(2)} €`, alignment: 'right' },
              ]),
            ],
          },
          margin: [0, 10, 0, 20],
        },
        {
          stack: [
            { text: `Ukupno bez PDV: ${Number(invoice.ukupno_bez_pdv || 0).toFixed(2)} €`, alignment: 'right' },
            { text: `PDV (${invoice.pdv_posto || 25}%): ${Number(invoice.pdv_iznos || 0).toFixed(2)} €`, alignment: 'right' },
            { text: `UKUPNO: ${Number(invoice.ukupno_s_pdv || 0).toFixed(2)} €`, alignment: 'right', style: 'grandTotal' },
          ],
          margin: [0, 10, 0, 0],
        },
        invoice.napomena ? {
          stack: [
            { text: 'Napomena:', style: 'label', margin: [0, 20, 0, 5] },
            { text: invoice.napomena },
          ],
        } : {},
      ],
      styles: {
        title: { fontSize: 24, bold: true, margin: [0, 0, 0, 10] },
        companyName: { fontSize: 14, bold: true, margin: [0, 5, 0, 2] },
        label: { bold: true, margin: [0, 5, 0, 2] },
        value: { margin: [0, 0, 0, 5] },
        tableHeader: { bold: true, fillColor: '#f0f0f0' },
        grandTotal: { bold: true, fontSize: 14, margin: [0, 5, 0, 0] },
      },
      defaultStyle: { fontSize: 12 },
    };

    const pdfDoc = pdfMake.default.createPdf(docDefinition);
    const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
      pdfDoc.getBuffer((buffer: Buffer) => {
        resolve(buffer);
      });
    });

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="racun-${invoice.broj_racuna}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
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
