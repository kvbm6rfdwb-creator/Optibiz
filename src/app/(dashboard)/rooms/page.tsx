// src/app/(dashboard)/rooms/page.tsx
// Module G: Rooms - Hotel room management and reservations

'use client';

import React, { useState } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/store/useAuthStore';
import { useRoomStore, Room, RoomStatus, RoomType, Reservation } from '@/store/useRoomStore';
import {
  BedDouble, Plus, Search, Users, Calendar, ArrowRight,
  CheckCircle, Clock, Sparkles, Wrench, X, ChevronLeft,
  ChevronRight, DoorOpen, Filter, Grid3X3, List, CreditCard
} from 'lucide-react';

const roomStatusConfig: Record<RoomStatus, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  available: { label: 'Slobodna', color: 'text-emerald-600', bg: 'bg-emerald-50', icon: CheckCircle },
  occupied: { label: 'Zauzeta', color: 'text-rose-600', bg: 'bg-rose-50', icon: BedDouble },
  reserved: { label: 'Rezervirana', color: 'text-amber-600', bg: 'bg-amber-50', icon: Clock },
  cleaning: { label: 'Čišćenje', color: 'text-blue-600', bg: 'bg-blue-50', icon: Sparkles },
  maintenance: { label: 'Održavanje', color: 'text-slate-600', bg: 'bg-slate-100', icon: Wrench },
};

const roomTypeLabels: Record<RoomType, string> = {
  single: 'Jednokrevetna',
  double: 'Dvokrevetna',
  twin: 'Twin',
  suite: 'Suite',
  family: 'Obiteljska',
  deluxe: 'Deluxe',
};

// Room Card Component
function RoomCard({
  room,
  onClick
}: {
  room: Room;
  onClick: () => void;
}) {
  const config = roomStatusConfig[room.status];
  const Icon = config.icon;

  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md ${config.bg} ${config.color.replace('text-', 'border-').replace('600', '200')}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-bold text-lg">{room.number}</span>
        <Icon size={18} className={config.color} />
      </div>
      <p className="text-sm opacity-75">{roomTypeLabels[room.type]}</p>
      <div className="flex items-center justify-between mt-2">
        <span className="text-xs flex items-center">
          <Users size={12} className="mr-1" />
          {room.capacity}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded font-medium ${config.bg} ${config.color}`}>
          {config.label}
        </span>
      </div>
      <p className="text-sm font-bold mt-2">{room.base_price} kn</p>
    </div>
  );
}

// Room/Reservation Modal
function RoomModal({
  isOpen,
  onClose,
  room,
  reservations,
  onStatusChange,
  onCheckIn,
  onCheckOut,
  onAddReservation,
  onUpdateReservation,
  onCancelReservation
}: {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  reservations: Reservation[];
  onStatusChange: (status: RoomStatus) => void;
  onCheckIn: (reservationId: string) => void;
  onCheckOut: () => void;
  onAddReservation: (data: any) => void;
  onUpdateReservation: (id: string, data: any) => void;
  onCancelReservation: (id: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<'details' | 'reservation'>('details');
  const [reservationForm, setReservationForm] = useState({
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    check_in: '',
    check_out: '',
    adults: 1,
    children: 0,
    notes: '',
  });

  if (!isOpen || !room) return null;

  const config = roomStatusConfig[room.status];
  const roomReservations = reservations.filter((r) => r.room_id === room.id && r.status !== 'cancelled');
  const activeReservation = roomReservations.find((r) => r.status === 'confirmed' || r.status === 'checked_in');

  const handleReservationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const checkIn = new Date(reservationForm.check_in);
    const checkOut = new Date(reservationForm.check_out);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

    onAddReservation({
      room_id: room.id,
      ...reservationForm,
      total_nights: nights,
      total_amount: nights * room.base_price,
    });
    setActiveTab('details');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-lg m-4 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold">Soba {room.number}</h2>
            <p className="text-sm text-slate-500">{roomTypeLabels[room.type]} • {room.capacity} osoba</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <div className="flex space-x-1 bg-slate-100 rounded-lg p-1 mb-6">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium ${activeTab === 'details' ? 'bg-white shadow-sm' : ''}`}
          >
            Detalji
          </button>
          <button
            onClick={() => setActiveTab('reservation')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium ${activeTab === 'reservation' ? 'bg-white shadow-sm' : ''}`}
          >
            {activeReservation ? 'Rezervacija' : 'Nova rezervacija'}
          </button>
        </div>

        {activeTab === 'details' ? (
          <div className="space-y-4">
            {/* Status Actions */}
            <div>
              <h3 className="font-semibold mb-3">Status sobe</h3>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(roomStatusConfig) as RoomStatus[]).map((status) => {
                  const cfg = roomStatusConfig[status];
                  const Icon = cfg.icon;
                  return (
                    <button
                      key={status}
                      onClick={() => onStatusChange(status)}
                      className={`p-3 rounded-lg border-2 flex items-center space-x-2 transition-colors ${
                        room.status === status ? `${cfg.bg} ${cfg.color} ${cfg.color.replace('text-', 'border-').replace('600', '200')}` : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <Icon size={16} />
                      <span className="text-sm font-medium">{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Reservation */}
            {activeReservation && (
              <div className="bg-slate-50 rounded-lg p-4">
                <h3 className="font-semibold mb-3">Aktivna rezervacija</h3>
                <div className="space-y-2">
                  <p><span className="text-slate-500">Gost:</span> <strong>{activeReservation.guest_name}</strong></p>
                  <p><span className="text-slate-500">Check-in:</span> {activeReservation.check_in}</p>
                  <p><span className="text-slate-500">Check-out:</span> {activeReservation.check_out}</p>
                  <p><span className="text-slate-500">Noćenja:</span> {activeReservation.total_nights}</p>
                  <p><span className="text-slate-500">Iznos:</span> <strong>{activeReservation.total_amount} kn</strong></p>
                </div>

                {activeReservation.status === 'confirmed' && (
                  <button
                    onClick={() => onCheckIn(activeReservation.id)}
                    className="w-full mt-4 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700"
                  >
                    <DoorOpen size={18} className="inline mr-2" />
                    Check-in
                  </button>
                )}

                {activeReservation.status === 'checked_in' && (
                  <button
                    onClick={onCheckOut}
                    className="w-full mt-4 py-2 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700"
                  >
                    <CreditCard size={18} className="inline mr-2" />
                    Check-out
                  </button>
                )}

                <button
                  onClick={() => onCancelReservation(activeReservation.id)}
                  className="w-full mt-2 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                >
                  Otkaži rezervaciju
                </button>
              </div>
            )}

            {/* Amenities */}
            {room.amenities.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Pogodnosti</h3>
                <div className="flex flex-wrap gap-2">
                  {room.amenities.map((amenity) => (
                    <span key={amenity} className="px-3 py-1 bg-slate-100 rounded-full text-sm">
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Reservation Form */
          <form onSubmit={handleReservationSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ime gosta *</label>
              <input
                type="text"
                required
                value={reservationForm.guest_name}
                onChange={(e) => setReservationForm({ ...reservationForm, guest_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={reservationForm.guest_email}
                  onChange={(e) => setReservationForm({ ...reservationForm, guest_email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Telefon</label>
                <input
                  type="tel"
                  value={reservationForm.guest_phone}
                  onChange={(e) => setReservationForm({ ...reservationForm, guest_phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Check-in *</label>
                <input
                  type="date"
                  required
                  value={reservationForm.check_in}
                  onChange={(e) => setReservationForm({ ...reservationForm, check_in: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Check-out *</label>
                <input
                  type="date"
                  required
                  value={reservationForm.check_out}
                  onChange={(e) => setReservationForm({ ...reservationForm, check_out: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Odrasli</label>
                <input
                  type="number"
                  min="1"
                  max={room.capacity}
                  value={reservationForm.adults}
                  onChange={(e) => setReservationForm({ ...reservationForm, adults: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Djeca</label>
                <input
                  type="number"
                  min="0"
                  value={reservationForm.children}
                  onChange={(e) => setReservationForm({ ...reservationForm, children: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bilješke</label>
              <textarea
                value={reservationForm.notes}
                onChange={(e) => setReservationForm({ ...reservationForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                rows={2}
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-lg">
              <p className="text-sm text-slate-600">
                Cijena: <strong>{room.base_price} kn/noć</strong>
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className="flex-1 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700"
              >
                Kreiraj rezervaciju
              </button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

// Main Rooms Page
function RoomsPage() {
  const { company } = useAuthStore();
  const { rooms, reservations, addRoom, updateRoom, addReservation, updateReservation, cancelReservation, checkIn, checkOut, getRoomsByCompany, getRoomsByStatus, getReservationsByCompany, getTodayCheckIns, getTodayCheckOuts, getRoomStats } = useRoomStore();

  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<RoomStatus | 'all'>('all');
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  if (!company) return null;

  let companyRooms = getRoomsByCompany(company.id);
  const companyReservations = getReservationsByCompany(company.id);
  const stats = getRoomStats(company.id);
  const todayCheckIns = getTodayCheckIns(company.id);
  const todayCheckOuts = getTodayCheckOuts(company.id);

  if (statusFilter !== 'all') {
    companyRooms = companyRooms.filter((r) => r.status === statusFilter);
  }

  if (floorFilter !== 'all') {
    companyRooms = companyRooms.filter((r) => r.floor === floorFilter);
  }

  const floors = [...new Set(getRoomsByCompany(company.id).map((r) => r.floor))].sort((a, b) => a - b);

  const handleRoomClick = (room: Room) => {
    setSelectedRoom(room);
    setIsModalOpen(true);
  };

  const handleStatusChange = (status: RoomStatus) => {
    if (selectedRoom) {
      updateRoom(selectedRoom.id, { status });
      setSelectedRoom({ ...selectedRoom, status });
    }
  };

  const handleCheckIn = (reservationId: string) => {
    if (selectedRoom) {
      checkIn(selectedRoom.id, reservationId);
    }
  };

  const handleCheckOut = () => {
    if (selectedRoom) {
      checkOut(selectedRoom.id);
      setIsModalOpen(false);
      setSelectedRoom(null);
    }
  };

  const handleAddReservation = (data: any) => {
    addReservation({
      company_id: company.id,
      ...data,
      status: 'confirmed',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sobe</h1>
          <p className="text-slate-500">Upravljanje sobama i rezervacijama</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex space-x-1 bg-slate-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded ${viewMode === 'grid' ? 'bg-white shadow-sm' : ''}`}
            >
              <Grid3X3 size={18} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded ${viewMode === 'list' ? 'bg-white shadow-sm' : ''}`}
            >
              <List size={18} />
            </button>
          </div>
          <button
            onClick={() => {
              const newRoom = addRoom({
                company_id: company.id,
                number: String(100 + companyRooms.length + 1),
                type: 'double',
                floor: 1,
                capacity: 2,
                bed_count: 1,
                base_price: 500,
                amenities: ['WiFi', 'TV', 'Kupaonica'],
                status: 'available',
                is_active: true,
              });
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus size={20} />
            <span>Dodaj sobu</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Ukupno</p>
          <p className="text-2xl font-bold">{stats.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase text-emerald-600">Slobodne</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.available}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase text-rose-600">Zauzete</p>
          <p className="text-2xl font-bold text-rose-600">{stats.occupied}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase text-amber-600">Rezervirane</p>
          <p className="text-2xl font-bold text-amber-600">{stats.reserved}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Check-in danas</p>
          <p className="text-2xl font-bold text-blue-600">{todayCheckIns.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Check-out danas</p>
          <p className="text-2xl font-bold text-purple-600">{todayCheckOuts.length}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as RoomStatus | 'all')}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">Svi statusi</option>
          <option value="available">Slobodne</option>
          <option value="occupied">Zauzete</option>
          <option value="reserved">Rezervirane</option>
          <option value="cleaning">Čišćenje</option>
          <option value="maintenance">Održavanje</option>
        </select>

        {floors.length > 0 && (
          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
            className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Svi katovi</option>
            {floors.map((floor) => (
              <option key={floor} value={floor}>{floor}. kat</option>
            ))}
          </select>
        )}
      </div>

      {/* Rooms Grid */}
      {viewMode === 'grid' ? (
        <Card className="p-6">
          {companyRooms.length === 0 ? (
            <div className="text-center py-12">
              <BedDouble className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Nema definiranih soba</p>
              <p className="text-sm text-slate-400 mt-1">Dodajte prvu sobu</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {companyRooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  onClick={() => handleRoomClick(room)}
                />
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-200">
            {companyRooms.map((room) => {
              const config = roomStatusConfig[room.status];
              return (
                <div
                  key={room.id}
                  onClick={() => handleRoomClick(room)}
                  className="p-4 hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${config.bg}`}>
                      <BedDouble size={20} className={config.color} />
                    </div>
                    <div>
                      <p className="font-semibold">Soba {room.number}</p>
                      <p className="text-sm text-slate-500">{roomTypeLabels[room.type]} • {room.floor}. kat</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.bg} ${config.color}`}>
                      {config.label}
                    </span>
                    <p className="text-sm font-bold mt-1">{room.base_price} kn</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Room Modal */}
      <RoomModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedRoom(null);
        }}
        room={selectedRoom}
        reservations={companyReservations}
        onStatusChange={handleStatusChange}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onAddReservation={handleAddReservation}
        onUpdateReservation={updateReservation}
        onCancelReservation={cancelReservation}
      />
    </div>
  );
}

export default function GuardedRoomsPage() {
  return (
    <ModuleRouteGuard requiredFeature="rooms_housekeeping">
      <RoomsPage />
    </ModuleRouteGuard>
  );
}
