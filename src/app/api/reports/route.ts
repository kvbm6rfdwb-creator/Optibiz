import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;

    // Get current and last month date ranges
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    // Revenue calculations
    const paidInvoices = await prisma.invoice.findMany({
      where: {
        company_id: companyId,
        status: "paid",
      },
      select: {
        ukupno_s_pdv: true,
        datum_izdavanja: true,
      },
    });

    const totalRevenue = paidInvoices.reduce((sum, inv) => sum + Number(inv.ukupno_s_pdv || 0), 0);

    const thisMonthRevenue = paidInvoices
      .filter((inv) => {
        const date = new Date(inv.datum_izdavanja);
        return date >= currentMonthStart && date <= currentMonthEnd;
      })
      .reduce((sum, inv) => sum + Number(inv.ukupno_s_pdv || 0), 0);

    const lastMonthRevenue = paidInvoices
      .filter((inv) => {
        const date = new Date(inv.datum_izdavanja);
        return date >= lastMonthStart && date <= lastMonthEnd;
      })
      .reduce((sum, inv) => sum + Number(inv.ukupno_s_pdv || 0), 0);

    // Outstanding (sent/overdue invoices)
    const outstandingInvoices = await prisma.invoice.findMany({
      where: {
        company_id: companyId,
        OR: [{ status: "sent" }, { status: "overdue" }],
      },
      select: {
        ukupno_s_pdv: true,
      },
    });

    const outstanding = outstandingInvoices.reduce(
      (sum, inv) => sum + Number(inv.ukupno_s_pdv || 0),
      0
    );

    // Invoice counts by status
    const invoiceCounts = await prisma.invoice.groupBy({
      by: ["status"],
      where: { company_id: companyId },
      _count: { id: true },
    });

    const invoices = {
      total: await prisma.invoice.count({ where: { company_id: companyId } }),
      draft: invoiceCounts.find((c) => c.status === "draft")?._count.id || 0,
      sent: invoiceCounts.find((c) => c.status === "sent")?._count.id || 0,
      paid: invoiceCounts.find((c) => c.status === "paid")?._count.id || 0,
      overdue: invoiceCounts.find((c) => c.status === "overdue")?._count.id || 0,
      cancelled: invoiceCounts.find((c) => c.status === "cancelled")?._count.id || 0,
    };

    // Quote statistics
    const quoteCounts = await prisma.quote.groupBy({
      by: ["status"],
      where: { company_id: companyId },
      _count: { id: true },
    });

    const accepted = quoteCounts.find((c) => c.status === "accepted")?._count.id || 0;
    const rejected = quoteCounts.find((c) => c.status === "rejected")?._count.id || 0;
    const draftQuotes = quoteCounts.find((c) => c.status === "draft")?._count.id || 0;
    const sentQuotes = quoteCounts.find((c) => c.status === "sent")?._count.id || 0;

    const quotes = {
      total: await prisma.quote.count({ where: { company_id: companyId } }),
      accepted,
      rejected,
      pending: draftQuotes + sentQuotes,
      conversionRate: accepted + rejected > 0 ? (accepted / (accepted + rejected)) * 100 : 0,
    };

    // Client statistics
    const totalClients = await prisma.client.count({
      where: { company_id: companyId },
    });

    const newClientsThisMonth = await prisma.client.count({
      where: {
        company_id: companyId,
        created_at: {
          gte: currentMonthStart,
          lte: currentMonthEnd,
        },
      },
    });

    const clients = {
      total: totalClients,
      newThisMonth: newClientsThisMonth,
    };

    // Recent invoices (last 5)
    const recentInvoices = await prisma.invoice.findMany({
      where: { company_id: companyId },
      orderBy: { created_at: "desc" },
      take: 5,
      include: {
        klijent: {
          select: {
            ime: true,
            prezime: true,
          },
        },
      },
    });

    const recentInvoicesFormatted = recentInvoices.map((inv) => ({
      id: inv.id,
      broj_racuna: inv.broj_racuna,
      clientName: `${inv.klijent?.ime || ""} ${inv.klijent?.prezime || ""}`.trim(),
      status: inv.status,
      ukupno_s_pdv: inv.ukupno_s_pdv,
      datum_izdavanja: inv.datum_izdavanja,
    }));

    // Top clients by invoice value
    const topClientsRaw = await prisma.invoice.groupBy({
      by: ["klijent_id"],
      where: {
        company_id: companyId,
        status: { in: ["paid", "sent", "overdue"] },
      },
      _sum: {
        ukupno_s_pdv: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          ukupno_s_pdv: "desc",
        },
      },
      take: 5,
    });

    const clientIds = topClientsRaw.map((c) => c.klijent_id);
    const clientsData = await prisma.client.findMany({
      where: {
        id: { in: clientIds },
        company_id: companyId,
      },
      select: {
        id: true,
        ime: true,
        prezime: true,
      },
    });

    const topClients = topClientsRaw.map((client) => {
      const clientData = clientsData.find((c) => c.id === client.klijent_id);
      return {
        name: `${clientData?.ime || ""} ${clientData?.prezime || ""}`.trim() || "Nepoznato",
        total: Number(client._sum.ukupno_s_pdv || 0),
        invoiceCount: client._count.id,
      };
    });

    // Monthly revenue for last 6 months
    const monthNames = ["Sij", "Velj", "Ožu", "Tra", "Svi", "Lip", "Srp", "Kol", "Ruj", "Lis", "Stu", "Pro"];
    const monthlyRevenue = [];

    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const monthIndex = monthStart.getMonth();

      const monthInvoices = await prisma.invoice.findMany({
        where: {
          company_id: companyId,
          status: "paid",
          datum_izdavanja: {
            gte: monthStart,
            lte: monthEnd,
          },
        },
        select: {
          ukupno_s_pdv: true,
        },
      });

      const revenue = monthInvoices.reduce((sum, inv) => sum + Number(inv.ukupno_s_pdv || 0), 0);

      const monthInvoiceCount = await prisma.invoice.count({
        where: {
          company_id: companyId,
          datum_izdavanja: {
            gte: monthStart,
            lte: monthEnd,
          },
        },
      });

      monthlyRevenue.push({
        month: monthNames[monthIndex],
        revenue,
        invoiceCount: monthInvoiceCount,
      });
    }

    return NextResponse.json({
      revenue: {
        total: totalRevenue,
        thisMonth: thisMonthRevenue,
        lastMonth: lastMonthRevenue,
        outstanding,
      },
      invoices,
      quotes,
      clients,
      recentInvoices: recentInvoicesFormatted,
      topClients,
      monthlyRevenue,
    });
  } catch (error) {
    console.error("Reports API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch reports data" },
      { status: 500 }
    );
  }
}
