// src/store/useCalendarStore.ts
// Module A: Calendar & Appointments Store - API-based CRUD operations

import { create } from 'zustand';
import { Appointment, AppointmentStatus } from '@/types';
import { useAuthStore } from './useAuthStore';

// API field mapping: Croatian (API) -> English (TypeScript)
const mapApiToAppointment = (apiAppointment: any): Appointment => ({
  id: apiAppointment.id,
  company_id: apiAppointment.company_id,
  client_id: apiAppointment.klijent_id || undefined,
  client_name: apiAppointment.klijent ? `${apiAppointment.klijent.ime || ''} ${apiAppointment.klijent.prezime || ''}`.trim() : undefined,
  title: apiAppointment.naslov || '',
  description: apiAppointment.opis || '',
  date: apiAppointment.datum ? new Date(apiAppointment.datum).toISOString().split('T')[0] : '',
  start_time: apiAppointment.vrijeme_od || '',
  end_time: apiAppointment.vrijeme_do || '',
  status: apiAppointment.status || 'scheduled',
  service: apiAppointment.usluga || '',
  price: apiAppointment.cijena ? Number(apiAppointment.cijena) : undefined,
  notes: apiAppointment.napomena || '',
  created_at: apiAppointment.created_at ? new Date(apiAppointment.created_at).toISOString() : new Date().toISOString(),
  updated_at: apiAppointment.updated_at ? new Date(apiAppointment.updated_at).toISOString() : new Date().toISOString(),
});

// Map TypeScript Appointment to API format (Croatian field names)
const mapAppointmentToApi = (input: Partial<Appointment>) => {
  const result: any = {};
  
  if (input.client_id) result.klijent_id = input.client_id;
  if (input.title) result.naslov = input.title;
  if (input.description) result.opis = input.description;
  if (input.date) result.datum = input.date;
  if (input.start_time) result.vrijeme_od = input.start_time;
  if (input.end_time) result.vrijeme_do = input.end_time;
  if (input.status) result.status = input.status;
  if (input.service) result.usluga = input.service;
  if (input.price !== undefined) result.cijena = input.price;
  if (input.notes) result.napomena = input.notes;
  
  return result;
};

interface CalendarState {
  appointments: Appointment[];
  isLoading: boolean;
  error: string | null;

  // Data fetching
  fetchAppointments: () => Promise<void>;

  // CRUD Operations
  addAppointment: (input: Omit<Appointment, 'id' | 'created_at' | 'updated_at'>) => Promise<Appointment>;
  updateAppointment: (id: string, updates: Partial<Appointment>) => Promise<Appointment | null>;
  deleteAppointment: (id: string) => Promise<boolean>;
  getAppointmentById: (id: string) => Appointment | undefined;

  // Queries
  getAppointmentsByCompany: (companyId: string) => Appointment[];
  getAppointmentsByDate: (companyId: string, date: string) => Appointment[];
  getAppointmentsByDateRange: (companyId: string, startDate: string, endDate: string) => Appointment[];
  getAppointmentsByClient: (clientId: string) => Appointment[];

  // Stats
  getTodayAppointmentsCount: (companyId: string) => number;
  getAppointmentsByStatus: (companyId: string, status: AppointmentStatus) => number;

  // Status changes
  markAsCompleted: (id: string) => Promise<Appointment | null>;
  markAsCancelled: (id: string) => Promise<Appointment | null>;
  markAsNoShow: (id: string) => Promise<Appointment | null>;
}

export const useCalendarStore = create<CalendarState>((set, get) => ({
  appointments: [],
  isLoading: false,
  error: null,

  fetchAppointments: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/appointments');
      if (!response.ok) {
        throw new Error('Failed to fetch appointments');
      }
      const apiAppointments = await response.json();
      const appointments = apiAppointments.map(mapApiToAppointment);
      set({ appointments, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch appointments', 
        isLoading: false 
      });
    }
  },

  addAppointment: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapAppointmentToApi(input)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create appointment');
      }

      const apiAppointment = await response.json();
      const newAppointment = mapApiToAppointment(apiAppointment);
      
      set((state) => ({
        appointments: [...state.appointments, newAppointment],
        isLoading: false,
      }));

      return newAppointment;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to create appointment',
        isLoading: false 
      });
      throw error;
    }
  },

  updateAppointment: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/appointments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapAppointmentToApi(updates)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update appointment');
      }

      const apiAppointment = await response.json();
      const updatedAppointment = mapApiToAppointment(apiAppointment);

      set((state) => ({
        appointments: state.appointments.map((a) => 
          a.id === id ? { ...updatedAppointment, updated_at: new Date().toISOString() } : a
        ),
        isLoading: false,
      }));

      return updatedAppointment;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update appointment',
        isLoading: false 
      });
      return null;
    }
  },

  deleteAppointment: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/appointments/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete appointment');
      }

      set((state) => ({
        appointments: state.appointments.filter((a) => a.id !== id),
        isLoading: false,
      }));

      return true;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete appointment',
        isLoading: false 
      });
      return false;
    }
  },

  getAppointmentById: (id) => {
    return get().appointments.find((a) => a.id === id);
  },

  getAppointmentsByCompany: (companyId) => {
    return get().appointments.filter((a) => a.company_id === companyId);
  },

  getAppointmentsByDate: (companyId, date) => {
    return get().appointments.filter(
      (a) => a.company_id === companyId && a.date === date
    );
  },

  getAppointmentsByDateRange: (companyId, startDate, endDate) => {
    return get().appointments.filter(
      (a) =>
        a.company_id === companyId &&
        a.date >= startDate &&
        a.date <= endDate
    );
  },

  getAppointmentsByClient: (clientId) => {
    return get().appointments.filter((a) => a.client_id === clientId);
  },

  getTodayAppointmentsCount: (companyId) => {
    const today = new Date().toISOString().split('T')[0];
    return get().appointments.filter(
      (a) =>
        a.company_id === companyId &&
        a.date === today &&
        a.status !== 'cancelled'
    ).length;
  },

  getAppointmentsByStatus: (companyId, status) => {
    return get().appointments.filter(
      (a) => a.company_id === companyId && a.status === status
    ).length;
  },

  markAsCompleted: async (id) => {
    return await get().updateAppointment(id, { status: 'completed' });
  },

  markAsCancelled: async (id) => {
    return await get().updateAppointment(id, { status: 'cancelled' });
  },

  markAsNoShow: async (id) => {
    return await get().updateAppointment(id, { status: 'no_show' });
  },
}));
