// src/app/api/invoices/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { resend } from "@/lib/resend";
import { invoiceEmailHtml } from "@/lib/emails/invoiceEmail";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let invoice = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
      include: { klijent: true },
    });

    if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    // Auto-update to overdue if sent and past due date
    if (invoice.status === 'sent' && invoice.datum_dospijeca && new Date(invoice.datum_dospijeca) < new Date()) {
      invoice = await prisma.invoice.update({
        where: { id: invoice.id },
        data: { status: 'overdue' },
        include: { klijent: true },
      });
    }

    return NextResponse.json(invoice, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch invoice" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.companyId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json();

  try {
    const updateData: Record<string, unknown> = {};

    if (body.status !== undefined) updateData.status = body.status;
    if (body.napomena !== undefined) updateData.napomena = body.napomena;
    if (body.datum_dospijeca !== undefined) updateData.datum_dospijeca = new Date(body.datum_dospijeca);
    if (body.datum_izdavanja !== undefined) updateData.datum_izdavanja = new Date(body.datum_izdavanja);
    if (body.klijent_id !== undefined) updateData.klijent_id = body.klijent_id;

    // Recurring fields
    if (body.is_recurring !== undefined) updateData.is_recurring = body.is_recurring;
    if (body.recurring_period !== undefined) updateData.recurring_period = body.recurring_period;
    if (body.recurring_end !== undefined) updateData.recurring_end = body.recurring_end ? new Date(body.recurring_end) : null;

    if (body.stavke !== undefined) {
      // Validate line items if provided
      if (!Array.isArray(body.stavke) || body.stavke.length === 0) {
        return NextResponse.json({ error: 'Neispravne stavke računa' }, { status: 400 });
      }

      for (const item of body.stavke) {
        const naziv = item.naziv || item.description || '';
        const kolicina = item.kolicina || item.quantity || 0;
        const cijena = item.cijena || item.unit_price || item.ukupno || 0;

        if (!naziv || naziv.toString().trim() === '') {
          return NextResponse.json({ error: 'Neispravne stavke računa' }, { status: 400 });
        }
        if (kolicina <= 0) {
          return NextResponse.json({ error: 'Neispravne stavke računa' }, { status: 400 });
        }
        if (cijena < 0) {
          return NextResponse.json({ error: 'Neispravne stavke računa' }, { status: 400 });
        }
      }

      updateData.stavke = body.stavke;
      const subtotal = body.stavke.reduce((sum: number, item: any) => sum + Number(item.ukupno || 0), 0);
      const vatTotal = body.stavke.reduce((sum: number, item: any) => sum + Number(item.pdv_iznos || 0), 0);
      updateData.ukupno_bez_pdv = subtotal;
      updateData.pdv_iznos = vatTotal;
      updateData.ukupno_s_pdv = subtotal + vatTotal;
    }

    const invoice = await prisma.invoice.update({
      where: { id, company_id: session.user.companyId },
      data: updateData,
    });

    // Send email if status changed to sent
    if (body.status === 'sent') {
      try {
        const client = await prisma.client.findUnique({ where: { id: invoice.klijent_id } });
        const company = await prisma.company.findUnique({ where: { id: session.user.companyId } });
        if (client?.email && company) {
          const { invoiceEmailHtml } = await import('@/lib/emails/invoiceEmail');
          const { resend } = await import('@/lib/resend');
          if (resend) {
            await resend.emails.send({
              from: 'OptiBiz <onboarding@resend.dev>',
              to: client.email,
              subject: `Račun ${invoice.broj_racuna} - ${company.name}`,
              html: invoiceEmailHtml({
                companyName: company.name,
                clientName: `${client.ime} ${client.prezime}`,
                invoiceNumber: invoice.broj_racuna,
                amount: invoice.ukupno_s_pdv?.toString() ?? '0.00',
                dueDate: invoice.datum_dospijeca ? new Date(invoice.datum_dospijeca).toLocaleDateString('hr-HR') : 'N/A',
              }),
            });
          }
        }
      } catch (emailError) {
        console.error('Failed to send invoice email:', emailError);
      }
    }

    return NextResponse.json(invoice);
  } catch (error) {
    console.error('Invoice PUT error:', error);
    return NextResponse.json({ error: 'Failed to update invoice' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const existing = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    await prisma.invoice.delete({ where: { id } });
    return NextResponse.json({ message: "Invoice deleted" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete invoice" }, { status: 500 });
  }
}
