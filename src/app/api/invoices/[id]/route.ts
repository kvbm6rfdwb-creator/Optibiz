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

    const invoice = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
      include: { klijent: true },
    });

    if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    return NextResponse.json(invoice, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch invoice" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    console.log("Invoice PUT body:", JSON.stringify(await request.clone().json(), null, 2));
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const existing = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    const body = await request.json();

    // Build update data only with fields explicitly provided
    const updateData: any = {};

    if (body.broj_racuna !== undefined) updateData.broj_racuna = body.broj_racuna;
    if (body.datum_izdavanja !== undefined) updateData.datum_izdavanja = new Date(body.datum_izdavanja);
    if (body.datum_dospijeca !== undefined) updateData.datum_dospijeca = new Date(body.datum_dospijeca);
    if (body.status !== undefined) updateData.status = body.status;
    if (body.napomena !== undefined) updateData.napomena = body.napomena;

    // Only recalculate totals when stavke is explicitly changed
    if (body.stavke !== undefined) {
      updateData.stavke = body.stavke;
      const subtotal = body.stavke.reduce((sum: number, item: any) => sum + (parseFloat(item.ukupno) || 0), 0);
      const vatTotal = body.stavke.reduce((sum: number, item: any) => sum + (parseFloat(item.pdv_iznos) || 0), 0);
      updateData.ukupno_bez_pdv = subtotal;
      updateData.pdv_iznos = vatTotal;
      updateData.ukupno_s_pdv = subtotal + vatTotal;
    }

    const invoice = await prisma.invoice.update({
      where: { id },
      data: updateData,
    });

    console.log("Updated invoice:", JSON.stringify(invoice, null, 2));

    // Send email if status changed to "sent"
    if (body.status === "sent") {
      try {
        const [client, company] = await Promise.all([
          prisma.client.findFirst({
            where: { id: existing.klijent_id },
            select: { ime: true, prezime: true, email: true },
          }),
          prisma.company.findFirst({
            where: { id: session.user.companyId },
            select: { name: true },
          }),
        ]);

        if (client?.email) {
          const dueDate = invoice.datum_dospijeca
            ? new Date(invoice.datum_dospijeca).toLocaleDateString("hr-HR")
            : "N/A";

          await resend.emails.send({
            from: "OptiBiz <onboarding@resend.dev>",
            to: client.email,
            subject: `Nova faktura - #${invoice.broj_racuna}`,
            html: invoiceEmailHtml({
              companyName: company?.name || "Optibiz",
              clientName: `${client.ime} ${client.prezime}`,
              invoiceNumber: invoice.broj_racuna,
              amount: invoice.ukupno_s_pdv?.toString() ?? '0.00',
              dueDate,
            }),
          });
        }
      } catch (emailError) {
        console.error("Failed to send invoice email:", emailError);
        // Don't fail the API response if email fails
      }
    }

    return NextResponse.json(invoice, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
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
