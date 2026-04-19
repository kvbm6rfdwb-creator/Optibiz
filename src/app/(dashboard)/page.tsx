'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users,
  FileText,
  CheckSquare,
  Calendar,
  Plus,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Euro,
  Receipt,
  Clock,
  AlertCircle,
} from 'lucide-react';

// Types
interface DashboardStats {
  revenue: {
    total: number;
    thisMonth: number;
    outstanding: number;
  };
  monthlyExpenses: number;
  counts: {
    clients: number;
    invoices: number;
    paidInvoices: number;
    sentInvoices: number;
    overdueInvoices: number;
    unpaidInvoices: number;
    quotes: number;
    pendingTasks: number;
  };
  recentInvoices: Array<{
    id: string;
    broj_racuna: string;
    status: string;
    ukupno_s_pdv: number;
    datum_izdavanja: string;
    klijent: string;
  }>;
  recentClients: Array<{
    id: string;
    name: string;
    email: string | null;
    created_at: string;
  }>;
}

const formatAmount = (amount: number) =>
  new Intl.NumberFormat('hr-HR', { style: 'currency', currency: 'EUR' }).format(amount);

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

// Skeleton Card for loading
function SkeletonCard() {
  return (
    <Card className="h-full">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-12 w-12 rounded-xl" />
        </div>
      </CardContent>
    </Card>
  );
}

// Empty State Component
function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-8 text-slate-400">
      <p>{message}</p>
    </div>
  );
}

// Main Dashboard Client Component
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await fetch('/api/dashboard');
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard data');
        }
        const data = await response.json();
        setStats(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const today = new Date().toLocaleDateString('hr-HR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          <p className="font-medium">Greška pri učitavanju podataka</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Nadzorna ploča</h1>
        <p className="text-slate-500 mt-1 capitalize">{today}</p>
      </div>

      {/* Row 1: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <KpiCard
              title="Ukupni prihodi"
              value={formatAmount(stats?.revenue.total || 0)}
              icon={Euro}
              color="bg-emerald-500"
              href="/invoices"
            />
            <KpiCard
              title="Prihodi ovaj mjesec"
              value={formatAmount(stats?.revenue.thisMonth || 0)}
              icon={TrendingUp}
              color="bg-blue-500"
              href="/invoices"
            />
            <KpiCard
              title="Ukupno računa"
              value={stats?.counts.invoices || 0}
              icon={FileText}
              color="bg-slate-500"
              href="/invoices"
            />
            <KpiCard
              title="Plaćeno"
              value={stats?.counts.paidInvoices || 0}
              icon={CheckSquare}
              color="bg-emerald-500"
              href="/invoices"
            />
            <KpiCard
              title="Neplaćeno"
              value={stats?.counts.sentInvoices || 0}
              subtitle="Poslano"
              icon={Clock}
              color="bg-amber-500"
              href="/invoices"
            />
            <KpiCard
              title="Dospjelo"
              value={stats?.counts.overdueInvoices || 0}
              subtitle="Zakašnjelo"
              icon={AlertCircle}
              color="bg-red-500"
              href="/invoices"
            />
            <KpiCard
              title="Troškovi ovaj mjesec"
              value={formatAmount(stats?.monthlyExpenses || 0)}
              icon={TrendingDown}
              color="bg-rose-500"
              href="/expenses"
            />
          </>
        )}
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
              {loading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-4 w-20 ml-auto" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                  ))}
                </div>
              ) : stats?.recentInvoices.length === 0 ? (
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
                      {stats?.recentInvoices.map((invoice) => (
                        <tr key={invoice.id} className="border-b border-slate-100 last:border-0">
                          <td className="py-3 text-sm font-medium">{invoice.broj_racuna}</td>
                          <td className="py-3 text-sm text-slate-600">{invoice.klijent}</td>
                          <td className="py-3 text-sm text-right font-medium">
                            {formatAmount(invoice.ukupno_s_pdv)}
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
              {loading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-start space-x-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : stats?.recentClients.length === 0 ? (
                <EmptyState message="Nema klijenata. Dodajte prvog klijenta!" />
              ) : (
                <div className="space-y-4">
                  {stats?.recentClients.map((client) => (
                    <div key={client.id} className="flex items-start space-x-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <Users size={18} className="text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{client.name}</p>
                        <p className="text-xs text-slate-500">{client.email || 'Nema emaila'}</p>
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
            href="/quotes?action=new"
            className="inline-flex items-center px-4 py-2 bg-pink-600 text-white rounded-lg font-medium hover:bg-pink-700 transition-colors"
          >
            <Receipt size={18} className="mr-2" />
            Nova ponuda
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
    </div>
  );
}

