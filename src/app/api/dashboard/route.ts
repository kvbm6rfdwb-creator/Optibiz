export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session?.user?.companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const companyId = session.user.companyId;
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  const [
    totalRevenueResult,
    thisMonthRevenueResult,
    outstandingResult,
    totalClients,
    totalInvoices,
    paidInvoices,
    sentInvoices,
    overdueInvoices,
    totalQuotes,
    pendingTasks,
    recentInvoices,
    recentClients,
    monthlyExpenses,
  ] = await Promise.all([
    // Total revenue from paid invoices
    prisma.invoice.aggregate({
      where: { company_id: companyId, status: 'paid' },
      _sum: { ukupno_s_pdv: true },
    }),
    // This month revenue
    prisma.invoice.aggregate({
      where: {
        company_id: companyId,
        status: 'paid',
        datum_izdavanja: { gte: startOfMonth },
      },
      _sum: { ukupno_s_pdv: true },
    }),
    // Outstanding (sent + overdue)
    prisma.invoice.aggregate({
      where: {
        company_id: companyId,
        status: { in: ['sent', 'overdue'] },
      },
      _sum: { ukupno_s_pdv: true },
    }),
    // Total clients
    prisma.client.count({ where: { company_id: companyId } }),
    // Total invoices
    prisma.invoice.count({ where: { company_id: companyId } }),
    // Paid invoices count
    prisma.invoice.count({
      where: { company_id: companyId, status: 'paid' },
    }),
    // Sent invoices count (excluding overdue)
    prisma.invoice.count({
      where: { company_id: companyId, status: 'sent' },
    }),
    // Overdue invoices count
    prisma.invoice.count({
      where: { company_id: companyId, status: 'overdue' },
    }),
    // Total quotes
    prisma.quote.count({ where: { company_id: companyId } }),
    // Pending tasks
    prisma.task.count({
      where: { company_id: companyId, kolona: { in: ['todo', 'in_progress'] } },
    }),
    // Recent 5 invoices with client
    prisma.invoice.findMany({
      where: { company_id: companyId },
      include: { klijent: true },
      orderBy: { created_at: 'desc' },
      take: 5,
    }),
    // Recent 5 clients
    prisma.client.findMany({
      where: { company_id: companyId },
      orderBy: { created_at: 'desc' },
      take: 5,
    }),
    // Monthly expenses
    prisma.expense.aggregate({
      where: {
        company_id: companyId,
        datum: { gte: startOfMonth },
      },
      _sum: { ukupno: true },
    }),
  ]);

  return NextResponse.json({
    revenue: {
      total: Number(totalRevenueResult._sum?.ukupno_s_pdv || 0),
      thisMonth: Number(thisMonthRevenueResult._sum?.ukupno_s_pdv || 0),
      outstanding: Number(outstandingResult._sum?.ukupno_s_pdv || 0),
    },
    counts: {
      clients: totalClients,
      invoices: totalInvoices,
      paidInvoices,
      sentInvoices,
      overdueInvoices,
      unpaidInvoices: sentInvoices + overdueInvoices,
      quotes: totalQuotes,
      pendingTasks,
    },
    recentInvoices: recentInvoices.map(inv => ({
      id: inv.id,
      broj_racuna: inv.broj_racuna,
      status: inv.status,
      ukupno_s_pdv: Number(inv.ukupno_s_pdv || 0),
      datum_izdavanja: inv.datum_izdavanja,
      klijent: inv.klijent ? `${inv.klijent.ime} ${inv.klijent.prezime}` : 'N/A',
    })),
    recentClients: recentClients.map(c => ({
      id: c.id,
      name: `${c.ime} ${c.prezime}`,
      email: c.email,
      created_at: c.created_at,
    })),
    monthlyExpenses: Number(monthlyExpenses._sum?.ukupno || 0),
  });
}
