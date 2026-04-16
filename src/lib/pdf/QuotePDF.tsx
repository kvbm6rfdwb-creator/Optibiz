// src/lib/pdf/QuotePDF.tsx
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
  quoteInfo: {
    textAlign: 'right',
  },
  quoteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  quoteDetail: {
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
  validityNotice: {
    marginTop: 20,
    padding: 10,
    backgroundColor: '#f9f9f9',
    borderLeftWidth: 3,
    borderLeftColor: '#333',
  },
});

interface QuotePDFProps {
  quote: {
    id: string;
    broj_ponude: string;
    datum: Date | string;
    rok_valjanosti: Date | string | null;
    stavke: Array<{
      naziv: string;
      kolicina: number;
      cijena: number;
      pdv_stopa?: number;
      ukupno: number;
      pdv_iznos?: number;
    }>;
    ukupno: number | string;
    status: string;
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

export function QuotePDF({ quote, company, client }: QuotePDFProps) {
  const formatDate = (date: Date | string | null) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('hr-HR');
  };

  const formatCurrency = (value: number | string) => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return `${num.toFixed(2)} €`;
  };

  const calculateSubtotal = () => {
    return quote.stavke.reduce((sum, item) => sum + (item.cijena * item.kolicina), 0);
  };

  const calculateVatTotal = () => {
    return quote.stavke.reduce((sum, item) => {
      const itemTotal = item.cijena * item.kolicina;
      const vatRate = item.pdv_stopa || 25;
      return sum + (itemTotal * vatRate / 100);
    }, 0);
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
          <View style={styles.quoteInfo}>
            <Text style={styles.quoteTitle}>PONUDA</Text>
            <Text style={styles.quoteDetail}>
              <Text style={styles.label}>Broj: </Text>
              {quote.broj_ponude}
            </Text>
            <Text style={styles.quoteDetail}>
              <Text style={styles.label}>Datum: </Text>
              {formatDate(quote.datum)}
            </Text>
            <Text style={styles.quoteDetail}>
              <Text style={styles.label}>Rok valjanosti: </Text>
              {formatDate(quote.rok_valjanosti)}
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
          
          {quote.stavke.map((item, index) => {
            const itemTotal = item.cijena * item.kolicina;
            const vatRate = item.pdv_stopa || 25;
            const totalWithVat = itemTotal + (itemTotal * vatRate / 100);
            
            return (
              <View key={index} style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.colDescription]}>{item.naziv}</Text>
                <Text style={[styles.tableCell, styles.colQuantity]}>{item.kolicina}</Text>
                <Text style={[styles.tableCell, styles.colPrice]}>{formatCurrency(item.cijena)}</Text>
                <Text style={[styles.tableCell, styles.colVat]}>{vatRate}%</Text>
                <Text style={[styles.tableCell, styles.colTotal]}>{formatCurrency(totalWithVat)}</Text>
              </View>
            );
          })}
        </View>

        {/* Totals */}
        <View style={styles.totalsSection}>
          <View style={styles.totalsBox}>
            <View style={styles.totalsRow}>
              <Text>Osnovica:</Text>
              <Text>{formatCurrency(calculateSubtotal())}</Text>
            </View>
            <View style={styles.totalsRow}>
              <Text>PDV:</Text>
              <Text>{formatCurrency(calculateVatTotal())}</Text>
            </View>
            <View style={styles.grandTotal}>
              <Text>UKUPNO:</Text>
              <Text>{formatCurrency(quote.ukupno)}</Text>
            </View>
          </View>
        </View>

        {/* Validity Notice */}
        <View style={styles.validityNotice}>
          <Text style={{ fontSize: 9 }}>
            Ova ponuda je valjana do {formatDate(quote.rok_valjanosti)}. 
            Za prihvaćanje ponude molimo kontaktirajte nas.
          </Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Ponuda izrađena putem OptiBiz sustava
          </Text>
          <Text style={styles.footerText}>
            Status: {quote.status === 'draft' ? 'Nacrt' : 
                    quote.status === 'sent' ? 'Poslano' : 
                    quote.status === 'accepted' ? 'Prihvaćeno' : 
                    quote.status === 'rejected' ? 'Odbijeno' : 'Isteklo'}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export default QuotePDF;
