export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { addMonths } from 'date-fns';
import { Prisma } from '@prisma/client';

interface Invoice {
  id: string;
  company_id: string;
  klijent_id: string;
  stavke: any;
  ukupno_bez_pdv: Prisma.Decimal;
  pdv_posto: Prisma.Decimal;
  pdv_iznos: Prisma.Decimal;
  ukupno_s_pdv: Prisma.Decimal;
  is_recurring: boolean;
  recurring_period: string | null;
  recurring_end: Date | null;
  last_generated: Date | null;
  napomena: string | null;
}

function isDue(invoice: Invoice): boolean {
  if (!invoice.is_recurring) return false;
  if (!invoice.last_generated) return true;
  
  const now = new Date();
  const last = new Date(invoice.last_generated);
  
  // Check if recurring_end is set and has passed
  if (invoice.recurring_end && now > new Date(invoice.recurring_end)) {
    return false;
  }
  
  if (invoice.recurring_period === 'monthly') {
    return now >= addMonths(last, 1);
  }
  if (invoice.recurring_period === 'quarterly') {
    return now >= addMonths(last, 3);
  }
  if (invoice.recurring_period === 'yearly') {
    return now >= addMonths(last, 12);
  }
  return false;
}

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const now = new Date();

    // Fetch all recurring invoices for this company
    const recurringInvoices = await prisma.invoice.findMany({
      where: {
        company_id: companyId,
        is_recurring: true,
        OR: [
          { recurring_end: null },
          { recurring_end: { gt: now } }
        ]
      }
    }) as unknown as Invoice[];

    // Filter to only those that are due
    const dueInvoices = recurringInvoices.filter(isDue);

    const generatedInvoices = [];

    for (const sourceInvoice of dueInvoices) {
      // Generate next invoice number
      const year = new Date().getFullYear();
      const count = await prisma.invoice.count({
        where: { company_id: companyId }
      });
      const broj_racuna = `INV-${year}-${String(count + 1).padStart(4, '0')}`;

      // Calculate due date (15 days from today)
      const datum_dospijeca = new Date();
      datum_dospijeca.setDate(datum_dospijeca.getDate() + 15);

      // Create new invoice copy
      const newInvoice = await prisma.invoice.create({
        data: {
          company_id: sourceInvoice.company_id,
          klijent_id: sourceInvoice.klijent_id,
          broj_racuna: broj_racuna,
          datum_izdavanja: new Date(),
          datum_dospijeca: datum_dospijeca,
          stavke: sourceInvoice.stavke as Prisma.InputJsonValue,
          ukupno_bez_pdv: sourceInvoice.ukupno_bez_pdv,
          pdv_posto: sourceInvoice.pdv_posto,
          pdv_iznos: sourceInvoice.pdv_iznos,
          ukupno_s_pdv: sourceInvoice.ukupno_s_pdv,
          status: 'draft',
          napomena: sourceInvoice.napomena,
          is_recurring: false, // Copy is not recurring
          recurring_period: null,
          recurring_end: null,
          last_generated: null,
        }
      });

      generatedInvoices.push(newInvoice);

      // Update last_generated on source invoice
      await prisma.invoice.update({
        where: { id: sourceInvoice.id },
        data: { last_generated: now }
      });
    }

    return NextResponse.json({
      generated: generatedInvoices.length,
      invoices: generatedInvoices
    }, { status: 200 });

  } catch (error) {
    console.error('Error generating recurring invoices:', error);
    return NextResponse.json({ error: 'Failed to generate recurring invoices' }, { status: 500 });
  }
}
