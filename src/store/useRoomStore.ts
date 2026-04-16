// src/store/useRoomStore.ts
// Module G: Rooms Store - Hotel room management and reservations

import { create } from 'zustand';

const generateId = () => Math.random().toString(36).substring(2, 15);

export type RoomStatus = 'available' | 'occupied' | 'reserved' | 'cleaning' | 'maintenance';
export type RoomType = 'single' | 'double' | 'twin' | 'suite' | 'family' | 'deluxe';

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

export interface Reservation {
  id: string;
  company_id: string;
  room_id: string;
  room_number?: string;
  guest_name: string;
  guest_email?: string;
  guest_phone?: string;
  check_in: string; // YYYY-MM-DD
  check_out: string; // YYYY-MM-DD
  adults: number;
  children: number;
  total_nights: number;
  total_amount: number;
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface RoomState {
  rooms: Room[];
  reservations: Reservation[];
  isLoading: boolean;
  error: string | null;

  // Room CRUD
  addRoom: (input: Omit<Room, 'id'>) => Room;
  updateRoom: (id: string, updates: Partial<Room>) => Room | null;
  deleteRoom: (id: string) => boolean;
  getRoomById: (id: string) => Room | undefined;
  getRoomsByCompany: (companyId: string) => Room[];
  getRoomsByStatus: (companyId: string, status: RoomStatus) => Room[];
  getRoomsByType: (companyId: string, type: RoomType) => Room[];
  getRoomsByFloor: (companyId: string, floor: number) => Room[];

  // Room status
  checkIn: (roomId: string, reservationId: string) => Room | null;
  checkOut: (roomId: string) => Room | null;
  setRoomStatus: (id: string, status: RoomStatus) => Room | null;

  // Reservation CRUD
  addReservation: (input: Omit<Reservation, 'id' | 'created_at' | 'updated_at'>) => Reservation;
  updateReservation: (id: string, updates: Partial<Reservation>) => Reservation | null;
  deleteReservation: (id: string) => boolean;
  cancelReservation: (id: string, reason?: string) => Reservation | null;

  // Queries
  getReservationById: (id: string) => Reservation | undefined;
  getReservationsByCompany: (companyId: string) => Reservation[];
  getReservationsByRoom: (roomId: string) => Reservation[];
  getActiveReservations: (companyId: string) => Reservation[];
  getTodayCheckIns: (companyId: string) => Reservation[];
  getTodayCheckOuts: (companyId: string) => Reservation[];
  isRoomAvailable: (roomId: string, checkIn: string, checkOut: string) => boolean;

  // Stats
  getRoomStats: (companyId: string) => {
    total: number;
    available: number;
    occupied: number;
    reserved: number;
    cleaning: number;
    maintenance: number;
    occupancyRate: number;
    todayRevenue: number;
  };

  getReservationStats: (companyId: string) => {
    total: number;
    confirmed: number;
    checked_in: number;
    checked_out: number;
    cancelled: number;
    todayCheckIns: number;
    todayCheckOuts: number;
  };
}

export const useRoomStore = create<RoomState>((set, get) => ({
  rooms: [],
  reservations: [],
  isLoading: false,
  error: null,

  addRoom: (input) => {
    const newRoom: Room = {
      ...input,
      id: generateId(),
    };

    set((state) => ({
      rooms: [...state.rooms, newRoom],
    }));

    return newRoom;
  },

  updateRoom: (id, updates) => {
    const { rooms } = get();
    const index = rooms.findIndex((r) => r.id === id);

    if (index === -1) return null;

    const updated: Room = {
      ...rooms[index],
      ...updates,
    };

    const newRooms = [...rooms];
    newRooms[index] = updated;

    set({ rooms: newRooms });
    return updated;
  },

  deleteRoom: (id) => {
    const exists = get().rooms.some((r) => r.id === id);
    if (!exists) return false;

    set((state) => ({
      rooms: state.rooms.filter((r) => r.id !== id),
    }));
    return true;
  },

  getRoomById: (id) => {
    return get().rooms.find((r) => r.id === id);
  },

  getRoomsByCompany: (companyId) => {
    return get().rooms.filter((r) => r.company_id === companyId && r.is_active);
  },

  getRoomsByStatus: (companyId, status) => {
    return get().rooms.filter((r) => r.company_id === companyId && r.status === status);
  },

  getRoomsByType: (companyId, type) => {
    return get().rooms.filter((r) => r.company_id === companyId && r.type === type);
  },

  getRoomsByFloor: (companyId, floor) => {
    return get().rooms.filter((r) => r.company_id === companyId && r.floor === floor);
  },

  checkIn: (roomId, reservationId) => {
    const room = get().getRoomById(roomId);
    if (!room) return null;

    // Update reservation status
    get().updateReservation(reservationId, {
      status: 'checked_in',
      updated_at: new Date().toISOString(),
    });

    return get().updateRoom(roomId, {
      status: 'occupied',
      current_reservation_id: reservationId,
    });
  },

  checkOut: (roomId) => {
    const room = get().getRoomById(roomId);
    if (!room) return null;

    // Update reservation status
    if (room.current_reservation_id) {
      get().updateReservation(room.current_reservation_id, {
        status: 'checked_out',
        updated_at: new Date().toISOString(),
      });
    }

    return get().updateRoom(roomId, {
      status: 'cleaning',
      current_reservation_id: undefined,
    });
  },

  setRoomStatus: (id, status) => {
    return get().updateRoom(id, { status });
  },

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

  isRoomAvailable: (roomId, checkIn, checkOut) => {
    const roomReservations = get().getReservationsByRoom(roomId);
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    return !roomReservations.some((reservation) => {
      if (reservation.status === 'cancelled') return false;

      const resCheckIn = new Date(reservation.check_in);
      const resCheckOut = new Date(reservation.check_out);

      return (
        (checkInDate >= resCheckIn && checkInDate < resCheckOut) ||
        (checkOutDate > resCheckIn && checkOutDate <= resCheckOut) ||
        (checkInDate <= resCheckIn && checkOutDate >= resCheckOut)
      );
    });
  },

  getRoomStats: (companyId) => {
    const companyRooms = get().rooms.filter((r) => r.company_id === companyId);
    const total = companyRooms.length;
    const occupied = companyRooms.filter((r) => r.status === 'occupied').length;

    return {
      total,
      available: companyRooms.filter((r) => r.status === 'available').length,
      occupied,
      reserved: companyRooms.filter((r) => r.status === 'reserved').length,
      cleaning: companyRooms.filter((r) => r.status === 'cleaning').length,
      maintenance: companyRooms.filter((r) => r.status === 'maintenance').length,
      occupancyRate: total > 0 ? (occupied / total) * 100 : 0,
      todayRevenue: get()
        .reservations.filter(
          (r) =>
            r.company_id === companyId &&
            r.status === 'checked_in' &&
            r.check_in <= new Date().toISOString().split('T')[0]
        )
        .reduce((sum, r) => sum + r.total_amount, 0),
    };
  },

  getReservationStats: (companyId) => {
    const companyReservations = get().reservations.filter(
      (r) => r.company_id === companyId
    );

    return {
      total: companyReservations.length,
      confirmed: companyReservations.filter((r) => r.status === 'confirmed').length,
      checked_in: companyReservations.filter((r) => r.status === 'checked_in').length,
      checked_out: companyReservations.filter((r) => r.status === 'checked_out').length,
      cancelled: companyReservations.filter((r) => r.status === 'cancelled').length,
      todayCheckIns: get().getTodayCheckIns(companyId).length,
      todayCheckOuts: get().getTodayCheckOuts(companyId).length,
    };
  },
}));
