// src/types/index.ts

// Helper function to generate IDs
export const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

// ============ FEATURE FLAGS (Modular SaaS) ============
export interface FeatureFlags {
  // Module A: Calendar & Booking (Appointments)
  calendar_booking: boolean;

  // Module B: Tasks & Quotes (Kanban)
  tasks_quotes: boolean;

  // Module C: Daily Cash Register & Inventory
  cash_register_inventory: boolean;

  // Module D: Resources & Shifts (Assets & Staff)
  resources_shifts: boolean;

  // Module E: Production & Quality (for manufacturing)
  production_quality: boolean;

  // Module F: Tables & Kitchen (for hospitality)
  tables_kitchen: boolean;

  // Module G: Rooms & Housekeeping (for hotels)
  rooms_housekeeping: boolean;
}

// Default feature flags (all disabled)
export const defaultFeatureFlags: FeatureFlags = {
  calendar_booking: false,
  tasks_quotes: false,
  cash_register_inventory: false,
  resources_shifts: false,
  production_quality: false,
  tables_kitchen: false,
  rooms_housekeeping: false,
};

// ============ MULTI-TENANT CORE ============
export interface Company {
  id: string;
  name: string;
  oib?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  iban?: string;                    // For Croatian invoice generation
  industry_code: string;           // e.g., 'salon', 'construction', 'retail'
  industry_name: string;           // Human-readable: 'Frizerski salon'
  onboarding_template_id: string;  // 'template_1', 'template_2', etc.
  feature_flags: FeatureFlags;     // Modular feature toggles
  settings: CompanySettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface CompanySettings {
  // Sales settings
  priceInputMode: 'without_vat' | 'with_vat';
  defaultVatRate: number; // e.g., 25
  walkInHandling: 'generic_client' | 'require_selection';
  currency: 'EUR' | 'USD';
  
  // CRM settings
  autoFollowUpTask: boolean;
  followUpDays: number;
  customTags: string[];
  leadSources: string[];
  
  // Dashboard settings
  chartPeriod: 7 | 14 | 30 | 90 | 365;
  chartType: 'bar' | 'numbers';
  
  // Document settings
  quoteTemplate: 'standard' | 'minimal' | 'modern';
  defaultPaymentTerms: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
  role: 'owner' | 'employee';
  companyId: string;
  createdAt: Date;
}

// ============ BUSINESS ENTITIES (Scoped to Company) ============
export interface Sale {
  id: string;
  companyId: string;
  clientId?: string;
  clientName: string;
  amount: number;
  paymentMethod: 'cash' | 'card' | 'bank_transfer';
  items?: string;
  date: Date;
  createdAt: Date;
  createdBy: string; // userId
  void: boolean;
}

export interface Quote {
  id: string;
  companyId: string;
  number: string; // e.g., "001/2026"
  clientId: string;
  clientName: string;
  items: QuoteItem[];
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  total: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'converted';
  validUntil?: Date;
  createdAt: Date;
  notes?: string;
  template?: string;
}

export interface QuoteItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Task {
  id: string;
  companyId: string;
  title: string;
  description?: string;
  dueDate?: Date;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  relatedTo?: {
    type: 'client' | 'quote';
    id: string;
    name: string;
  };
  recurring?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
  };
  createdAt: Date;
  assignedTo?: string; // userId
}

export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export interface Appointment {
  id: string;
  company_id: string;
  client_id?: string;
  client_name?: string;
  title: string;
  description?: string;
  date: string; // ISO date string YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  status: AppointmentStatus;
  service?: string;
  price?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Legacy alias (kept for compatibility during migration)
export type BusinessSettings = CompanySettings;

// ============================================================================
// PRODUCTION & QUALITY MODULE TYPES
// Production orders and quality control for manufacturing businesses
// ============================================================================

export type ProductionOrderStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'on_hold';
export type ProductionPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface ProductionOrder {
  id: string;
  company_id: string;
  order_number: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit: string;
  status: ProductionOrderStatus;
  priority: ProductionPriority;
  start_date?: string;
  due_date?: string;
  completion_date?: string;
  created_at: string;
  updated_at: string;
  materials?: ProductionMaterial[];
  estimated_cost?: number;
  actual_cost?: number;
  assigned_to?: string;
  quality_status?: 'pending' | 'passed' | 'failed' | 'partial';
  quality_checks?: QualityCheck[];
  notes?: string;
  progress_percentage?: number;
}

export interface ProductionMaterial {
  id: string;
  name: string;
  sku?: string;
  quantity_required: number;
  quantity_used?: number;
  unit: string;
  cost_per_unit?: number;
}

export type QualityCheckStatus = 'pending' | 'passed' | 'failed' | 'na';

export interface QualityCheck {
  id: string;
  company_id: string;
  order_id?: string;
  batch_number?: string;
  checked_by: string;
  check_date: string;
  overall_status: 'passed' | 'failed' | 'conditional';
  passed: boolean;
  checklist: QualityChecklistItem[];
  total_items: number;
  passed_items: number;
  failed_items: number;
  requires_rework: boolean;
  rework_notes?: string;
  notes?: string;
  created_at: string;
}

export interface QualityChecklistItem {
  id: string;
  category: string;
  name: string;
  description?: string;
  status: QualityCheckStatus;
  notes?: string;
  severity?: 'minor' | 'major' | 'critical';
  requires_photo: boolean;
  photo_url?: string;
}

export interface ProductionMetrics {
  period: string;
  total_orders: number;
  completed_orders: number;
  on_time_delivery_rate: number;
  quality_pass_rate: number;
  total_defects: number;
}

// ============================================================================
// CLIENT / CUSTOMER CRM TYPES
// ============================================================================

export interface Client {
  id: string;
  company_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  oib?: string; // Croatian VAT/Tax ID
  address?: string;
  city?: string;
  postal_code?: string;
  country: string;
  notes?: string;
  tags?: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  total_invoiced?: number;
  total_paid?: number;
  last_contact_date?: string;
}

export interface ClientCreateInput {
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  oib?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  notes?: string;
  tags?: string[];
}

// Allow additional properties for flexibility
export type ClientCreateInputFlexible = ClientCreateInput & Record<string, any>;

// ============================================================================
// INVOICE TYPES
// ============================================================================

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  vat_rate: number; // Percentage (e.g., 25 for 25%)
  total: number; // quantity * unit_price
  vat_amount: number;
}

export interface Invoice {
  id: string;
  company_id: string;
  client_id: string;
  client?: Client;
  invoice_number: string;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string;
  paid_date?: string;
  items: InvoiceItem[];
  subtotal: number;
  vat_total: number;
  total: number;
  notes?: string;
  terms?: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceCreateInput {
  client_id: string;
  items: Omit<InvoiceItem, 'id' | 'total' | 'vat_amount'>[];
  issue_date: string;
  due_date: string;
  notes?: string;
  terms?: string;
  is_recurring?: boolean;
  recurring_period?: 'monthly' | 'quarterly' | 'yearly';
  recurring_end?: string;
}