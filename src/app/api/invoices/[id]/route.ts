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
    const session = await auth();
    if (!session?.user?.companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const existing = await prisma.invoice.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

    const body = await request.json();
    const invoice = await prisma.invoice.update({
      where: { id },
      data: {
        broj_racuna: body.broj_racuna ?? existing.broj_racuna,
        datum_izdavanja: body.datum_izdavanja ? new Date(body.datum_izdavanja) : existing.datum_izdavanja,
        datum_dospijeca: body.datum_dospijeca ? new Date(body.datum_dospijeca) : existing.datum_dospijeca,
        stavke: body.stavke ?? existing.stavke,
        ukupno_bez_pdv: body.ukupno_bez_pdv ?? existing.ukupno_bez_pdv,
        pdv_posto: body.pdv_posto ?? existing.pdv_posto,
        pdv_iznos: body.pdv_iznos ?? existing.pdv_iznos,
        ukupno_s_pdv: body.ukupno_s_pdv ?? existing.ukupno_s_pdv,
        status: body.status ?? existing.status,
        napomena: body.napomena ?? existing.napomena,
      },
    });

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
          const amount = Number(invoice.ukupno_s_pdv).toLocaleString("hr-HR", {
            style: "currency",
            currency: "HRK",
          });
          const dueDate = invoice.datum_dospijeca
            ? new Date(invoice.datum_dospijeca).toLocaleDateString("hr-HR")
            : "N/A";

          await resend.emails.send({
            from: `${company?.name || "Optibiz"} <noreply@optibiz.hr>`,
            to: client.email,
            subject: `Nova faktura - #${invoice.broj_racuna}`,
            html: invoiceEmailHtml({
              companyName: company?.name || "Optibiz",
              clientName: `${client.ime} ${client.prezime}`,
              invoiceNumber: invoice.broj_racuna,
              amount,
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
