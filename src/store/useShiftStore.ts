// src/store/useShiftStore.ts
// Module E: Shifts Store - API-based staff management and shift scheduling

import { create } from 'zustand';

const generateId = () => Math.random().toString(36).substring(2, 15);

// API field mapping: Staff (Croatian -> English)
const mapApiToStaff = (apiStaff: any): Staff => ({
  id: apiStaff.id,
  company_id: apiStaff.company_id,
  first_name: apiStaff.ime || '',
  last_name: apiStaff.prezime || '',
  email: apiStaff.email || undefined,
  phone: apiStaff.telefon || undefined,
  role: apiStaff.pozicija || 'Zaposlenik',
  is_active: true,
  created_at: apiStaff.created_at,
});

const mapStaffToApi = (input: Omit<Staff, 'id' | 'created_at'>) => ({
  ime: input.first_name,
  prezime: input.last_name,
  email: input.email || null,
  telefon: input.phone || null,
  pozicija: input.role,
});

// API field mapping: Shift (Croatian -> English)
const mapApiToShift = (apiShift: any): Shift => ({
  id: apiShift.id,
  company_id: apiShift.company_id,
  staff_id: apiShift.staff_id,
  staff_name: apiShift.staff ? `${apiShift.staff.ime} ${apiShift.staff.prezime}` : undefined,
  date: apiShift.datum ? new Date(apiShift.datum).toISOString().split('T')[0] : '',
  start_time: apiShift.od || '08:00',
  end_time: apiShift.do || '16:00',
  type: 'custom',
  notes: apiShift.napomena || undefined,
  is_published: true,
  created_at: apiShift.created_at || new Date().toISOString(),
  updated_at: apiShift.created_at || new Date().toISOString(),
});

const mapShiftToApi = (input: Omit<Shift, 'id' | 'created_at' | 'updated_at'>) => ({
  staff_id: input.staff_id,
  datum: input.date,
  od: input.start_time,
  do: input.end_time,
  napomena: input.notes || null,
});

export interface Staff {
  id: string;
  company_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  role: string;
  hourly_rate?: number;
  is_active: boolean;
  created_at: string;
}

export type ShiftType = 'morning' | 'afternoon' | 'night' | 'custom';

export interface Shift {
  id: string;
  company_id: string;
  staff_id: string;
  staff_name?: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  type: ShiftType;
  notes?: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

interface ShiftState {
  staff: Staff[];
  shifts: Shift[];
  isLoading: boolean;
  error: string | null;

  // API Operations - Staff
  fetchStaff: () => Promise<void>;
  createStaff: (input: Omit<Staff, 'id' | 'created_at'>) => Promise<Staff | null>;
  updateStaffApi: (id: string, updates: Partial<Staff>) => Promise<Staff | null>;
  deleteStaffApi: (id: string) => Promise<boolean>;

  // API Operations - Shifts
  fetchShifts: (datumOd?: string, datumDo?: string, staffId?: string) => Promise<void>;
  createShift: (input: Omit<Shift, 'id' | 'created_at' | 'updated_at'>) => Promise<Shift | null>;
  updateShiftApi: (id: string, updates: Partial<Shift>) => Promise<Shift | null>;
  deleteShiftApi: (id: string) => Promise<boolean>;

  // Local Staff CRUD (fallback)
  addStaff: (input: Omit<Staff, 'id' | 'created_at'>) => Staff;
  updateStaff: (id: string, updates: Partial<Staff>) => Staff | null;
  deleteStaff: (id: string) => boolean;
  getStaffById: (id: string) => Staff | undefined;
  getStaffByCompany: (companyId: string) => Staff[];

  // Local Shift CRUD (fallback)
  addShift: (input: Omit<Shift, 'id' | 'created_at' | 'updated_at'>) => Shift;
  updateShift: (id: string, updates: Partial<Shift>) => Shift | null;
  deleteShift: (id: string) => boolean;
  getShiftById: (id: string) => Shift | undefined;

  // Queries
  getShiftsByCompany: (companyId: string) => Shift[];
  getShiftsByStaff: (staffId: string) => Shift[];
  getShiftsByDate: (companyId: string, date: string) => Shift[];
  getShiftsByWeek: (companyId: string, weekStart: string) => Shift[];

  // Stats
  getStaffStats: (staffId: string) => {
    totalShifts: number;
    totalHours: number;
    thisWeekHours: number;
  };
  getWeeklyCoverage: (companyId: string, weekStart: string) => Record<string, number>;
}

export const useShiftStore = create<ShiftState>((set, get) => ({
  staff: [],
  shifts: [],
  isLoading: false,
  error: null,

  // API Operations - Staff
  fetchStaff: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/staff');
      if (!response.ok) throw new Error(`Failed to fetch staff: ${response.statusText}`);

      const apiStaff = await response.json();
      const staff = apiStaff.map(mapApiToStaff);
      set({ staff, isLoading: false });
    } catch (error) {
      console.error('Error fetching staff:', error);
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createStaff: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapStaffToApi(input)),
      });

      if (!response.ok) throw new Error(`Failed to create staff: ${response.statusText}`);

      const apiStaff = await response.json();
      const newStaff = mapApiToStaff(apiStaff);

      set((state) => ({ staff: [...state.staff, newStaff], isLoading: false }));
      return newStaff;
    } catch (error) {
      console.error('Error creating staff:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  updateStaffApi: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/staff/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ime: updates.first_name,
          prezime: updates.last_name,
          email: updates.email,
          telefon: updates.phone,
          pozicija: updates.role,
        }),
      });

      if (!response.ok) throw new Error(`Failed to update staff: ${response.statusText}`);

      const apiStaff = await response.json();
      const updatedStaff = mapApiToStaff(apiStaff);

      set((state) => ({
        staff: state.staff.map((s) => (s.id === id ? updatedStaff : s)),
        isLoading: false,
      }));
      return updatedStaff;
    } catch (error) {
      console.error('Error updating staff:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  deleteStaffApi: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/staff/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(`Failed to delete staff: ${response.statusText}`);

      set((state) => ({
        staff: state.staff.filter((s) => s.id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      console.error('Error deleting staff:', error);
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // API Operations - Shifts
  fetchShifts: async (datumOd?: string, datumDo?: string, staffId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams();
      if (datumOd) params.append('datumOd', datumOd);
      if (datumDo) params.append('datumDo', datumDo);
      if (staffId) params.append('staffId', staffId);

      const response = await fetch(`/api/shifts?${params.toString()}`);
      if (!response.ok) throw new Error(`Failed to fetch shifts: ${response.statusText}`);

      const apiShifts = await response.json();
      const shifts = apiShifts.map(mapApiToShift);
      set({ shifts, isLoading: false });
    } catch (error) {
      console.error('Error fetching shifts:', error);
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createShift: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapShiftToApi(input)),
      });

      if (!response.ok) throw new Error(`Failed to create shift: ${response.statusText}`);

      const apiShift = await response.json();
      const newShift = mapApiToShift(apiShift);

      set((state) => ({ shifts: [...state.shifts, newShift], isLoading: false }));
      return newShift;
    } catch (error) {
      console.error('Error creating shift:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  updateShiftApi: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/shifts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staff_id: updates.staff_id,
          datum: updates.date,
          od: updates.start_time,
          do: updates.end_time,
          napomena: updates.notes,
        }),
      });

      if (!response.ok) throw new Error(`Failed to update shift: ${response.statusText}`);

      const apiShift = await response.json();
      const updatedShift = mapApiToShift(apiShift);

      set((state) => ({
        shifts: state.shifts.map((s) => (s.id === id ? updatedShift : s)),
        isLoading: false,
      }));
      return updatedShift;
    } catch (error) {
      console.error('Error updating shift:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  deleteShiftApi: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/shifts/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(`Failed to delete shift: ${response.statusText}`);

      set((state) => ({
        shifts: state.shifts.filter((s) => s.id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      console.error('Error deleting shift:', error);
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // Local Staff CRUD (fallback)
  addStaff: (input) => {
    const now = new Date().toISOString();
    const newStaff: Staff = {
      ...input,
      id: generateId(),
      created_at: now,
    };

    set((state) => ({
      staff: [...state.staff, newStaff],
    }));

    return newStaff;
  },

  updateStaff: (id, updates) => {
    const { staff } = get();
    const index = staff.findIndex((s) => s.id === id);

    if (index === -1) return null;

    const updated: Staff = {
      ...staff[index],
      ...updates,
    };

    const newStaff = [...staff];
    newStaff[index] = updated;

    set({ staff: newStaff });
    return updated;
  },

  deleteStaff: (id) => {
    const exists = get().staff.some((s) => s.id === id);
    if (!exists) return false;

    set((state) => ({
      staff: state.staff.filter((s) => s.id !== id),
      shifts: state.shifts.filter((shift) => shift.staff_id !== id),
    }));
    return true;
  },

  getStaffById: (id) => {
    return get().staff.find((s) => s.id === id);
  },

  getStaffByCompany: (companyId) => {
    return get().staff.filter((s) => s.company_id === companyId && s.is_active);
  },

  addShift: (input) => {
    const now = new Date().toISOString();
    const staff = get().staff.find((s) => s.id === input.staff_id);

    const newShift: Shift = {
      ...input,
      id: generateId(),
      staff_name: staff ? `${staff.first_name} ${staff.last_name}` : undefined,
      created_at: now,
      updated_at: now,
    };

    set((state) => ({
      shifts: [...state.shifts, newShift],
    }));

    return newShift;
  },

  updateShift: (id, updates) => {
    const { shifts, staff } = get();
    const index = shifts.findIndex((s) => s.id === id);

    if (index === -1) return null;

    let staffName = shifts[index].staff_name;
    if (updates.staff_id) {
      const staffMember = staff.find((s) => s.id === updates.staff_id);
      staffName = staffMember ? `${staffMember.first_name} ${staffMember.last_name}` : undefined;
    }

    const updated: Shift = {
      ...shifts[index],
      ...updates,
      staff_name: staffName,
      updated_at: new Date().toISOString(),
    };

    const newShifts = [...shifts];
    newShifts[index] = updated;

    set({ shifts: newShifts });
    return updated;
  },

  deleteShift: (id) => {
    const exists = get().shifts.some((s) => s.id === id);
    if (!exists) return false;

    set((state) => ({
      shifts: state.shifts.filter((s) => s.id !== id),
    }));
    return true;
  },

  getShiftById: (id) => {
    return get().shifts.find((s) => s.id === id);
  },

  getShiftsByCompany: (companyId) => {
    return get().shifts.filter((s) => s.company_id === companyId);
  },

  getShiftsByStaff: (staffId) => {
    return get().shifts.filter((s) => s.staff_id === staffId);
  },

  getShiftsByDate: (companyId, date) => {
    return get().shifts.filter((s) => s.company_id === companyId && s.date === date);
  },

  getShiftsByWeek: (companyId, weekStart) => {
    const start = new Date(weekStart);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    return get().shifts.filter((s) => {
      const shiftDate = new Date(s.date);
      return (
        s.company_id === companyId &&
        shiftDate >= start &&
        shiftDate < end
      );
    });
  },

  getStaffStats: (staffId) => {
    const staffShifts = get().shifts.filter((s) => s.staff_id === staffId);
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const calculateHours = (shift: Shift) => {
      const [startH, startM] = shift.start_time.split(':').map(Number);
      const [endH, endM] = shift.end_time.split(':').map(Number);
      return endH - startH + (endM - startM) / 60;
    };

    return {
      totalShifts: staffShifts.length,
      totalHours: staffShifts.reduce((sum, s) => sum + calculateHours(s), 0),
      thisWeekHours: staffShifts
        .filter((s) => new Date(s.date) >= weekStart)
        .reduce((sum, s) => sum + calculateHours(s), 0),
    };
  },

  getWeeklyCoverage: (companyId, weekStart) => {
    const weekShifts = get().getShiftsByWeek(companyId, weekStart);
    const coverage: Record<string, number> = {};

    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      coverage[dateStr] = weekShifts.filter((s) => s.date === dateStr).length;
    }

    return coverage;
  },
}));
