// src/app/(dashboard)/page.tsx
// Server Component dashboard with real data from Prisma

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  FileText,
  CheckSquare,
  Calendar,
  Plus,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

// Types for dashboard data
interface DashboardData {
  clientCount: number;
  invoiceCount: number;
  invoiceRevenue: number;
  pendingTasks: number;
  todayAppointments: number;
  recentInvoices: Array<{
    id: string;
    broj_racuna: string;
    status: string;
    ukupno_s_pdv: number | unknown;
    klijent: { ime: string; prezime: string } | null;
  }>;
  recentClients: Array<{
    id: string;
    ime: string;
    prezime: string;
    email: string | null;
    telefon: string | null;
    created_at: Date;
  }>;
  companyName: string;
  featureFlags: Record<string, boolean>;
}

// Fetch dashboard data directly with Prisma
async function getDashboardData(companyId: string): Promise<DashboardData> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  // Parallel queries for performance
  const [
    clientCount,
    invoiceStats,
    pendingTasks,
    todayAppointments,
    recentInvoices,
    recentClients,
    company,
  ] = await Promise.all([
    // Total clients
    prisma.client.count({
      where: { company_id: companyId },
    }),

    // Invoices this month + revenue
    prisma.invoice.aggregate({
      where: {
        company_id: companyId,
        datum_izdavanja: { gte: startOfMonth },
      },
      _count: { id: true },
      _sum: { ukupno_s_pdv: true },
    }),

    // Pending tasks (not done)
    prisma.task.count({
      where: {
        company_id: companyId,
        kolona: { not: 'done' },
      },
    }),

    // Today's appointments
    prisma.appointment.count({
      where: {
        company_id: companyId,
        datum: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
    }),

    // Last 5 invoices
    prisma.invoice.findMany({
      where: { company_id: companyId },
      orderBy: { created_at: 'desc' },
      take: 5,
      select: {
        id: true,
        broj_racuna: true,
        status: true,
        ukupno_s_pdv: true,
        klijent: {
          select: { ime: true, prezime: true },
        },
      },
    }),

    // Last 5 clients
    prisma.client.findMany({
      where: { company_id: companyId },
      orderBy: { created_at: 'desc' },
      take: 5,
      select: {
        id: true,
        ime: true,
        prezime: true,
        email: true,
        telefon: true,
        created_at: true,
      },
    }),

    // Company info
    prisma.company.findUnique({
      where: { id: companyId },
      select: { name: true, feature_flags: true },
    }),
  ]);

  return {
    clientCount,
    invoiceCount: invoiceStats._count.id,
    invoiceRevenue: Number(invoiceStats._sum.ukupno_s_pdv || 0),
    pendingTasks,
    todayAppointments,
    recentInvoices,
    recentClients,
    companyName: company?.name || '',
    featureFlags: (company?.feature_flags as Record<string, boolean>) || {},
  };
}

// Status badge helper
function InvoiceStatusBadge({ status }: { status: string }) {
  const variants: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'danger'> = {
    draft: 'default',
    sent: 'secondary',
    paid: 'success',
    overdue: 'danger',
    cancelled: 'default',
  };

  const labels: Record<string, string> = {
    draft: 'Nacrt',
    sent: 'Poslan',
    paid: 'Plaćen',
    overdue: 'Dospio',
    cancelled: 'Otkazan',
  };

  return <Badge variant={variants[status] || 'default'}>{labels[status] || status}</Badge>;
}

// KPI Card Component
function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  href,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  color: string;
  href?: string;
}) {
  const content = (
    <Card className={`h-full ${href ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-500">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
          </div>
          <div className={`p-3 rounded-xl ${color}`}>
            <Icon size={24} className="text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}

// Empty State Component
function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-8 text-slate-400">
      <p>{message}</p>
    </div>
  );
}

// Main Dashboard Server Component
export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.companyId) {
    redirect('/login');
  }

  const data = await getDashboardData(session.user.companyId);

  const today = new Date().toLocaleDateString('hr-HR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dobrodošli, {data.companyName}!</h1>
        <p className="text-slate-500 mt-1 capitalize">{today}</p>
      </div>

      {/* Row 1: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Klijenti"
          value={data.clientCount}
          icon={Users}
          color="bg-blue-500"
          href="/clients"
        />
        <KpiCard
          title="Računi (mjesec)"
          value={data.invoiceCount}
          subtitle={`${data.invoiceRevenue.toFixed(2).replace('.', ',')} €`}
          icon={FileText}
          color="bg-emerald-500"
          href="/invoices"
        />
        <KpiCard
          title="Zadaci"
          value={data.pendingTasks}
          subtitle="otvorenih"
          icon={CheckSquare}
          color="bg-purple-500"
          href="/tasks"
        />
        <KpiCard
          title="Termini (danas)"
          value={data.todayAppointments}
          icon={Calendar}
          color="bg-orange-500"
          href="/calendar"
        />
      </div>

      {/* Row 2: Recent Invoices & Recent Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Recent Invoices - 60% */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Nedavni računi</CardTitle>
              <Link
                href="/invoices"
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
              >
                Svi računi <ArrowRight size={16} className="ml-1" />
              </Link>
            </CardHeader>
            <CardContent>
              {data.recentInvoices.length === 0 ? (
                <EmptyState message="Nema računa. Kreirajte prvi račun!" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left py-2 text-sm font-medium text-slate-500">
                          Broj računa
                        </th>
                        <th className="text-left py-2 text-sm font-medium text-slate-500">
                          Klijent
                        </th>
                        <th className="text-right py-2 text-sm font-medium text-slate-500">
                          Iznos
                        </th>
                        <th className="text-left py-2 text-sm font-medium text-slate-500">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentInvoices.map((invoice) => (
                        <tr key={invoice.id} className="border-b border-slate-100 last:border-0">
                          <td className="py-3 text-sm font-medium">{invoice.broj_racuna}</td>
                          <td className="py-3 text-sm text-slate-600">
                            {invoice.klijent
                              ? `${invoice.klijent.ime} ${invoice.klijent.prezime}`
                              : '-'}
                          </td>
                          <td className="py-3 text-sm text-right font-medium">
                            {Number(invoice.ukupno_s_pdv).toFixed(2).replace('.', ',')} €
                          </td>
                          <td className="py-3">
                            <InvoiceStatusBadge status={invoice.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Clients - 40% */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Nedavni klijenti</CardTitle>
              <Link
                href="/clients"
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
              >
                Svi klijenti <ArrowRight size={16} className="ml-1" />
              </Link>
            </CardHeader>
            <CardContent>
              {data.recentClients.length === 0 ? (
                <EmptyState message="Nema klijenata. Dodajte prvog klijenta!" />
              ) : (
                <div className="space-y-4">
                  {data.recentClients.map((client) => (
                    <div key={client.id} className="flex items-start space-x-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <Users size={18} className="text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {client.ime} {client.prezime}
                        </p>
                        <p className="text-xs text-slate-500">
                          {client.email || client.telefon || 'Nema kontakta'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {new Date(client.created_at).toLocaleDateString('hr-HR')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Row 3: Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Brze akcije</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/clients?action=new"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus size={18} className="mr-2" />
            Novi klijent
          </Link>
          <Link
            href="/invoices?action=new"
            className="inline-flex items-center px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors"
          >
            <FileText size={18} className="mr-2" />
            Novi račun
          </Link>
          <Link
            href="/calendar?action=new"
            className="inline-flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg font-medium hover:bg-orange-700 transition-colors"
          >
            <Calendar size={18} className="mr-2" />
            Novi termin
          </Link>
        </div>
      </div>

      {/* Revenue Chart (if has invoices) */}
      {data.invoiceRevenue > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp size={20} className="mr-2 text-emerald-500" />
              Promet ovaj mjesec
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-bold text-slate-900">
                  {data.invoiceRevenue.toFixed(2).replace('.', ',')} €
                </p>
                <p className="text-sm text-slate-500">
                  od {data.invoiceCount} računa
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Prosječan račun</p>
                <p className="text-xl font-semibold">
                  {data.invoiceCount > 0
                    ? (data.invoiceRevenue / data.invoiceCount).toFixed(2).replace('.', ',')
                    : '0,00'} €
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

