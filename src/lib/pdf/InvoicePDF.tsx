// src/lib/pdf/InvoicePDF.tsx
// @ts-nocheck
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  companyDetail: {
    marginBottom: 2,
  },
  invoiceInfo: {
    textAlign: 'right',
  },
  invoiceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  invoiceDetail: {
    marginBottom: 2,
  },
  label: {
    color: '#666',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    backgroundColor: '#f0f0f0',
    padding: 4,
  },
  clientInfo: {
    marginBottom: 20,
  },
  table: {
    width: '100%',
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#000',
  },
  tableHeaderCell: {
    fontWeight: 'bold',
    fontSize: 9,
  },
  tableRow: {
    flexDirection: 'row',
    padding: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#ccc',
  },
  tableCell: {
    fontSize: 9,
  },
  colDescription: { flex: 3 },
  colQuantity: { flex: 1, textAlign: 'center' },
  colPrice: { flex: 1.5, textAlign: 'right' },
  colVat: { flex: 1, textAlign: 'center' },
  colTotal: { flex: 1.5, textAlign: 'right' },
  totalsSection: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  totalsBox: {
    width: 200,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  grandTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#000',
    fontWeight: 'bold',
    fontSize: 12,
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
    borderTopWidth: 0.5,
    borderTopColor: '#ccc',
    paddingTop: 10,
  },
  footerText: {
    fontSize: 9,
    color: '#666',
    marginBottom: 2,
  },
  paymentInfo: {
    marginBottom: 10,
  },
});

interface InvoicePDFProps {
  invoice: {
    id: string;
    broj_racuna: string;
    datum_izdavanja: Date | string;
    datum_dospijeca: Date | string | null;
    stavke: Array<{
      naziv: string;
      kolicina: number;
      cijena: number;
      pdv_stopa: number;
      ukupno: number;
      pdv_iznos: number;
    }>;
    ukupno_bez_pdv: number | string;
    pdv_posto: number | string;
    pdv_iznos: number | string;
    ukupno_s_pdv: number | string;
    napomena?: string | null;
  };
  company: {
    name: string;
    oib?: string | null;
    address?: string | null;
    city?: string | null;
  };
  client: {
    ime: string;
    prezime: string;
    oib?: string | null;
    adresa?: string | null;
    grad?: string | null;
  };
}

export function InvoicePDF({ invoice, company, client }: InvoicePDFProps) {
  const formatDate = (date: Date | string | null) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('hr-HR');
  };

  const formatCurrency = (value: number | string) => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return `${num.toFixed(2)} €`;
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{company.name}</Text>
            {company.oib && <Text style={styles.companyDetail}>OIB: {company.oib}</Text>}
            {company.address && <Text style={styles.companyDetail}>{company.address}</Text>}
            {company.city && <Text style={styles.companyDetail}>{company.city}</Text>}
          </View>
          <View style={styles.invoiceInfo}>
            <Text style={styles.invoiceTitle}>RAČUN</Text>
            <Text style={styles.invoiceDetail}>
              <Text style={styles.label}>Broj: </Text>
              {invoice.broj_racuna}
            </Text>
            <Text style={styles.invoiceDetail}>
              <Text style={styles.label}>Datum izdavanja: </Text>
              {formatDate(invoice.datum_izdavanja)}
            </Text>
            <Text style={styles.invoiceDetail}>
              <Text style={styles.label}>Dospijeće: </Text>
              {formatDate(invoice.datum_dospijeca)}
            </Text>
          </View>
        </View>

        {/* Client Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Klijent</Text>
          <View style={styles.clientInfo}>
            <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>
              {client.ime} {client.prezime}
            </Text>
            {client.oib && <Text>OIB: {client.oib}</Text>}
            {client.adresa && <Text>{client.adresa}</Text>}
            {client.grad && <Text>{client.grad}</Text>}
          </View>
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colDescription]}>Opis</Text>
            <Text style={[styles.tableHeaderCell, styles.colQuantity]}>Kol.</Text>
            <Text style={[styles.tableHeaderCell, styles.colPrice]}>Cijena</Text>
            <Text style={[styles.tableHeaderCell, styles.colVat]}>PDV %</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Iznos</Text>
          </View>
          
          {invoice.stavke.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.colDescription]}>{item.naziv}</Text>
              <Text style={[styles.tableCell, styles.colQuantity]}>{item.kolicina}</Text>
              <Text style={[styles.tableCell, styles.colPrice]}>{formatCurrency(item.cijena)}</Text>
              <Text style={[styles.tableCell, styles.colVat]}>{item.pdv_stopa}%</Text>
              <Text style={[styles.tableCell, styles.colTotal]}>{formatCurrency(item.ukupno + item.pdv_iznos)}</Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totalsSection}>
          <View style={styles.totalsBox}>
            <View style={styles.totalsRow}>
              <Text>Osnovica:</Text>
              <Text>{formatCurrency(invoice.ukupno_bez_pdv)}</Text>
            </View>
            <View style={styles.totalsRow}>
              <Text>PDV ({invoice.pdv_posto}%):</Text>
              <Text>{formatCurrency(invoice.pdv_iznos)}</Text>
            </View>
            <View style={styles.grandTotal}>
              <Text>UKUPNO:</Text>
              <Text>{formatCurrency(invoice.ukupno_s_pdv)}</Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.paymentInfo}>
            <Text style={styles.footerText}>
              <Text style={{ fontWeight: 'bold' }}>Informacije za plaćanje: </Text>
              {company.name}
            </Text>
            {company.oib && (
              <Text style={styles.footerText}>OIB primatelja: {company.oib}</Text>
            )}
          </View>
          {invoice.napomena && (
            <Text style={styles.footerText}>
              <Text style={{ fontWeight: 'bold' }}>Napomena: </Text>
              {invoice.napomena}
            </Text>
          )}
          <Text style={styles.footerText}>
            Račun izrađen putem OptiBiz sustava
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export default InvoicePDF;
