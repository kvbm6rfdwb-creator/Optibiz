// src/app/api/appointments/send-reminder/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { resend } from "@/lib/resend";
import { appointmentReminderHtml } from "@/lib/emails/appointmentEmail";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { appointmentId } = await request.json();
    if (!appointmentId) {
      return NextResponse.json({ error: "Missing appointmentId" }, { status: 400 });
    }

    // Fetch appointment with client
    const appointment = await prisma.appointment.findFirst({
      where: { id: appointmentId, company_id: session.user.companyId },
      include: { klijent: true },
    });

    if (!appointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    if (!appointment.klijent?.email) {
      return NextResponse.json(
        { error: "Client has no email address" },
        { status: 400 }
      );
    }

    // Fetch company
    const company = await prisma.company.findFirst({
      where: { id: session.user.companyId },
      select: { name: true },
    });

    // Format date and time for email
    const date = new Date(appointment.datum).toLocaleDateString("hr-HR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const time = `${appointment.vrijeme_od} - ${appointment.vrijeme_do}`;

    // Send reminder email
    if (!resend) {
      return NextResponse.json(
        { error: "Email service not configured" },
        { status: 503 }
      );
    }

    await resend.emails.send({
      from: "OptiBiz <onboarding@resend.dev>",
      to: appointment.klijent.email,
      subject: `Podsjetnik na termin - ${appointment.naslov}`,
      html: appointmentReminderHtml({
        companyName: company?.name || "Optibiz",
        clientName: `${appointment.klijent.ime} ${appointment.klijent.prezime}`,
        title: appointment.naslov,
        date,
        time,
      }),
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to send reminder:", error);
    return NextResponse.json(
      { error: "Failed to send reminder" },
      { status: 500 }
    );
  }
}
