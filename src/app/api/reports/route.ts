import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const companyId = session.user.companyId;
    const { searchParams } = new URL(request.url);
    
    // Get year param (default: current year)
    const now = new Date();
    const year = parseInt(searchParams.get("year") || now.getFullYear().toString());
    const month = searchParams.get("month") ? parseInt(searchParams.get("month")!) : null;

    // Define date range for the selected year/month
    let startDate: Date;
    let endDate: Date;
    
    if (month) {
      // Specific month
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59);
    } else {
      // Full year
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31, 23, 59, 59);
    }

    // Get all invoices for the period
    const invoices = await prisma.invoice.findMany({
      where: {
        company_id: companyId,
        datum_izdavanja: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        id: true,
        status: true,
        ukupno_s_pdv: true,
        ukupno_bez_pdv: true,
        datum_izdavanja: true,
        klijent_id: true,
        klijent: {
          select: {
            ime: true,
            prezime: true,
          },
        },
      },
    });

    // Calculate summary statistics
    const summary = {
      totalInvoiced: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      totalOverdue: 0,
      totalCancelled: 0,
      invoiceCount: invoices.length,
      paidCount: 0,
      overdueCount: 0,
    };

    invoices.forEach((inv) => {
      const total = Number(inv.ukupno_s_pdv || 0);
      summary.totalInvoiced += total;

      switch (inv.status) {
        case "paid":
          summary.totalPaid += total;
          summary.paidCount++;
          break;
        case "sent":
          summary.totalUnpaid += total;
          break;
        case "overdue":
          summary.totalOverdue += total;
          summary.overdueCount++;
          break;
        case "cancelled":
          summary.totalCancelled += total;
          break;
        case "draft":
          // Drafts don't count toward invoiced totals
          break;
      }
    });

    // Calculate by month (for the full year view)
    const monthNames = ["Sij", "Velj", "Ožu", "Tra", "Svi", "Lip", "Srp", "Kol", "Ruj", "Lis", "Stu", "Pro"];
    const byMonth = monthNames.map((name, idx) => {
      const monthStart = new Date(year, idx, 1);
      const monthEnd = new Date(year, idx + 1, 0, 23, 59, 59);

      const monthInvoices = invoices.filter((inv) => {
        const date = new Date(inv.datum_izdavanja);
        return date >= monthStart && date <= monthEnd;
      });

      const invoiced = monthInvoices.reduce((sum, inv) => sum + Number(inv.ukupno_s_pdv || 0), 0);
      const paid = monthInvoices
        .filter((inv) => inv.status === "paid")
        .reduce((sum, inv) => sum + Number(inv.ukupno_s_pdv || 0), 0);

      return {
        month: name,
        invoiced,
        paid,
        count: monthInvoices.length,
      };
    });

    // Calculate by status
    const byStatus = [
      { status: "Plaćeno", count: 0, total: 0 },
      { status: "Poslano", count: 0, total: 0 },
      { status: "Dospjelo", count: 0, total: 0 },
      { status: "Otkazano", count: 0, total: 0 },
      { status: "Nacrt", count: 0, total: 0 },
    ];

    invoices.forEach((inv) => {
      const total = Number(inv.ukupno_s_pdv || 0);
      switch (inv.status) {
        case "paid":
          byStatus[0].count++;
          byStatus[0].total += total;
          break;
        case "sent":
          byStatus[1].count++;
          byStatus[1].total += total;
          break;
        case "overdue":
          byStatus[2].count++;
          byStatus[2].total += total;
          break;
        case "cancelled":
          byStatus[3].count++;
          byStatus[3].total += total;
          break;
        case "draft":
          byStatus[4].count++;
          byStatus[4].total += total;
          break;
      }
    });

    // Get all expenses for the period
    const expenses = await prisma.expense.findMany({
      where: {
        company_id: companyId,
        datum: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        id: true,
        datum: true,
        ukupno: true,
        kategorija: true,
      },
    });

    // Calculate total expenses
    const totalExpenses = expenses.reduce((sum, exp) => sum + Number(exp.ukupno || 0), 0);

    // Calculate net profit (total paid - total expenses)
    const netProfit = summary.totalPaid - totalExpenses;

    // Calculate expenses by month
    const expensesByMonth = monthNames.map((name, idx) => {
      const monthStart = new Date(year, idx, 1);
      const monthEnd = new Date(year, idx + 1, 0, 23, 59, 59);

      const monthExpenses = expenses.filter((exp) => {
        const date = new Date(exp.datum);
        return date >= monthStart && date <= monthEnd;
      });

      return monthExpenses.reduce((sum, exp) => sum + Number(exp.ukupno || 0), 0);
    });

    // Update byMonth to include expenses
    const byMonthWithExpenses = byMonth.map((month, idx) => ({
      ...month,
      expenses: expensesByMonth[idx],
    }));

    // Calculate top 5 clients
    const clientTotals = new Map<string, { name: string; total: number; count: number }>();

    invoices.forEach((inv) => {
      if (inv.status === "draft" || inv.status === "cancelled") return;
      
      const clientId = inv.klijent_id;
      const clientName = `${inv.klijent?.ime || ""} ${inv.klijent?.prezime || ""}`.trim() || "Nepoznati klijent";
      const total = Number(inv.ukupno_s_pdv || 0);

      if (clientTotals.has(clientId)) {
        const existing = clientTotals.get(clientId)!;
        existing.total += total;
        existing.count++;
      } else {
        clientTotals.set(clientId, { name: clientName, total, count: 1 });
      }
    });

    const topClients = Array.from(clientTotals.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return NextResponse.json({
      summary: {
        ...summary,
        totalExpenses,
        netProfit,
      },
      byMonth: byMonthWithExpenses,
      byStatus,
      topClients,
    });
  } catch (error) {
    console.error("Reports API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch reports data" },
      { status: 500 }
    );
  }
}
