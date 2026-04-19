// src/app/api/quotes/[id]/pdf/route.ts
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

    // Fetch quote with related data
    let quote = await prisma.quote.findFirst({
      where: {
        id,
        company_id: session.user.companyId,
      },
      include: {
        klijent: true,
        company: true,
      },
    });

    // If not found by UUID, try by quote number
    if (!quote) {
      quote = await prisma.quote.findFirst({
        where: {
          broj_ponude: id,
          company_id: session.user.companyId,
        },
        include: {
          klijent: true,
          company: true,
        },
      });
    }

    if (!quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 });
    }

    // Parse stavke from JSON
    const stavke = Array.isArray(quote.stavke) ? quote.stavke : [];
    const formatDate = (date: Date | null) => date ? new Date(date).toLocaleDateString('hr-HR') : 'N/A';

    // Get logo as base64 for PDF
    const logoBase64 = await getLogoBase64(quote.company?.logo);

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
    .quote-info { flex: 1; text-align: right; }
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
    .status-badge { margin-top: 20px; padding: 10px; background-color: #e0e0e0; display: inline-block; }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-info">
      <div class="title">Ponuda</div>
      <div>${quote.company?.name || ''}</div>
      ${quote.company?.oib ? `<div>OIB: ${quote.company.oib}</div>` : ''}
      ${quote.company?.adresa ? `<div>${quote.company.adresa}</div>` : ''}
      ${quote.company?.grad ? `<div>${quote.company.grad}</div>` : ''}
      ${quote.company?.email ? `<div>${quote.company.email}</div>` : ''}
    </div>
    <div class="quote-info">
      <div class="label">Broj ponude:</div>
      <div class="value">${quote.broj_ponude}</div>
      <div class="label">Datum:</div>
      <div class="value">${formatDate(quote.datum)}</div>
      <div class="label">Rok valjanosti:</div>
      <div class="value">${formatDate(quote.rok_valjanosti)}</div>
    </div>
  </div>

  <div class="section">
    <div class="label">Klijent:</div>
    <div>${`${(quote.klijent?.ime || '').trim()} ${(quote.klijent?.prezime || '').trim()}`.trim()}</div>
    ${quote.klijent?.oib ? `<div>OIB: ${quote.klijent.oib}</div>` : ''}
    ${quote.klijent?.adresa ? `<div>${quote.klijent.adresa}</div>` : ''}
    ${quote.klijent?.grad ? `<div>${quote.klijent.grad}</div>` : ''}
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
    <div class="total-row grand-total">
      <span>UKUPNO: ${Number(quote.ukupno || 0).toFixed(2)} €</span>
    </div>
  </div>

  <div class="status-badge">
    Status: ${quote.status || 'draft'}
  </div>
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
      companyInfoStack.push({ text: 'Ponuda', style: 'title' });
    }

    companyInfoStack.push(
      { text: quote.company?.name || '', style: 'companyName' },
      quote.company?.oib ? { text: `OIB: ${quote.company.oib}` } : {},
      quote.company?.adresa ? { text: quote.company.adresa } : {},
      quote.company?.grad ? { text: quote.company.grad } : {},
      quote.company?.email ? { text: quote.company.email } : {}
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
                ...(logoBase64 ? [{ text: 'Ponuda', style: 'title' }] : []),
                { text: 'Broj ponude:', style: 'label' },
                { text: quote.broj_ponude, style: 'value' },
                { text: 'Datum:', style: 'label' },
                { text: formatDate(quote.datum), style: 'value' },
                { text: 'Rok valjanosti:', style: 'label' },
                { text: formatDate(quote.rok_valjanosti), style: 'value' },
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
            { text: `${(quote.klijent?.ime || '').trim()} ${(quote.klijent?.prezime || '').trim()}`.trim() },
            quote.klijent?.oib ? { text: `OIB: ${quote.klijent.oib}` } : {},
            quote.klijent?.adresa ? { text: quote.klijent.adresa } : {},
            quote.klijent?.grad ? { text: quote.klijent.grad, margin: [0, 0, 0, 4] } : {},
            quote.klijent?.email ? { text: quote.klijent.email } : {},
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
            { text: `UKUPNO: ${Number(quote.ukupno || 0).toFixed(2)} €`, alignment: 'right', style: 'grandTotal' },
          ],
          margin: [0, 10, 0, 0],
        },
        {
          stack: [
            { text: 'Status:', style: 'label', margin: [0, 20, 0, 5] },
            { text: quote.status || 'draft' },
          ],
        },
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
        'Content-Disposition': `attachment; filename="ponuda-${quote.broj_ponude}.pdf"`,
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
