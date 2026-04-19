import { z } from 'zod';

export const clientSchema = z.object({
  ime: z.string().min(1, 'Ime je obavezno'),
  prezime: z.string().min(1, 'Prezime je obavezno'),
  email: z.string().email('Nevažeća email adresa').optional().or(z.literal('')),
  telefon: z.string().optional(),
  oib: z.string().length(11, 'OIB mora imati 11 znakova').optional().or(z.literal('')),
  adresa: z.string().optional(),
  grad: z.string().optional(),
});

export const invoiceSchema = z.object({
  klijent_id: z.string().min(1, 'Klijent je obavezan'),
  datum_izdavanja: z.string().or(z.date()),
  datum_dospijeca: z.string().or(z.date()),
  stavke: z.array(z.object({
    naziv: z.string().min(1, 'Naziv stavke je obavezan'),
    kolicina: z.number().positive('Količina mora biti pozitivna'),
    cijena: z.number().min(0, 'Cijena ne može biti negativna'),
  })).min(1, 'Dodajte barem jednu stavku'),
  pdv_stopa: z.number().min(0).max(100),
  valuta: z.string().default('EUR'),
});

export const quoteSchema = z.object({
  klijent_id: z.string().min(1, 'Klijent je obavezan'),
  datum: z.string().or(z.date()),
  stavke: z.array(z.object({
    naziv: z.string().min(1, 'Naziv stavke je obavezan'),
    kolicina: z.number().positive(),
    cijena: z.number().min(0),
  })).min(1, 'Dodajte barem jednu stavku'),
  pdv_stopa: z.number().min(0).max(100),
});

export const expenseSchema = z.object({
  datum: z.string().or(z.date()),
  iznos: z.number().positive('Iznos mora biti pozitivan'),
  pdv: z.number().min(0).max(100),
  ukupno: z.number().positive(),
  kategorija: z.string().min(1, 'Kategorija je obavezna'),
  opis: z.string().optional(),
  dobavljac: z.string().optional(),
});
