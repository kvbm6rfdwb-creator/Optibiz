// src/app/(dashboard)/shifts/page.tsx
// Module E: Shifts - Staff management and weekly shift scheduling

'use client';

import React, { useState, useMemo } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/store/useAuthStore';
import { useShiftStore, Staff, Shift, ShiftType } from '@/store/useShiftStore';
import {
  Clock, Plus, Calendar, ChevronLeft, ChevronRight, Users,
  Trash2, Edit2, Sun, Moon, Sunrise, Sunset, MapPin,
  CheckCircle, AlertCircle, Briefcase
} from 'lucide-react';

const shiftTypeConfig: Record<ShiftType, { label: string; icon: React.ElementType; color: string }> = {
  morning: { label: 'Jutarnja', icon: Sunrise, color: 'bg-amber-100 text-amber-700 border-amber-200' },
  afternoon: { label: 'Popodnevna', icon: Sun, color: 'bg-orange-100 text-orange-700 border-orange-200' },
  night: { label: 'Noćna', icon: Moon, color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
  custom: { label: 'Prilagođena', icon: Clock, color: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const weekDays = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned'];

// Staff Modal
function StaffModal({
  isOpen,
  onClose,
  staff,
  onSave,
  onDelete
}: {
  isOpen: boolean;
  onClose: () => void;
  staff?: Staff | null;
  onSave: (data: any) => void;
  onDelete?: (id: string) => void;
}) {
  const [formData, setFormData] = useState({
    first_name: staff?.first_name || '',
    last_name: staff?.last_name || '',
    email: staff?.email || '',
    phone: staff?.phone || '',
    role: staff?.role || '',
    hourly_rate: staff?.hourly_rate || 0,
    is_active: staff?.is_active !== false,
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md m-4 p-6">
        <h2 className="text-xl font-bold mb-6">
          {staff ? 'Uredi osoblje' : 'Novi zaposlenik'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ime *</label>
              <input
                type="text"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Prezime *</label>
              <input
                type="text"
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Pozicija / Uloga</label>
            <input
              type="text"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="npr. Konobar, Kuhar, Recepcionar..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefon</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Satnica (kn/h)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.hourly_rate}
              onChange={(e) => setFormData({ ...formData, hourly_rate: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {staff && (
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500"
              />
              <label htmlFor="is_active" className="text-sm font-medium text-slate-700">
                Aktivan zaposlenik
              </label>
            </div>
          )}

          <div className="flex justify-between pt-4">
            {staff && onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Jeste li sigurni da želite obrisati ovog zaposlenika?')) {
                    onDelete(staff.id);
                    onClose();
                  }
                }}
                className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center space-x-2"
              >
                <Trash2 size={18} />
                <span>Obriši</span>
              </button>
            )}
            <div className="flex space-x-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                {staff ? 'Spremi' : 'Dodaj'}
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Shift Modal
function ShiftModal({
  isOpen,
  onClose,
  shift,
  staff,
  selectedDate,
  onSave,
  onDelete
}: {
  isOpen: boolean;
  onClose: () => void;
  shift?: Shift | null;
  staff: Staff[];
  selectedDate: string;
  onSave: (data: any) => void;
  onDelete?: (id: string) => void;
}) {
  const [formData, setFormData] = useState({
    staff_id: shift?.staff_id || '',
    date: shift?.date || selectedDate,
    start_time: shift?.start_time || '08:00',
    end_time: shift?.end_time || '16:00',
    type: shift?.type || 'morning',
    notes: shift?.notes || '',
    is_published: shift?.is_published || false,
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  const selectedStaff = staff.find((s) => s.id === formData.staff_id);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md m-4 p-6">
        <h2 className="text-xl font-bold mb-6">
          {shift ? 'Uredi smjenu' : 'Nova smjena'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Zaposlenik *</label>
            <select
              required
              value={formData.staff_id}
              onChange={(e) => setFormData({ ...formData, staff_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="">-- Odaberi zaposlenika --</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.first_name} {s.last_name} {s.role && `(${s.role})`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Datum</label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Početak</label>
              <input
                type="time"
                required
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kraj</label>
              <input
                type="time"
                required
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tip smjene</label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(shiftTypeConfig) as ShiftType[]).map((type) => {
                const config = shiftTypeConfig[type];
                const Icon = config.icon;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFormData({ ...formData, type })}
                    className={`p-3 rounded-lg border-2 flex items-center space-x-2 transition-colors ${
                      formData.type === type
                        ? config.color
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Icon size={18} />
                    <span className="text-sm font-medium">{config.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Bilješke</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              rows={2}
              placeholder="Posebne napomene..."
            />
          </div>

          {shift && (
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="is_published"
                checked={formData.is_published}
                onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500"
              />
              <label htmlFor="is_published" className="text-sm font-medium text-slate-700">
                Objavi smjenu (vidljivo osoblju)
              </label>
            </div>
          )}

          <div className="flex justify-between pt-4">
            {shift && onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Jeste li sigurni da želite obrisati ovu smjenu?')) {
                    onDelete(shift.id);
                    onClose();
                  }
                }}
                className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center space-x-2"
              >
                <Trash2 size={18} />
                <span>Obriši</span>
              </button>
            )}
            <div className="flex space-x-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                {shift ? 'Spremi' : 'Dodaj smjenu'}
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Main Shifts Page
function ShiftsPage() {
  const { company } = useAuthStore();
  const { staff, shifts, addStaff, updateStaff, deleteStaff, addShift, updateShift, deleteShift, getStaffByCompany, getShiftsByWeek } = useShiftStore();

  const [activeTab, setActiveTab] = useState<'schedule' | 'staff'>('schedule');
  const [currentWeek, setCurrentWeek] = useState(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1); // Monday
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
  });
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  if (!company) return null;

  const companyStaff = getStaffByCompany(company.id);
  const weekShifts = getShiftsByWeek(company.id, currentWeek.toISOString().split('T')[0]);

  // Generate week dates
  const weekDates = useMemo(() => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(currentWeek);
      date.setDate(date.getDate() + i);
      dates.push({
        date,
        dateStr: date.toISOString().split('T')[0],
        dayName: weekDays[i],
        isToday: date.toDateString() === new Date().toDateString(),
      });
    }
    return dates;
  }, [currentWeek]);

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newWeek = new Date(currentWeek);
    newWeek.setDate(newWeek.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeek(newWeek);
  };

  const handleSaveStaff = (data: any) => {
    if (editingStaff) {
      updateStaff(editingStaff.id, data);
    } else {
      addStaff({
        ...data,
        company_id: company.id,
      });
    }
    setEditingStaff(null);
  };

  const handleSaveShift = (data: any) => {
    if (editingShift) {
      updateShift(editingShift.id, data);
    } else {
      addShift({
        ...data,
        company_id: company.id,
      });
    }
    setEditingShift(null);
  };

  const formatWeekRange = () => {
    const end = new Date(currentWeek);
    end.setDate(end.getDate() + 6);
    return `${currentWeek.toLocaleDateString('hr-HR', { day: 'numeric', month: 'short' })} - ${end.toLocaleDateString('hr-HR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  };

  const calculateShiftHours = (shift: Shift) => {
    const [startH, startM] = shift.start_time.split(':').map(Number);
    const [endH, endM] = shift.end_time.split(':').map(Number);
    return endH - startH + (endM - startM) / 60;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Smjene</h1>
          <p className="text-slate-500">Raspored radnih smjena i osoblje</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'schedule'
                ? 'bg-orange-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Calendar size={18} className="inline mr-2" />
            Raspored
          </button>
          <button
            onClick={() => setActiveTab('staff')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'staff'
                ? 'bg-orange-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users size={18} className="inline mr-2" />
            Osoblje ({companyStaff.length})
          </button>
        </div>
      </div>

      {activeTab === 'schedule' ? (
        <>
          {/* Week Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigateWeek('prev')}
              className="p-2 rounded-lg hover:bg-slate-100"
            >
              <ChevronLeft size={24} />
            </button>
            <div className="text-center">
              <h2 className="text-lg font-semibold">{formatWeekRange()}</h2>
              <p className="text-sm text-slate-500">
                {weekShifts.length} smjena • {weekShifts.reduce((sum, s) => sum + calculateShiftHours(s), 0).toFixed(1)} sati
              </p>
            </div>
            <button
              onClick={() => navigateWeek('next')}
              className="p-2 rounded-lg hover:bg-slate-100"
            >
              <ChevronRight size={24} />
            </button>
          </div>

          {/* Weekly Schedule Grid */}
          <Card className="overflow-hidden">
            <div className="grid grid-cols-7 divide-x divide-slate-200">
              {weekDates.map(({ date, dateStr, dayName, isToday }) => {
                const dayShifts = weekShifts.filter((s) => s.date === dateStr);
                return (
                  <div key={dateStr} className={`min-h-[300px] ${isToday ? 'bg-orange-50/50' : ''}`}>
                    <div className={`p-3 text-center border-b border-slate-200 ${isToday ? 'bg-orange-100' : 'bg-slate-50'}`}>
                      <p className={`text-sm font-medium ${isToday ? 'text-orange-700' : 'text-slate-600'}`}>
                        {dayName}
                      </p>
                      <p className={`text-lg font-bold ${isToday ? 'text-orange-800' : 'text-slate-900'}`}>
                        {date.getDate()}.
                      </p>
                    </div>
                    <div className="p-2 space-y-2">
                      {dayShifts.map((shift) => {
                        const config = shiftTypeConfig[shift.type];
                        const Icon = config.icon;
                        return (
                          <div
                            key={shift.id}
                            onClick={() => {
                              setEditingShift(shift);
                              setIsShiftModalOpen(true);
                            }}
                            className={`p-2 rounded-lg border cursor-pointer hover:shadow-sm transition-shadow ${config.color}`}
                          >
                            <div className="flex items-center space-x-1 mb-1">
                              <Icon size={14} />
                              <span className="text-xs font-medium">{config.label}</span>
                            </div>
                            <p className="font-semibold text-sm">{shift.staff_name}</p>
                            <p className="text-xs opacity-75">
                              {shift.start_time} - {shift.end_time}
                            </p>
                          </div>
                        );
                      })}
                      <button
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setEditingShift(null);
                          setIsShiftModalOpen(true);
                        }}
                        className="w-full p-2 border-2 border-dashed border-slate-300 rounded-lg text-slate-400 hover:border-orange-400 hover:text-orange-500 transition-colors"
                      >
                        <Plus size={16} className="mx-auto" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      ) : (
        /* Staff Tab */
        <Card>
          <div className="p-4 border-b border-slate-200">
            <button
              onClick={() => {
                setEditingStaff(null);
                setIsStaffModalOpen(true);
              }}
              className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
            >
              <Plus size={20} />
              <span>Dodaj zaposlenika</span>
            </button>
          </div>

          {companyStaff.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Nema zaposlenika</p>
              <p className="text-sm text-slate-400 mt-1">Dodajte prvi zaposlenika</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {companyStaff.map((member) => {
                const stats = { totalShifts: 0, totalHours: 0, thisWeekHours: 0 }; // Simplified for demo
                return (
                  <div
                    key={member.id}
                    onClick={() => {
                      setEditingStaff(member);
                      setIsStaffModalOpen(true);
                    }}
                    className="p-4 hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 font-semibold">
                        {member.first_name[0]}{member.last_name[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {member.first_name} {member.last_name}
                        </p>
                        <p className="text-sm text-slate-500">{member.role || 'Bez pozicije'}</p>
                        {member.hourly_rate && member.hourly_rate > 0 && (
                          <p className="text-xs text-slate-400">{member.hourly_rate} kn/h</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      {member.phone && (
                        <p className="text-sm text-slate-500">{member.phone}</p>
                      )}
                      {member.email && (
                        <p className="text-xs text-slate-400">{member.email}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Staff Modal */}
      <StaffModal
        isOpen={isStaffModalOpen}
        onClose={() => {
          setIsStaffModalOpen(false);
          setEditingStaff(null);
        }}
        staff={editingStaff}
        onSave={handleSaveStaff}
        onDelete={deleteStaff}
      />

      {/* Shift Modal */}
      <ShiftModal
        isOpen={isShiftModalOpen}
        onClose={() => {
          setIsShiftModalOpen(false);
          setEditingShift(null);
        }}
        shift={editingShift}
        staff={companyStaff}
        selectedDate={selectedDate}
        onSave={handleSaveShift}
        onDelete={deleteShift}
      />
    </div>
  );
}

export default function GuardedShiftsPage() {
  return (
    <ModuleRouteGuard requiredFeature="resources_shifts">
      <ShiftsPage />
    </ModuleRouteGuard>
  );
}
