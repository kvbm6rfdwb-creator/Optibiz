// src/app/(dashboard)/reports/page.tsx
// Reports & Analytics Dashboard - Server Component with Prisma

import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart2, TrendingUp, Users, FileText, CheckCircle,
  Clock, DollarSign, Calendar, ArrowUpRight, ArrowDownRight
} from 'lucide-react';

// Helper to format currency
function formatCurrency(amount: number | string | null | undefined) {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (num === null || num === undefined || isNaN(num)) return '0,00 €';
  return new Intl.NumberFormat('hr-HR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(num);
};

// Helper to get month name
const getMonthName = (date: Date) => {
  return date.toLocaleDateString('hr-HR', { month: 'short' });
};

// Monthly Revenue Bar Chart Component
function MonthlyRevenueChart({ data }: { data: { month: string; revenue: number }[] }) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="space-y-3">
      {data.map((item, index) => (
        <div key={index} className="flex items-center space-x-3">
          <div className="w-12 text-sm text-slate-500 text-right">{item.month}</div>
          <div className="flex-1 h-8 bg-slate-100 rounded-lg overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-lg transition-all duration-500"
              style={{ width: `${(item.revenue / maxRevenue) * 100}%` }}
            />
          </div>
          <div className="w-24 text-sm font-medium text-slate-700">
            {formatCurrency(item.revenue)}
          </div>
        </div>
      ))}
    </div>
  );
}

// KPI Card Component
function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendUp,
  color,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: any;
  trend?: string;
  trendUp?: boolean;
  color: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg ${color}`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm text-slate-500">{title}</p>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {trend && (
          <div className={`flex items-center space-x-1 text-sm ${trendUp ? 'text-emerald-600' : 'text-red-600'}`}>
            {trendUp ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
            <span>{trend}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

// Main Reports Page
export default async function ReportsPage() {
  const session = await auth();

  if (!session?.user?.companyId) {
    redirect('/login');
  }

  const companyId = session.user.companyId;

  // Date calculations
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  // Default values in case queries fail
  let thisMonthRevenue: any = { _sum: { ukupno_s_pdv: null } };
  let lastMonthRevenue: any = { _sum: { ukupno_s_pdv: null } };
  let thisYearRevenue: any = { _sum: { ukupno_s_pdv: null } };
  let outstandingInvoices: any = { _sum: { ukupno_s_pdv: null } };
  let invoiceStats: any[] = [];
  let totalInvoices = 0;
  let topClients: any[] = [];
  let totalClients = 0;
  let newClientsThisMonth = 0;
  let taskStats = [0, 0, 0];
  let totalQuotes = 0;
  let thisMonthCash: any = { _sum: { ukupno: null } };
  let clientsDetails: any[] = [];
  let chartData: { month: string; revenue: number }[] = [];
  let hasError = false;
  let errorMessage = '';

  // Quote stats array
  let quoteStats: any[] = [];

  try {
    // Fetch all data in parallel with individual error handling
    const results = await Promise.allSettled([
      // This month revenue (paid invoices)
      prisma.invoice.aggregate({
        where: {
          company_id: companyId,
          status: 'paid',
          datum_izdavanja: { gte: startOfMonth, lte: endOfMonth },
        },
        _sum: { ukupno_s_pdv: true },
      }),

      // Last month revenue (paid invoices)
      prisma.invoice.aggregate({
        where: {
          company_id: companyId,
          status: 'paid',
          datum_izdavanja: { gte: startOfLastMonth, lte: endOfLastMonth },
        },
        _sum: { ukupno_s_pdv: true },
      }),

      // This year revenue (paid invoices)
      prisma.invoice.aggregate({
        where: {
          company_id: companyId,
          status: 'paid',
          datum_izdavanja: { gte: startOfYear },
        },
        _sum: { ukupno_s_pdv: true },
      }),

      // Outstanding (sent/overdue invoices)
      prisma.invoice.aggregate({
        where: {
          company_id: companyId,
          OR: [
            { status: 'sent' },
            { status: 'overdue' }
          ],
        },
        _sum: { ukupno_s_pdv: true },
      }),

      // Invoice counts by status
      prisma.invoice.groupBy({
        by: ['status'],
        where: { company_id: companyId },
        _count: { id: true },
      }),

      // Total invoices count
      prisma.invoice.count({ where: { company_id: companyId } }),

      // Top 5 clients by total invoice value
      prisma.invoice.groupBy({
        by: ['klijent_id'],
        where: { company_id: companyId },
        _sum: { ukupno_s_pdv: true },
        orderBy: { _sum: { ukupno_s_pdv: 'desc' } },
        take: 5,
      }),

      // Total clients
      prisma.client.count({ where: { company_id: companyId } }),

      // New clients this month
      prisma.client.count({
        where: {
          company_id: companyId,
          created_at: { gte: startOfMonth, lte: endOfMonth },
        },
      }),

      // Task statistics
      Promise.all([
        prisma.task.count({ where: { company_id: companyId } }),
        prisma.task.count({ where: { company_id: companyId, kolona: 'done' } }),
        prisma.task.count({
          where: {
            company_id: companyId,
            rok: { lt: now },
            kolona: { not: 'done' },
          },
        }),
      ]),

      // Quote counts by status
      prisma.quote.groupBy({
        by: ['status'],
        where: { company_id: companyId },
        _count: { id: true },
      }),

      // This month cash register total
      prisma.cashTransaction.aggregate({
        where: {
          company_id: companyId,
          created_at: { gte: startOfMonth },
        },
        _sum: { ukupno: true },
      }),
    ]);

    // Extract successful results
    if (results[0].status === 'fulfilled') thisMonthRevenue = results[0].value;
    if (results[1].status === 'fulfilled') lastMonthRevenue = results[1].value;
    if (results[2].status === 'fulfilled') thisYearRevenue = results[2].value;
    if (results[3].status === 'fulfilled') outstandingInvoices = results[3].value;
    if (results[4].status === 'fulfilled') invoiceStats = results[4].value;
    if (results[5].status === 'fulfilled') totalInvoices = results[5].value;
    if (results[6].status === 'fulfilled') topClients = results[6].value;
    if (results[7].status === 'fulfilled') totalClients = results[7].value;
    if (results[8].status === 'fulfilled') newClientsThisMonth = results[8].value;
    if (results[9].status === 'fulfilled') taskStats = results[9].value;
    if (results[10].status === 'fulfilled') quoteStats = results[10].value;
    const totalQuotes = quoteStats.reduce((sum, q) => sum + q._count.id, 0);
    if (results[11].status === 'fulfilled') thisMonthCash = results[11].value;

    // Check if any query failed
    const failedQueries = results.filter(r => r.status === 'rejected');
    if (failedQueries.length > 0) {
      console.error('Some reports queries failed:', failedQueries);
    }

    // Fetch client details for top clients
    const topClientIds = topClients.map((c) => c.klijent_id);
    if (topClientIds.length > 0) {
      try {
        clientsDetails = await prisma.client.findMany({
          where: { id: { in: topClientIds } },
          select: { id: true, ime: true, prezime: true },
        });
      } catch (e) {
        console.error('Failed to fetch client details:', e);
      }
    }

    // Fetch monthly revenue for last 6 months (for chart)
    try {
      const monthlyRevenueData = await Promise.all(
        Array.from({ length: 6 }, (_, i) => {
          const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
          const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);

          return prisma.invoice.aggregate({
            where: {
              company_id: companyId,
              status: 'paid',
              datum_izdavanja: { gte: monthStart, lte: monthEnd },
            },
            _sum: { ukupno_s_pdv: true },
          }).then((result) => ({
            month: getMonthName(monthDate),
            revenue: Number(result._sum.ukupno_s_pdv || 0),
          }));
        })
      );
      chartData = monthlyRevenueData.reverse();
    } catch (e) {
      console.error('Failed to fetch monthly revenue:', e);
    }
  } catch (error) {
    console.error('Reports page error:', error);
    hasError = true;
    errorMessage = error instanceof Error ? error.message : 'Unknown error';
  }

  // Calculate active tasks (total - done)
  const [totalTasks, completedTasks, overdueTasks] = taskStats;
  const activeTasks = totalTasks - completedTasks;

  // Calculate revenue change percentage
  const thisMonthAmount = Number(thisMonthRevenue._sum.ukupno_s_pdv || 0);
  const lastMonthAmount = Number(lastMonthRevenue._sum.ukupno_s_pdv || 0);
  const revenueChange = lastMonthAmount > 0
    ? ((thisMonthAmount - lastMonthAmount) / lastMonthAmount * 100).toFixed(1)
    : '0';
  const revenueTrendUp = thisMonthAmount >= lastMonthAmount;

  // Map invoice stats
  const invoiceStatusCounts = {
    draft: 0,
    sent: 0,
    paid: 0,
    overdue: 0,
    cancelled: 0,
  };
  invoiceStats.forEach((stat) => {
    invoiceStatusCounts[stat.status as keyof typeof invoiceStatusCounts] = stat._count.id;
  });

  // Quote status counts
  const quoteStatusCounts = {
    draft: 0,
    sent: 0,
    accepted: 0,
    rejected: 0,
  };
  quoteStats.forEach((stat) => {
    quoteStatusCounts[stat.status as keyof typeof quoteStatusCounts] = stat._count.id;
  });

  // Fetch recent invoices
  let recentInvoices: any[] = [];
  try {
    recentInvoices = await prisma.invoice.findMany({
      where: { company_id: companyId },
      orderBy: { created_at: 'desc' },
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
  } catch (e) {
    console.error('Failed to fetch recent invoices:', e);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Izvješća i Analitika</h1>
          <p className="text-slate-500 mt-1">Pregled poslovnih pokazatelja i statistike</p>
        </div>
      </div>

      {/* Quick Stats KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Ukupno prihodi"
          value={formatCurrency(Number(thisYearRevenue._sum.ukupno_s_pdv || 0))}
          subtitle="Ova godina"
          icon={TrendingUp}
          color="bg-blue-500"
        />
        <KPICard
          title="Ovaj mjesec"
          value={formatCurrency(thisMonthAmount)}
          trend={`${revenueChange}%`}
          trendUp={revenueTrendUp}
          icon={DollarSign}
          color="bg-emerald-500"
        />
        <KPICard
          title="Neplaćeno"
          value={formatCurrency(Number(outstandingInvoices._sum.ukupno_s_pdv || 0))}
          subtitle={`${invoiceStatusCounts.sent + invoiceStatusCounts.overdue} računa`}
          icon={FileText}
          color="bg-amber-500"
        />
        <KPICard
          title="Ukupno klijenata"
          value={totalClients.toString()}
          subtitle={`${newClientsThisMonth} novih ovaj mjesec`}
          icon={Users}
          color="bg-purple-500"
        />
      </div>

      {/* Revenue Overview Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Cards */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <span>Pregled Prihoda</span>
          </h2>

          <Card className="p-4 border-l-4 border-l-blue-500">
            <p className="text-sm text-slate-500">Ovaj mjesec</p>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(thisMonthAmount)}
            </p>
            <div className={`flex items-center space-x-1 text-sm mt-1 ${revenueTrendUp ? 'text-emerald-600' : 'text-red-600'}`}>
              {revenueTrendUp ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span>{revenueChange}% od prošlog mjeseca</span>
            </div>
          </Card>

          <Card className="p-4 border-l-4 border-l-purple-500">
            <p className="text-sm text-slate-500">Prošli mjesec</p>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(lastMonthAmount)}
            </p>
          </Card>

          <Card className="p-4 border-l-4 border-l-emerald-500">
            <p className="text-sm text-slate-500">Ova godina</p>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(Number(thisYearRevenue._sum.ukupno_s_pdv || 0))}
            </p>
          </Card>

          {/* Cash Register Summary */}
          <Card className="p-4 border-l-4 border-l-amber-500">
            <p className="text-sm text-slate-500 flex items-center space-x-1">
              <DollarSign size={14} />
              <span>Blagajna ovaj mjesec</span>
            </p>
            <p className="text-2xl font-bold text-slate-900">
              {formatCurrency(Number(thisMonthCash._sum.ukupno || 0))}
            </p>
          </Card>
        </div>

        {/* Monthly Revenue Chart */}
        <Card className="lg:col-span-2 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center space-x-2">
            <BarChart2 className="w-5 h-5 text-blue-600" />
            <span>Mjesečni Prihodi (Zadnjih 6 mjeseci)</span>
          </h2>
          <MonthlyRevenueChart data={chartData} />
        </Card>
      </div>

      {/* Invoice Statistics & Top Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invoice Statistics */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <span>Statistika Računa</span>
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="p-3 bg-slate-50 rounded-lg text-center">
              <Badge variant="outline" className="mb-2">Nacrt</Badge>
              <p className="text-2xl font-bold text-slate-900">{invoiceStatusCounts.draft}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg text-center">
              <Badge variant="default" className="mb-2">Poslano</Badge>
              <p className="text-2xl font-bold text-slate-900">{invoiceStatusCounts.sent}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg text-center">
              <Badge variant="secondary" className="mb-2 bg-emerald-100 text-emerald-700">Plaćeno</Badge>
              <p className="text-2xl font-bold text-slate-900">{invoiceStatusCounts.paid}</p>
            </div>
            <div className="p-3 bg-red-50 rounded-lg text-center">
              <Badge variant="danger" className="mb-2">Dospjelo</Badge>
              <p className="text-2xl font-bold text-slate-900">{invoiceStatusCounts.overdue}</p>
            </div>
            <div className="p-3 bg-slate-100 rounded-lg text-center">
              <Badge variant="secondary" className="mb-2">Otkazano</Badge>
              <p className="text-2xl font-bold text-slate-900">{invoiceStatusCounts.cancelled}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg text-center">
              <span className="text-xs text-slate-500 block mb-1">Ukupno</span>
              <p className="text-2xl font-bold text-slate-900">{totalInvoices}</p>
            </div>
          </div>
        </Card>

        {/* Top Clients */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Top 5 Klijenata (po vrijednosti)</span>
          </h2>

          {topClients.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p>Nema podataka o klijentima</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topClients.map((client, index) => {
                const clientDetail = clientsDetails.find((c) => c.id === client.klijent_id);
                const clientName = `${(clientDetail?.ime || '').trim()} ${(clientDetail?.prezime || '').trim()}`.trim() || 'Nepoznati klijent';

                return (
                  <div key={client.klijent_id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{clientName}</p>
                        <p className="text-xs text-slate-500">
                          {formatCurrency(Number(client._sum.ukupno_s_pdv || 0))} ukupno
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">
                        {formatCurrency(Number(client._sum.ukupno_s_pdv || 0))}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Quote Conversion Rate */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-blue-600" />
          <span>Pretvorba Ponuda</span>
        </h2>
        
        {(() => {
          const accepted = quoteStatusCounts.accepted || 0;
          const rejected = quoteStatusCounts.rejected || 0;
          const conversionRate = accepted + rejected > 0 ? (accepted / (accepted + rejected)) * 100 : 0;
          
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-center flex-1">
                  <p className="text-3xl font-bold text-emerald-600">{accepted}</p>
                  <p className="text-sm text-slate-500">Prihvaćene</p>
                </div>
                <div className="text-center px-4">
                  <p className="text-2xl font-bold text-slate-900">{conversionRate.toFixed(1)}%</p>
                  <p className="text-xs text-slate-500">Stopa pretvorbe</p>
                </div>
                <div className="text-center flex-1">
                  <p className="text-3xl font-bold text-red-600">{rejected}</p>
                  <p className="text-sm text-slate-500">Odbijene</p>
                </div>
              </div>
              
              <div className="h-4 bg-slate-100 rounded-full overflow-hidden flex">
                {accepted + rejected === 0 ? (
                  <div className="h-full bg-slate-300 w-full" />
                ) : (
                  <>
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${conversionRate}%` }}
                    />
                    <div 
                      className="h-full bg-red-500 transition-all duration-500"
                      style={{ width: `${100 - conversionRate}%` }}
                    />
                  </>
                )}
              </div>
            </div>
          );
        })()}
      </Card>

      {/* Recent Invoices */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center space-x-2">
          <FileText className="w-5 h-5 text-blue-600" />
          <span>Nedavni Računi</span>
        </h2>
        
        <div className="space-y-3">
          {recentInvoices.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p>Nema računa</p>
            </div>
          ) : (
            recentInvoices.map((invoice) => (
              <div key={invoice.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-medium text-slate-900">{invoice.broj_racuna}</p>
                  <p className="text-xs text-slate-500">{invoice.clientName}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900">{formatCurrency(Number(invoice.ukupno_s_pdv || 0))}</p>
                  <Badge 
                    variant={invoice.status === 'paid' ? 'secondary' : invoice.status === 'overdue' ? 'danger' : 'default'}
                    className={
                      invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                      invoice.status === 'overdue' ? 'bg-red-100 text-red-700' :
                      'bg-blue-100 text-blue-700'
                    }
                  >
                    {invoice.status === 'paid' ? 'Plaćeno' :
                     invoice.status === 'overdue' ? 'Dospjelo' :
                     invoice.status === 'sent' ? 'Poslano' :
                     invoice.status === 'draft' ? 'Nacrt' : 'Otkazano'}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Task Summary */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-blue-600" />
          <span>Pregled Zadataka</span>
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 rounded-lg text-center">
            <p className="text-sm text-slate-500">Ukupno zadataka</p>
            <p className="text-3xl font-bold text-slate-900">{totalTasks}</p>
          </div>
          <div className="p-4 bg-emerald-50 rounded-lg text-center">
            <p className="text-sm text-slate-500">Završeni</p>
            <p className="text-3xl font-bold text-emerald-600">{completedTasks}</p>
          </div>
          <div className="p-4 bg-amber-50 rounded-lg text-center">
            <p className="text-sm text-slate-500">Aktivni</p>
            <p className="text-3xl font-bold text-amber-600">{activeTasks}</p>
          </div>
          <div className="p-4 bg-red-50 rounded-lg text-center">
            <p className="text-sm text-slate-500">Zakašnjeli</p>
            <p className="text-3xl font-bold text-red-600">{overdueTasks}</p>
          </div>
        </div>
      </Card>

      {/* Footer */}
      <div className="text-center text-sm text-slate-400 pt-4">
        <p>Izvješće generirano: {now.toLocaleDateString('hr-HR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
      </div>
    </div>
  );
}
