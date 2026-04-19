'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Bell, X, AlertCircle, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface OverdueInvoice {
  id: string;
  broj_racuna: string;
  ukupno_s_pdv: number;
  datum_dospijeca: string;
  klijent: {
    ime: string;
    prezime: string;
  };
}

export default function NotificationBell() {
  const [count, setCount] = useState(0);
  const [invoices, setInvoices] = useState<OverdueInvoice[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchOverdueInvoices = async () => {
    try {
      const res = await fetch('/api/invoices?status=overdue&limit=100');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setCount(data.pagination?.total || 0);
      setInvoices(data.data || []);
    } catch (error) {
      console.error('Error fetching overdue invoices:', error);
    }
  };

  useEffect(() => {
    fetchOverdueInvoices();

    // Poll every 5 minutes
    const interval = setInterval(fetchOverdueInvoices, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const calculateDaysOverdue = (datumDospijeca: string) => {
    const dueDate = new Date(datumDospijeca);
    const today = new Date();
    const diffTime = today.getTime() - dueDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('hr-HR', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-200 z-50">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Dospeli računi</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-slate-500">
                <div className="animate-spin w-5 h-5 border-2 border-slate-300 border-t-slate-600 rounded-full mx-auto" />
              </div>
            ) : invoices.length === 0 ? (
              <div className="p-4 text-center text-slate-500">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p>Nema dospjelih računa</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {invoices.slice(0, 5).map((invoice) => {
                  const daysOverdue = calculateDaysOverdue(invoice.datum_dospijeca);
                  return (
                    <div key={invoice.id} className="p-3 hover:bg-slate-50">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {invoice.klijent?.ime} {invoice.klijent?.prezime}
                          </p>
                          <p className="text-xs text-slate-500">
                            {invoice.broj_racuna}
                          </p>
                          <p className="text-xs text-red-600 font-medium mt-1">
                            {daysOverdue} dana kasni
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-slate-900">
                            {formatCurrency(invoice.ukupno_s_pdv)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {invoices.length > 5 && (
                  <div className="p-3 text-center text-sm text-slate-500">
                    +{invoices.length - 5} još dospjelih računa
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-slate-200 bg-slate-50 rounded-b-xl">
            <Link
              href="/invoices?status=overdue"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Pogledaj sve dospjele račune
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
