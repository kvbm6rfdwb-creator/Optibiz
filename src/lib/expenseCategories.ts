export const EXPENSE_CATEGORIES = [
  'Ured i administracija',
  'Marketing i oglašavanje',
  'Prijevoz i putni troškovi',
  'Softver i pretplate',
  'Oprema i hardware',
  'Plaće i honorari',
  'Računovodstvo i pravne usluge',
  'Komunikacije',
  'Hrana i reprezentacija',
  'Ostalo',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

// Category badge colors
export function getCategoryBadgeColor(category: string): string {
  switch (category) {
    case 'Softver i pretplate':
    case 'Oprema i hardware':
      return 'bg-blue-100 text-blue-700';
    case 'Plaće i honorari':
    case 'Računovodstvo i pravne usluge':
      return 'bg-green-100 text-green-700';
    case 'Marketing i oglašavanje':
    case 'Prijevoz i putni troškovi':
      return 'bg-amber-100 text-amber-700';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}
