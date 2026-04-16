// src/store/useRoomStore.ts
// Module G: Rooms Store - Hotel room management and housekeeping (API-connected)

import { create } from 'zustand';

// API types from Prisma (Croatian field names)
interface ApiRoom {
  id: string;
  company_id: string;
  broj: string;
  tip: string;
  kapacitet: number;
  cijena_po_noci: number;
  status: string;
  kat: number | null;
  napomena: string | null;
  created_at: string;
  updated_at: string;
  housekeeping?: ApiHousekeepingTask[];
}

interface ApiHousekeepingTask {
  id: string;
  company_id: string;
  room_id: string;
  tip: string;
  status: string;
  prioritet: string;
  dodijeljeno: string | null;
  napomena: string | null;
  created_at: string;
  updated_at: string;
  room?: ApiRoom;
}

// Store types (English for UI compatibility)
export type RoomStatus = 'available' | 'occupied' | 'reserved' | 'cleaning' | 'maintenance';
export type RoomType = 'single' | 'double' | 'twin' | 'suite' | 'family' | 'deluxe';
export type HousekeepingType = 'cleaning' | 'maintenance' | 'inspection' | 'turndown';

// Map Prisma status to UI status
const mapApiRoomStatus = (status: string): RoomStatus => {
  const map: Record<string, RoomStatus> = {
    'slobodna': 'available',
    'zauzeta': 'occupied',
    'rezervirana': 'reserved',
    'ciscenje': 'cleaning',
    'odrzavanje': 'maintenance',
  };
  return map[status] || 'available';
};

const mapUiRoomStatus = (status: RoomStatus): string => {
  const map: Record<RoomStatus, string> = {
    'available': 'slobodna',
    'occupied': 'zauzeta',
    'reserved': 'rezervirana',
    'cleaning': 'ciscenje',
    'maintenance': 'odrzavanje',
  };
  return map[status];
};

// Map API to UI
const mapApiToRoom = (apiRoom: ApiRoom): Room => ({
  id: apiRoom.id,
  company_id: apiRoom.company_id,
  number: apiRoom.broj,
  name: apiRoom.napomena || `Room ${apiRoom.broj}`,
  type: (apiRoom.tip as RoomType) || 'single',
  floor: apiRoom.kat || 1,
  capacity: apiRoom.kapacitet,
  bed_count: apiRoom.kapacitet, // Approximate
  base_price: apiRoom.cijena_po_noci,
  amenities: [],
  status: mapApiRoomStatus(apiRoom.status),
  is_active: true,
});

// Map UI to API
const mapRoomToApi = (room: Partial<Room>): any => ({
  broj: room.number,
  tip: room.type,
  kapacitet: room.capacity,
  cijena_po_noci: room.base_price,
  status: room.status ? mapUiRoomStatus(room.status) : undefined,
  kat: room.floor,
  napomena: room.name,
});

export interface Room {
  id: string;
  company_id: string;
  number: string;
  name?: string;
  type: RoomType;
  floor: number;
  capacity: number;
  bed_count: number;
  base_price: number;
  amenities: string[];
  status: RoomStatus;
  current_reservation_id?: string;
  is_active: boolean;
}

export interface HousekeepingTask {
  id: string;
  company_id: string;
  room_id: string;
  room_number?: string;
  type: HousekeepingType;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'normal' | 'high';
  assigned_to?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Legacy Reservation type (local-only, not in Prisma schema)
export interface Reservation {
  id: string;
  company_id: string;
  room_id: string;
  room_number?: string;
  guest_name: string;
  guest_email?: string;
  guest_phone?: string;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  total_nights: number;
  total_amount: number;
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Map API housekeeping to UI
const mapApiToHousekeeping = (apiTask: ApiHousekeepingTask): HousekeepingTask => ({
  id: apiTask.id,
  company_id: apiTask.company_id,
  room_id: apiTask.room_id,
  room_number: apiTask.room?.broj,
  type: (apiTask.tip as HousekeepingType) || 'cleaning',
  status: apiTask.status === 'na_cekanju' ? 'pending' : apiTask.status === 'u_tijeku' ? 'in_progress' : 'completed',
  priority: apiTask.prioritet === 'niski' ? 'low' : apiTask.prioritet === 'visoki' ? 'high' : 'normal',
  assigned_to: apiTask.dodijeljeno || undefined,
  notes: apiTask.napomena || undefined,
  created_at: apiTask.created_at,
  updated_at: apiTask.updated_at,
});

// Map UI to API
const mapHousekeepingToApi = (task: Partial<HousekeepingTask>): any => ({
  room_id: task.room_id,
  tip: task.type,
  status: task.status === 'pending' ? 'na_cekanju' : task.status === 'in_progress' ? 'u_tijeku' : 'zavrseno',
  prioritet: task.priority === 'low' ? 'niski' : task.priority === 'high' ? 'visoki' : 'normal',
  dodijeljeno: task.assigned_to,
  napomena: task.notes,
});

interface RoomState {
  rooms: Room[];
  housekeeping: HousekeepingTask[];
  reservations: Reservation[]; // Local-only, not in Prisma schema
  isLoading: boolean;
  error: string | null;

  // API Operations
  fetchRooms: () => Promise<void>;
  fetchHousekeeping: () => Promise<void>;

  // Room CRUD (API)
  addRoom: (input: Omit<Room, 'id'>) => Promise<Room | null>;
  updateRoom: (id: string, updates: Partial<Room>) => Promise<Room | null>;
  deleteRoom: (id: string) => Promise<boolean>;

  // Housekeeping CRUD (API)
  addHousekeepingTask: (input: Omit<HousekeepingTask, 'id' | 'created_at' | 'updated_at'>) => Promise<HousekeepingTask | null>;
  updateHousekeepingTask: (id: string, updates: Partial<HousekeepingTask>) => Promise<HousekeepingTask | null>;
  deleteHousekeepingTask: (id: string) => Promise<boolean>;

  // Local getters
  getRoomById: (id: string) => Room | undefined;
  getRoomsByCompany: (companyId: string) => Room[];
  getRoomsByStatus: (companyId: string, status: RoomStatus) => Room[];
  getRoomsByType: (companyId: string, type: RoomType) => Room[];
  getRoomsByFloor: (companyId: string, floor: number) => Room[];
  getHousekeepingById: (id: string) => HousekeepingTask | undefined;
  getHousekeepingByCompany: (companyId: string) => HousekeepingTask[];
  getHousekeepingByRoom: (roomId: string) => HousekeepingTask[];

  // Room status (API)
  setRoomStatus: (id: string, status: RoomStatus) => Promise<Room | null>;
  checkIn: (roomId: string, reservationId?: string) => Promise<Room | null>;
  checkOut: (roomId: string) => Promise<Room | null>;

  // Reservation CRUD (local-only, not in Prisma schema)
  addReservation: (input: Omit<Reservation, 'id' | 'created_at' | 'updated_at'>) => Reservation;
  updateReservation: (id: string, updates: Partial<Reservation>) => Reservation | null;
  deleteReservation: (id: string) => boolean;
  cancelReservation: (id: string, reason?: string) => Reservation | null;
  getReservationById: (id: string) => Reservation | undefined;
  getReservationsByCompany: (companyId: string) => Reservation[];
  getReservationsByRoom: (roomId: string) => Reservation[];
  getActiveReservations: (companyId: string) => Reservation[];
  getTodayCheckIns: (companyId: string) => Reservation[];
  getTodayCheckOuts: (companyId: string) => Reservation[];

  // Stats
  getRoomStats: (companyId: string) => {
    total: number;
    available: number;
    occupied: number;
    reserved: number;
    cleaning: number;
    maintenance: number;
    occupancyRate: number;
    pendingHousekeeping: number;
  };
}

const generateId = () => Math.random().toString(36).substring(2, 15);

export const useRoomStore = create<RoomState>((set, get) => ({
  rooms: [],
  housekeeping: [],
  reservations: [],
  isLoading: false,
  error: null,

  // Fetch rooms from API
  fetchRooms: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/rooms');
      if (!response.ok) throw new Error('Failed to fetch rooms');
      const apiRooms: ApiRoom[] = await response.json();
      const rooms = apiRooms.map(mapApiToRoom);
      set({ rooms, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // Fetch housekeeping from API
  fetchHousekeeping: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/housekeeping');
      if (!response.ok) throw new Error('Failed to fetch housekeeping tasks');
      const apiTasks: ApiHousekeepingTask[] = await response.json();
      const housekeeping = apiTasks.map(mapApiToHousekeeping);
      set({ housekeeping, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // Add room via API
  addRoom: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapRoomToApi(input)),
      });
      if (!response.ok) throw new Error('Failed to create room');
      const apiRoom: ApiRoom = await response.json();
      const newRoom = mapApiToRoom(apiRoom);
      set((state) => ({ rooms: [...state.rooms, newRoom], isLoading: false }));
      return newRoom;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Update room via API
  updateRoom: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/rooms/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapRoomToApi(updates)),
      });
      if (!response.ok) throw new Error('Failed to update room');
      const apiRoom: ApiRoom = await response.json();
      const updated = mapApiToRoom(apiRoom);
      set((state) => ({
        rooms: state.rooms.map((r) => (r.id === id ? { ...r, ...updated } : r)),
        isLoading: false,
      }));
      return updated;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Delete room via API
  deleteRoom: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/rooms/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete room');
      set((state) => ({
        rooms: state.rooms.filter((r) => r.id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // Add housekeeping task via API
  addHousekeepingTask: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/housekeeping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapHousekeepingToApi(input)),
      });
      if (!response.ok) throw new Error('Failed to create housekeeping task');
      const apiTask: ApiHousekeepingTask = await response.json();
      const newTask = mapApiToHousekeeping(apiTask);
      set((state) => ({ housekeeping: [...state.housekeeping, newTask], isLoading: false }));
      return newTask;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Update housekeeping task via API
  updateHousekeepingTask: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const existing = get().housekeeping.find((t) => t.id === id);
      if (!existing) throw new Error('Task not found');

      const response = await fetch(`/api/housekeeping/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...mapHousekeepingToApi({ ...existing, ...updates }),
          ...mapHousekeepingToApi(updates),
        }),
      });
      if (!response.ok) throw new Error('Failed to update housekeeping task');
      const apiTask: ApiHousekeepingTask = await response.json();
      const updated = mapApiToHousekeeping(apiTask);
      set((state) => ({
        housekeeping: state.housekeeping.map((t) => (t.id === id ? updated : t)),
        isLoading: false,
      }));
      return updated;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Delete housekeeping task via API
  deleteHousekeepingTask: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/housekeeping/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete housekeeping task');
      set((state) => ({
        housekeeping: state.housekeeping.filter((t) => t.id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // Reservation methods (local-only, not in Prisma schema)
  addReservation: (input) => {
    const now = new Date().toISOString();
    const room = get().getRoomById(input.room_id);

    const newReservation: Reservation = {
      ...input,
      id: generateId(),
      room_number: room?.number,
      created_at: now,
      updated_at: now,
    };

    set((state) => ({
      reservations: [...state.reservations, newReservation],
    }));

    // Update room status if needed
    if (room && room.status === 'available') {
      get().updateRoom(input.room_id, { status: 'reserved' });
    }

    return newReservation;
  },

  updateReservation: (id, updates) => {
    const { reservations } = get();
    const index = reservations.findIndex((r) => r.id === id);

    if (index === -1) return null;

    const updated: Reservation = {
      ...reservations[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const newReservations = [...reservations];
    newReservations[index] = updated;

    set({ reservations: newReservations });
    return updated;
  },

  deleteReservation: (id) => {
    const exists = get().reservations.some((r) => r.id === id);
    if (!exists) return false;

    set((state) => ({
      reservations: state.reservations.filter((r) => r.id !== id),
    }));
    return true;
  },

  cancelReservation: (id, reason) => {
    const reservation = get().getReservationById(id);
    if (!reservation) return null;

    // Update room status back to available
    const room = get().getRoomById(reservation.room_id);
    if (room && room.status === 'reserved') {
      get().updateRoom(reservation.room_id, { status: 'available' });
    }

    return get().updateReservation(id, {
      status: 'cancelled',
      notes: reason,
    });
  },

  getReservationById: (id) => {
    return get().reservations.find((r) => r.id === id);
  },

  getReservationsByCompany: (companyId) => {
    return get().reservations.filter((r) => r.company_id === companyId);
  },

  getReservationsByRoom: (roomId) => {
    return get().reservations.filter((r) => r.room_id === roomId);
  },

  getActiveReservations: (companyId) => {
    return get().reservations.filter(
      (r) =>
        r.company_id === companyId &&
        (r.status === 'confirmed' || r.status === 'checked_in')
    );
  },

  getTodayCheckIns: (companyId) => {
    const today = new Date().toISOString().split('T')[0];
    return get().reservations.filter(
      (r) =>
        r.company_id === companyId &&
        r.check_in === today &&
        r.status === 'confirmed'
    );
  },

  getTodayCheckOuts: (companyId) => {
    const today = new Date().toISOString().split('T')[0];
    return get().reservations.filter(
      (r) =>
        r.company_id === companyId &&
        r.check_out === today &&
        r.status === 'checked_in'
    );
  },

  // Local getters
  getRoomById: (id) => get().rooms.find((r) => r.id === id),
  getRoomsByCompany: (companyId) => get().rooms.filter((r) => r.company_id === companyId && r.is_active),
  getRoomsByStatus: (companyId, status) => get().rooms.filter((r) => r.company_id === companyId && r.status === status),
  getRoomsByType: (companyId, type) => get().rooms.filter((r) => r.company_id === companyId && r.type === type),
  getRoomsByFloor: (companyId, floor) => get().rooms.filter((r) => r.company_id === companyId && r.floor === floor),
  getHousekeepingById: (id) => get().housekeeping.find((t) => t.id === id),
  getHousekeepingByCompany: (companyId) => get().housekeeping.filter((t) => t.company_id === companyId),
  getHousekeepingByRoom: (roomId) => get().housekeeping.filter((t) => t.room_id === roomId),

  // Room status operations via API
  setRoomStatus: async (id, status) => {
    return await get().updateRoom(id, { status });
  },

  checkIn: async (roomId) => {
    return await get().updateRoom(roomId, {
      status: 'occupied',
    });
  },

  checkOut: async (roomId) => {
    return await get().updateRoom(roomId, {
      status: 'cleaning',
      current_reservation_id: undefined,
    });
  },

  // Stats
  getRoomStats: (companyId) => {
    const companyRooms = get().rooms.filter((r) => r.company_id === companyId);
    const total = companyRooms.length;
    const occupied = companyRooms.filter((r) => r.status === 'occupied').length;
    const pendingHousekeeping = get().housekeeping.filter(
      (t) => t.company_id === companyId && t.status !== 'completed'
    ).length;

    return {
      total,
      available: companyRooms.filter((r) => r.status === 'available').length,
      occupied,
      reserved: companyRooms.filter((r) => r.status === 'reserved').length,
      cleaning: companyRooms.filter((r) => r.status === 'cleaning').length,
      maintenance: companyRooms.filter((r) => r.status === 'maintenance').length,
      occupancyRate: total > 0 ? (occupied / total) * 100 : 0,
      pendingHousekeeping,
    };
  },
}));
