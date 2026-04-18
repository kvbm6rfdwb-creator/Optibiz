// src/app/api/quotes/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { resend } from "@/lib/resend";
import { quoteEmailHtml } from "@/lib/emails/quoteEmail";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const quote = await prisma.quote.findFirst({
      where: { id, company_id: session.user.companyId },
      include: { klijent: true },
    });

    if (!quote) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(quote, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.quote.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await request.json();

    // Validate line items (stavke) if provided
    if (body.stavke !== undefined) {
      if (!Array.isArray(body.stavke) || body.stavke.length === 0) {
        return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
      }

      for (const item of body.stavke) {
        const naziv = item.naziv || item.description || '';
        const kolicina = item.kolicina || item.quantity || 0;
        const cijena = item.cijena || item.unit_price || item.ukupno || 0;

        if (!naziv || naziv.toString().trim() === '') {
          return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
        }
        if (kolicina <= 0) {
          return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
        }
        if (cijena < 0) {
          return NextResponse.json({ error: 'Neispravne stavke ponude' }, { status: 400 });
        }
      }
    }

    const quote = await prisma.quote.update({
      where: { id },
      data: {
        broj_ponude: body.broj_ponude ?? existing.broj_ponude,
        datum: body.datum ? new Date(body.datum) : existing.datum,
        rok_valjanosti: body.rok_valjanosti ? new Date(body.rok_valjanosti) : existing.rok_valjanosti,
        stavke: body.stavke ?? existing.stavke,
        ukupno: body.ukupno ?? existing.ukupno,
        status: body.status ?? existing.status,
        klijent_id: body.klijent_id ?? existing.klijent_id,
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

        if (client?.email && resend) {
          const amount = Number(quote.ukupno).toLocaleString("hr-HR", {
            style: "currency",
            currency: "HRK",
          });
          const validUntil = quote.rok_valjanosti
            ? new Date(quote.rok_valjanosti).toLocaleDateString("hr-HR")
            : "N/A";

          await resend.emails.send({
            from: "OptiBiz <onboarding@resend.dev>",
            to: client.email,
            subject: `Nova ponuda - #${quote.broj_ponude}`,
            html: quoteEmailHtml({
              companyName: company?.name || "Optibiz",
              clientName: `${client.ime} ${client.prezime}`,
              quoteNumber: quote.broj_ponude,
              amount,
              validUntil,
            }),
          });
        }
      } catch (emailError) {
        console.error("Failed to send quote email:", emailError);
        // Don't fail the API response if email fails
      }
    }

    return NextResponse.json(quote, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.quote.findFirst({
      where: { id, company_id: session.user.companyId },
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.quote.delete({ where: { id } });
    return NextResponse.json({ message: "Deleted" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
