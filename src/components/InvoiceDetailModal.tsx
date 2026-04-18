'use client';
import { X, Download, CheckCircle, Send } from 'lucide-react';

interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  vat_rate: number;
  total: number;
}

interface Invoice {
  id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string;
  status: string;
  items: InvoiceItem[];
  subtotal: number;
  vat_total: number;
  total: number;
  notes?: string;
  client?: {
    first_name: string;
    last_name: string;
    oib?: string;
    address?: string;
    city?: string;
    email?: string;
  };
}

const statusConfig: Record<string, { label: string; className: string }> = {
  draft:     { label: 'Nacrt',    className: 'bg-slate-100 text-slate-600' },
  sent:      { label: 'Poslano',  className: 'bg-blue-100 text-blue-700' },
  paid:      { label: 'Plaćeno',  className: 'bg-green-100 text-green-700' },
  overdue:   { label: 'Dospjelo', className: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Otkazano', className: 'bg-slate-100 text-slate-400' },
};

export default function InvoiceDetailModal({
  invoice,
  onClose,
  onMarkAsSent,
  onMarkAsPaid,
}: {
  invoice: Invoice;
  onClose: () => void;
  onMarkAsSent?: (id: string) => void;
  onMarkAsPaid?: (id: string) => void;
}) {
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const status = statusConfig[invoice.status] || { label: invoice.status, className: 'bg-slate-100 text-slate-600' };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-semibold text-slate-800">{invoice.invoice_number}</h2>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.className}`}>
              {status.label}
            </span>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Dates and Client */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-slate-500 mb-1">Datum izdavanja</p>
              <p className="text-sm font-medium">{invoice.issue_date ? new Date(invoice.issue_date).toLocaleDateString('hr-HR') : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Datum dospijeća</p>
              <p className="text-sm font-medium">{invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('hr-HR') : '—'}</p>
            </div>
            {invoice.client && (
              <div className="col-span-2">
                <p className="text-xs text-slate-500 mb-1">Klijent</p>
                <p className="text-sm font-medium">{invoice.client.first_name} {invoice.client.last_name}</p>
                {invoice.client.oib && <p className="text-xs text-slate-500">OIB: {invoice.client.oib}</p>}
                {invoice.client.address && <p className="text-xs text-slate-500">{invoice.client.address}, {invoice.client.city}</p>}
                {invoice.client.email && <p className="text-xs text-slate-500">{invoice.client.email}</p>}
              </div>
            )}
          </div>

          {/* Line items */}
          <div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs">
                  <th className="text-left py-2">Naziv</th>
                  <th className="text-center py-2">Kol.</th>
                  <th className="text-right py-2">Cijena</th>
                  <th className="text-right py-2">PDV%</th>
                  <th className="text-right py-2">Ukupno</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="py-2">{item.description}</td>
                    <td className="py-2 text-center">{item.quantity}</td>
                    <td className="py-2 text-right">{Number(item.unit_price).toFixed(2)} €</td>
                    <td className="py-2 text-right">{item.vat_rate}%</td>
                    <td className="py-2 text-right">{Number(item.total).toFixed(2)} €</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-1">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Ukupno bez PDV:</span>
                <span>{Number(invoice.subtotal || 0).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>PDV:</span>
                <span>{Number(invoice.vat_total || 0).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-800 border-t border-slate-200 pt-2 mt-2">
                <span>UKUPNO:</span>
                <span>{Number(invoice.total || 0).toFixed(2)} €</span>
              </div>
            </div>
          </div>

          {/* Note */}
          {invoice.notes && (
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-xs text-slate-500 mb-1">Napomena</p>
              <p className="text-sm text-slate-700">{invoice.notes}</p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between p-6 border-t border-slate-200">
          <div className="flex space-x-2">
            {invoice.status === 'draft' && onMarkAsSent && (
              <button
                onClick={() => { onMarkAsSent(invoice.id); onClose(); }}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                <Send size={16} />
                <span>Pošalji</span>
              </button>
            )}
            {(invoice.status === 'sent' || invoice.status === 'overdue') && onMarkAsPaid && (
              <button
                onClick={() => { onMarkAsPaid(invoice.id); onClose(); }}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
              >
                <CheckCircle size={16} />
                <span>Označi kao plaćeno</span>
              </button>
            )}
          </div>
          <a
            href={`/api/invoices/${invoice.id}/pdf`}
            download
            className="flex items-center space-x-2 px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-sm"
          >
            <Download size={16} />
            <span>Preuzmi PDF</span>
          </a>
        </div>
      </div>
    </div>
  );
}
