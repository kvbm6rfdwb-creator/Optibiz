'use client';
import { X, Download, CheckCircle, Send } from 'lucide-react';

interface InvoiceItem {
  naziv: string;
  kolicina: number;
  cijena: number;
  pdv_stopa: number;
  ukupno: number;
}

interface Invoice {
  id: string;
  broj_racuna: string;
  datum_izdavanja: string;
  datum_dospijeca: string;
  status: string;
  stavke: InvoiceItem[];
  ukupno_bez_pdv: number;
  pdv_posto: number;
  pdv_iznos: number;
  ukupno_s_pdv: number;
  napomena?: string;
  klijent?: {
    ime: string;
    prezime: string;
    oib?: string;
    adresa?: string;
    grad?: string;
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
  const stavke = Array.isArray(invoice.stavke) ? invoice.stavke : [];
  const status = statusConfig[invoice.status] || { label: invoice.status, className: 'bg-slate-100 text-slate-600' };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div className="flex items-center space-x-3">
            <h2 className="text-xl font-semibold text-slate-800">{invoice.broj_racuna}</h2>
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
              <p className="text-sm font-medium">{invoice.datum_izdavanja ? new Date(invoice.datum_izdavanja).toLocaleDateString('hr-HR') : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Datum dospijeća</p>
              <p className="text-sm font-medium">{invoice.datum_dospijeca ? new Date(invoice.datum_dospijeca).toLocaleDateString('hr-HR') : '—'}</p>
            </div>
            {invoice.klijent && (
              <div className="col-span-2">
                <p className="text-xs text-slate-500 mb-1">Klijent</p>
                <p className="text-sm font-medium">{invoice.klijent.ime} {invoice.klijent.prezime}</p>
                {invoice.klijent.oib && <p className="text-xs text-slate-500">OIB: {invoice.klijent.oib}</p>}
                {invoice.klijent.adresa && <p className="text-xs text-slate-500">{invoice.klijent.adresa}, {invoice.klijent.grad}</p>}
                {invoice.klijent.email && <p className="text-xs text-slate-500">{invoice.klijent.email}</p>}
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
                {stavke.map((item, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="py-2">{item.naziv}</td>
                    <td className="py-2 text-center">{item.kolicina}</td>
                    <td className="py-2 text-right">{Number(item.cijena).toFixed(2)} €</td>
                    <td className="py-2 text-right">{item.pdv_stopa}%</td>
                    <td className="py-2 text-right">{Number(item.ukupno).toFixed(2)} €</td>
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
                <span>{Number(invoice.ukupno_bez_pdv || 0).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>PDV ({invoice.pdv_posto || 25}%):</span>
                <span>{Number(invoice.pdv_iznos || 0).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-800 border-t border-slate-200 pt-2 mt-2">
                <span>UKUPNO:</span>
                <span>{Number(invoice.ukupno_s_pdv || 0).toFixed(2)} €</span>
              </div>
            </div>
          </div>

          {/* Note */}
          {invoice.napomena && (
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-xs text-slate-500 mb-1">Napomena</p>
              <p className="text-sm text-slate-700">{invoice.napomena}</p>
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
