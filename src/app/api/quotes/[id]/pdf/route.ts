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
      <div>${quote.company?.oib ? `OIB: ${quote.company.oib}` : ''}</div>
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
    <div>${quote.klijent?.ime || ''} ${quote.klijent?.prezime || ''}</div>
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

    // Generate PDF using Puppeteer
    const puppeteer = await import('puppeteer-core');
    const chromium = await import('@sparticuz/chromium');

    const browser = await puppeteer.launch({
      args: chromium.default.args,
      executablePath: await chromium.default.executablePath(),
      headless: chromium.default.headless,
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
    });

    await browser.close();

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
