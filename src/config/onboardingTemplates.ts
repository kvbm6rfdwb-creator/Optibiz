// src/config/onboardingTemplates.ts
// Direct per-industry module mapping - every business gets exactly the modules it needs

import { FeatureFlags } from '../types';

// ============================================================================
// INDUSTRY MODULE MAP - Direct mapping from industry code to exact feature flags
// ============================================================================

export const INDUSTRY_MODULE_MAP: Record<string, FeatureFlags> = {

  // ─── 💆 LJEPOTA I OSOBNA NJEGA ───────────────────────────────────────
  // These sell time slots + charge per service + track product usage
  frizerski_salon:    { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  kozmeticki_salon:   { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  masazni_studio:     { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  manikura_pedikura:  { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  depilacija:         { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  tetovaza_pirsing:   { calendar_booking: true,  tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Tattoo artists track custom design projects AND book appointments
  pranje_rublja:      { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },

  // ─── 🏥 ZDRAVLJE I TERAPIJE ──────────────────────────────────────────
  fizioterapija:      { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  psiholog_terapeut:  { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  stomatolog:         { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Dentist uses dental materials/supplies daily — inventory needed
  osobni_trener:      { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },

  // ─── 📚 EDUKACIJA I PODUČAVANJE ──────────────────────────────────────
  instruktor:         { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  privatne_lekcije:   { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  skola_jezika:       { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Language school has multiple teachers — staff/shift management needed

  // ─── 🔧 GRAĐEVINA I INSTALACIJE ──────────────────────────────────────
  // Contractors work on custom projects with quotes AND need materials inventory
  // AND schedule site visits via calendar
  gradjevina_izvodzac: { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Construction company: manages crew (staff) + materials + quotes + site scheduling
  elektricar:          { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Electrician: schedules visits + quotes + tracks cables/switches (inventory)
  vodoinstalater:      { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Same pattern as electrician
  keramicar:           { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Tracks tiles and grout inventory + project quotes + site scheduling
  bravar_zavarivac:    { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  stolar_namjestaj:    { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Carpenter: schedules client consultations + delivery/installation dates (calendar)
  // + custom furniture quotes (tasks) + wood/material inventory + helpers (staff)
  vrtlar_pejzaz:       { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Landscaper: schedules garden visits + project quotes + plants/tools inventory + seasonal workers
  arhitekt:            { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Architect: client meetings + project proposals — no physical materials to track

  // ─── 🔩 SERVISNE RADIONICE ───────────────────────────────────────────
  auto_mehicar:        { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Auto shop: books service + repair quote + spare parts + mechanics (staff)
  bicikl_servis:       { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  elektronika_servis:  { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Tracks screens, batteries, components as spare parts inventory
  bijela_tehnika_servis: { calendar_booking: true, tasks_quotes: true, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  autopraonica:        { calendar_booking: true, tasks_quotes: false, cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Car wash: books time slots + charges flat fee — NO spare parts, NO repair quotes

  // ─── 💻 IT I DIGITALNE USLUGE ────────────────────────────────────────
  it_programiranje:    { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // IT company: client meetings + project management + dev team scheduling
  web_dizajn:          { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  graficki_dizajner:   { calendar_booking: false, tasks_quotes: true, cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Graphic designer: delivers files per project — no appointment slots needed
  fotograf_video:      { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Photographer MUST book shooting dates (calendar) AND manage editing projects
  kreativne_usluge:    { calendar_booking: false, tasks_quotes: true, cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  prevodilacke_usluge: { calendar_booking: false, tasks_quotes: true, cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Translator delivers documents per project — no appointments, no cash register

  // ─── 📊 POSLOVNE I STRUČNE USLUGE ────────────────────────────────────
  marketing_agencija:  { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Agency: client meetings + campaign projects + team of marketers
  event_menadzment:    { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Event manager: event date is critical (calendar) + planning tasks + event crew
  odvjetnik:           { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Lawyer: client appointments + court dates (calendar) + case management (tasks)
  knjigovodstvo:       { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Accountant: tax deadline meetings (calendar) + client work (tasks)
  poslovno_savjetovanje: { calendar_booking: true, tasks_quotes: true, cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  turisticka_agencija: { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Travel agency: books trip dates (calendar) + travel packages (quotes) + sells packages (cash)
  nekretninska_agencija: { calendar_booking: true, tasks_quotes: true, cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Real estate: property viewings (calendar) + deal management (tasks) — commission only, no cash register
  ciscenje_prostora:   { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Cleaning company: schedules recurring visits + service contracts + cleaning supplies inventory + cleaning crews
  catering:            { calendar_booking: true, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Catering: each event has a date (calendar) + custom menu quote + event crew (staff)

  // ─── 🛍️ MALOPRODAJA I TRGOVINA ───────────────────────────────────────
  maloprodaja_opca:    { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  online_trgovina:     { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  cvjecarnica:         { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  pet_shop:            { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  knjizara_papirnica:  { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  mesnica_ribarnica:   { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  pekara:              { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },

  // ─── 🌾 POLJOPRIVREDA I PREHRAMBENA PROIZVODNJA ──────────────────────
  opg:                 { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: true,  tables_kitchen: false, rooms_housekeeping: false },
  vinarija_pivovara:   { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: true,  tables_kitchen: false, rooms_housekeeping: false },
  prehrambena_proizvodnja: { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true, production_quality: true, tables_kitchen: false, rooms_housekeeping: false },
  opca_proizvodnja:    { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: true,  tables_kitchen: false, rooms_housekeeping: false },
  tekstilna_proizvodnja: { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true, production_quality: true,  tables_kitchen: false, rooms_housekeeping: false },
  drvna_industrija:    { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: true,  tables_kitchen: false, rooms_housekeeping: false },

  // ─── 🍽️ UGOSTITELJSTVO ───────────────────────────────────────────────
  restoran:            { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: true,  rooms_housekeeping: false },
  caffe_bar:           { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: true,  rooms_housekeeping: false },
  caffe_slasticarnica: { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: true,  rooms_housekeeping: false },
  pizzeria:            { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: true,  rooms_housekeeping: false },
  fast_food:           { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: true,  rooms_housekeeping: false },
  pivnica_pub:         { calendar_booking: false, tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: true,  rooms_housekeeping: false },

  // ─── 🏨 SMJEŠTAJ I SPORT ─────────────────────────────────────────────
  hotel:               { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: true  },
  apartmani:           { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: true  },
  // Small apartment rental: usually owner-managed, no staff shifts needed
  hostel:              { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: true  },
  fitness_centar:      { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true, resources_shifts: true,  production_quality: false, tables_kitchen: false, rooms_housekeeping: false },

  // ─── 🚚 TRANSPORT I LOGISTIKA ────────────────────────────────────────
  prijevoz_robe:       { calendar_booking: false, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: true, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Freight: job quotes + driver/vehicle shift management
  dostava_kurir:       { calendar_booking: false, tasks_quotes: true,  cash_register_inventory: false, resources_shifts: true, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  taxi_prijevoz:       { calendar_booking: true,  tasks_quotes: false, cash_register_inventory: true,  resources_shifts: true, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Taxi: ride scheduling + charge per ride + driver shifts. NO formal quotes.
  selidbe:             { calendar_booking: true,  tasks_quotes: true,  cash_register_inventory: false, resources_shifts: true, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Moving company: schedule moving date (calendar) + quote per job + crew management
  kombi_prijevoz:      { calendar_booking: true,  tasks_quotes: true,  cash_register_inventory: false, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
  // Van hire: schedule job + quote — usually solo operator

  // ─── 🗂️ OSTALO ───────────────────────────────────────────────────────
  ostalo:              { calendar_booking: true,  tasks_quotes: true,  cash_register_inventory: true,  resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
};

// ============================================================================
// GROUPED INDUSTRIES FOR UI DISPLAY (without template letters)
// ============================================================================

export interface Industry {
  code: string;
  label: string;
}

export interface IndustryGroup {
  groupLabel: string;
  industries: Industry[];
}

export const GROUPED_INDUSTRIES: IndustryGroup[] = [
  {
    groupLabel: "💆 Ljepota i osobna njega",
    industries: [
      { code: "frizerski_salon", label: "Frizerski salon" },
      { code: "kozmeticki_salon", label: "Kozmetički salon" },
      { code: "masazni_studio", label: "Masažni studio" },
      { code: "manikura_pedikura", label: "Manikura i pedikura" },
      { code: "depilacija", label: "Depilacija" },
      { code: "tetovaza_pirsing", label: "Tetovaža i pirsing" },
      { code: "pranje_rublja", label: "Pranje rublja / Kemijska čistionica" },
    ]
  },
  {
    groupLabel: "🏥 Zdravlje i terapije",
    industries: [
      { code: "fizioterapija", label: "Fizioterapija" },
      { code: "psiholog_terapeut", label: "Psiholog / Terapeut" },
      { code: "stomatolog", label: "Stomatolog / Dentalna klinika" },
      { code: "osobni_trener", label: "Osobni trener (samostalni)" },
    ]
  },
  {
    groupLabel: "📚 Edukacija i podučavanje",
    industries: [
      { code: "instruktor", label: "Instruktor (vožnja, jezik, sport...)" },
      { code: "privatne_lekcije", label: "Privatne lekcije / Podučavanje" },
      { code: "skola_jezika", label: "Škola stranih jezika" },
    ]
  },
  {
    groupLabel: "🔧 Građevina i instalacije",
    industries: [
      { code: "gradjevina_izvodzac", label: "Građevina / Izvođač radova" },
      { code: "elektricar", label: "Električar" },
      { code: "vodoinstalater", label: "Vodoinstalater" },
      { code: "keramicar", label: "Keramičar / Podopolagač" },
      { code: "bravar_zavarivac", label: "Bravar / Zavarivač" },
      { code: "stolar_namjestaj", label: "Stolar / Namještaj po mjeri" },
      { code: "vrtlar_pejzaz", label: "Vrtlar / Krajobrazni dizajn" },
      { code: "arhitekt", label: "Arhitekt / Projektant" },
    ]
  },
  {
    groupLabel: "🔩 Servisne radionice",
    industries: [
      { code: "auto_mehicar", label: "Auto mehaničar" },
      { code: "bicikl_servis", label: "Bicikl servis" },
      { code: "elektronika_servis", label: "Elektronika / Servis mobitela" },
      { code: "bijela_tehnika_servis", label: "Servis bijele tehnike / Kućanskih aparata" },
      { code: "autopraonica", label: "Autopraonica" },
    ]
  },
  {
    groupLabel: "💻 IT i digitalne usluge",
    industries: [
      { code: "it_programiranje", label: "IT usluge / Programiranje" },
      { code: "web_dizajn", label: "Web dizajn / Razvoj" },
      { code: "graficki_dizajner", label: "Grafički dizajner / Tiskarstvo" },
      { code: "fotograf_video", label: "Fotograf / Video produkcija" },
      { code: "kreativne_usluge", label: "Kreativne usluge / Ilustracija" },
    ]
  },
  {
    groupLabel: "📊 Poslovne i stručne usluge",
    industries: [
      { code: "marketing_agencija", label: "Marketing agencija" },
      { code: "event_menadzment", label: "Event menadžment" },
      { code: "odvjetnik", label: "Odvjetnik / Pravne usluge" },
      { code: "knjigovodstvo", label: "Knjigovodstvo / Računovodstvo" },
      { code: "poslovno_savjetovanje", label: "Poslovno savjetovanje" },
      { code: "turisticka_agencija", label: "Turistička agencija" },
      { code: "nekretninska_agencija", label: "Nekretninska agencija" },
      { code: "prevodilacke_usluge", label: "Prevodilačke usluge" },
      { code: "ciscenje_prostora", label: "Čišćenje i održavanje prostora" },
      { code: "catering", label: "Catering" },
    ]
  },
  {
    groupLabel: "🛍️ Maloprodaja i trgovina",
    industries: [
      { code: "maloprodaja_opca", label: "Maloprodaja (odjeća, obuća, mješovita roba)" },
      { code: "online_trgovina", label: "Online trgovina / Web shop" },
      { code: "cvjecarnica", label: "Cvjećarnica" },
      { code: "pet_shop", label: "Pet shop" },
      { code: "knjizara_papirnica", label: "Knjižara / Papirnica" },
      { code: "mesnica_ribarnica", label: "Mesnica / Ribarnica" },
      { code: "pekara", label: "Pekara (prodaja, bez konzumacije)" },
    ]
  },
  {
    groupLabel: "🌾 Poljoprivreda i prehrambena proizvodnja",
    industries: [
      { code: "opg", label: "OPG (Poljoprivredno gospodarstvo)" },
      { code: "vinarija_pivovara", label: "Vinarija / Pivovara / Destilerija" },
      { code: "prehrambena_proizvodnja", label: "Prehrambena proizvodnja" },
      { code: "opca_proizvodnja", label: "Opća industrijska proizvodnja" },
      { code: "tekstilna_proizvodnja", label: "Tekstilna / Odjevna industrija" },
      { code: "drvna_industrija", label: "Drvna industrija (serijska proizvodnja)" },
    ]
  },
  {
    groupLabel: "🍽️ Ugostiteljstvo",
    industries: [
      { code: "restoran", label: "Restoran" },
      { code: "caffe_bar", label: "Caffe bar" },
      { code: "caffe_slasticarnica", label: "Caffe slastičarnica (s konzumacijom)" },
      { code: "pizzeria", label: "Pizzeria" },
      { code: "fast_food", label: "Fast food / Burger bar" },
      { code: "pivnica_pub", label: "Pivnica / Pub" },
    ]
  },
  {
    groupLabel: "🏨 Smještaj i sport",
    industries: [
      { code: "hotel", label: "Hotel" },
      { code: "apartmani", label: "Apartmani / Sobe za iznajmljivanje" },
      { code: "hostel", label: "Hostel" },
      { code: "fitness_centar", label: "Fitness centar / Teretana" },
    ]
  },
  {
    groupLabel: "🚚 Transport i logistika",
    industries: [
      { code: "prijevoz_robe", label: "Prijevoz robe / Teretni transport" },
      { code: "dostava_kurir", label: "Dostava / Kurirske usluge" },
      { code: "taxi_prijevoz", label: "Taxi / Prijevoz putnika" },
      { code: "selidbe", label: "Selidbe" },
      { code: "kombi_prijevoz", label: "Kombi prijevoz (manji prijevoz, po narudžbi)" },
    ]
  },
  {
    groupLabel: "🗂️ Ostalo",
    industries: [
      { code: "ostalo", label: "Ostalo / Nije navedeno" },
    ]
  },
];

// ============================================================================
// HELPER FUNCTIONS - Updated to use INDUSTRY_MODULE_MAP directly
// ============================================================================

export function getIndustryByCode(code: string): Industry | undefined {
  for (const group of GROUPED_INDUSTRIES) {
    const industry = group.industries.find((ind) => ind.code === code);
    if (industry) return industry;
  }
  return undefined;
}

export function getFlagsForIndustry(code: string): FeatureFlags {
  return INDUSTRY_MODULE_MAP[code] || INDUSTRY_MODULE_MAP['ostalo'];
}

export function isCalendarRecommendedForIndustry(industryCode: string): boolean {
  const flags = getFlagsForIndustry(industryCode);
  return flags.calendar_booking;
}

export function isQuotesRecommendedForIndustry(industryCode: string): boolean {
  const flags = getFlagsForIndustry(industryCode);
  return flags.tasks_quotes;
}

export function isCashRegisterRecommendedForIndustry(industryCode: string): boolean {
  const flags = getFlagsForIndustry(industryCode);
  return flags.cash_register_inventory;
}

export function isResourcesRecommendedForIndustry(industryCode: string): boolean {
  const flags = getFlagsForIndustry(industryCode);
  return flags.resources_shifts;
}

export function isProductionRecommendedForIndustry(industryCode: string): boolean {
  const flags = getFlagsForIndustry(industryCode);
  return flags.production_quality;
}

export function isTablesKitchenRecommendedForIndustry(industryCode: string): boolean {
  const flags = getFlagsForIndustry(industryCode);
  return flags.tables_kitchen;
}

export function isRoomsHousekeepingRecommendedForIndustry(industryCode: string): boolean {
  const flags = getFlagsForIndustry(industryCode);
  return flags.rooms_housekeeping;
}

// Legacy exports for backwards compatibility (deprecated)
export const TEMPLATE_IDS = {
  CALENDAR_BOOKING: 'template_1',
  TASKS_QUOTES: 'template_2',
  CASH_REGISTER_INVENTORY: 'template_3',
  REPAIR_SHOP_HYBRID: 'template_3_hybrid',
  RESOURCES_SHIFTS: 'template_4',
} as const;

export const TEMPLATE_FLAGS: Record<string, FeatureFlags> = {
  // Kept for compatibility but no longer used
  I: { calendar_booking: true, tasks_quotes: true, cash_register_inventory: true, resources_shifts: false, production_quality: false, tables_kitchen: false, rooms_housekeeping: false },
};

export const industryToTemplateMap: Record<string, string> = {};

export function getTemplateForIndustry(code: string): string {
  return 'I';
}

export function getTemplateIdForIndustry(industryCode: string): string {
  return TEMPLATE_IDS.CALENDAR_BOOKING;
}

export function isRepairShopIndustry(industryCode: string): boolean {
  return false;
}

export function getDefaultFeatureFlagsForIndustry(industryCode: string): FeatureFlags {
  return getFlagsForIndustry(industryCode);
}
