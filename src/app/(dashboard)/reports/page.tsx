'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  FileText,
  DollarSign,
  Calendar,
  ChevronDown,
  Download,
  Receipt
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

// Helper to format currency
function formatCurrency(amount: number | null | undefined) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('hr-HR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(num);
}

interface ReportData {
  summary: {
    totalInvoiced: number;
    totalPaid: number;
    totalUnpaid: number;
    totalOverdue: number;
    totalCancelled: number;
    invoiceCount: number;
    paidCount: number;
    overdueCount: number;
    totalExpenses: number;
    netProfit: number;
  };
  byMonth: Array<{
    month: string;
    invoiced: number;
    paid: number;
    expenses: number;
    count: number;
  }>;
  byStatus: Array<{
    status: string;
    count: number;
    total: number;
  }>;
  topClients: Array<{
    name: string;
    total: number;
    count: number;
  }>;
}

// Summary Card Component
function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </Card>
  );
}

export default function ReportsPage() {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const currentYear = new Date().getFullYear();
  const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  useEffect(() => {
    fetchReports();
  }, [selectedYear]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/reports?year=${selectedYear}`);
      if (!response.ok) throw new Error('Failed to fetch reports');
      const reportData = await response.json();
      setData(reportData);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  // Export report as CSV
  const exportCSV = () => {
    if (!data) return;

    const headers = ['Mjesec', 'Fakturirano (EUR)', 'Plaćeno (EUR)', 'Broj računa'];
    const rows = data.byMonth.map(m => [
      m.month,
      m.invoiced.toFixed(2),
      m.paid.toFixed(2),
      m.count.toString()
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `izvjesce-${selectedYear}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-6 h-28 bg-slate-100 rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="p-6 h-96 bg-slate-100 rounded-xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Greška pri učitavanju izvješća</p>
      </div>
    );
  }

  const { summary, byMonth, byStatus, topClients } = data;

  return (
    <div className="space-y-6">
      {/* Header with Year Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Izvješća</h1>
          <p className="text-slate-500 mt-1">Godisnji pregled fakturiranja i naplate</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={exportCSV}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="appearance-none bg-white border border-slate-300 rounded-lg px-4 py-2 pr-10 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}.
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Ukupno fakturirano"
          value={formatCurrency(summary.totalInvoiced)}
          subtitle={`${summary.invoiceCount} računa`}
          icon={TrendingUp}
          color="bg-blue-500"
        />
        <SummaryCard
          title="Plaćeno"
          value={formatCurrency(summary.totalPaid)}
          subtitle={`${summary.paidCount} računa`}
          icon={DollarSign}
          color="bg-emerald-500"
        />
        <SummaryCard
          title="Neplaćeno + Dospjelo"
          value={formatCurrency(summary.totalUnpaid + summary.totalOverdue)}
          subtitle={`${(summary.totalUnpaid + summary.totalOverdue) > 0 ? ((summary.totalUnpaid + summary.totalOverdue) / summary.totalInvoiced * 100).toFixed(1) : '0.0'}% od ukupno`}
          icon={FileText}
          color="bg-amber-500"
        />
        <SummaryCard
          title="Ukupni troškovi"
          value={formatCurrency(summary.totalExpenses)}
          icon={Receipt}
          color="bg-rose-500"
        />
        <SummaryCard
          title="Neto dobit"
          value={formatCurrency(summary.netProfit)}
          subtitle={`${summary.netProfit >= 0 ? 'Profit' : 'Gubitak'}`}
          icon={TrendingDown}
          color={summary.netProfit >= 0 ? 'bg-emerald-500' : 'bg-red-500'}
        />
      </div>

      {/* Monthly Revenue Chart */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Mjesečni prihodi - {selectedYear}.
          </h2>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byMonth} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="month" 
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
              />
              <YAxis 
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                tickFormatter={(value: number) => `€${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip 
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }}
              />
              <Legend />
              <Bar
                dataKey="invoiced"
                name="Fakturirano"
                fill="#64748b"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="paid"
                name="Plaćeno"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="expenses"
                name="Troškovi"
                fill="#f43f5e"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Status Breakdown Table */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          Stanje računa po statusu
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-700">Status</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-slate-700">Broj računa</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-slate-700">Ukupno</th>
              </tr>
            </thead>
            <tbody>
              {byStatus.filter(s => s.count > 0).map((status) => (
                <tr key={status.status} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      status.status === 'Plaćeno' ? 'bg-emerald-100 text-emerald-800' :
                      status.status === 'Poslano' ? 'bg-blue-100 text-blue-800' :
                      status.status === 'Dospjelo' ? 'bg-red-100 text-red-800' :
                      status.status === 'Otkazano' ? 'bg-slate-100 text-slate-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {status.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-sm text-slate-900">{status.count}</td>
                  <td className="py-3 px-4 text-right text-sm font-medium text-slate-900">
                    {formatCurrency(status.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Top 5 Clients Table */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          Top 5 klijenata po fakturiranom iznosu
        </h2>
        {topClients.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p>Nema podataka o klijentima</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-700">Klijent</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-700">Broj računa</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-slate-700">Ukupno fakturirano</th>
                </tr>
              </thead>
              <tbody>
                {topClients.map((client, index) => (
                  <tr key={index} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600">
                          {index + 1}
                        </div>
                        <span className="text-sm font-medium text-slate-900">{client.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right text-sm text-slate-700">{client.count}</td>
                    <td className="py-3 px-4 text-right text-sm font-medium text-slate-900">
                      {formatCurrency(client.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Footer */}
      <div className="text-center text-sm text-slate-400 pt-4">
        <p>Izvješće generirano: {new Date().toLocaleDateString('hr-HR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
      </div>
    </div>
  );
}
