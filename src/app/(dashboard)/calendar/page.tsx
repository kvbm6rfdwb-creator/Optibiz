// src/app/(dashboard)/calendar/page.tsx
// Module A: Calendar - Full appointment booking with week view

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/store/useAuthStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useClientStore } from '@/store/useClientStore';
import { Appointment, AppointmentStatus } from '@/types';
import {
  CalendarDays, Plus, ChevronLeft, ChevronRight, Clock,
  User, CheckCircle, XCircle, AlertCircle, MoreVertical,
  Trash2, Edit2, Mail
} from 'lucide-react';

// Status config
const statusConfig: Record<AppointmentStatus, { label: string; color: string; bg: string }> = {
  scheduled: { label: 'Zakazan', color: 'text-blue-700', bg: 'bg-blue-100' },
  completed: { label: 'Završen', color: 'text-emerald-700', bg: 'bg-emerald-100' },
  cancelled: { label: 'Otkazan', color: 'text-red-700', bg: 'bg-red-100' },
  no_show: { label: 'Nepojavljivanje', color: 'text-amber-700', bg: 'bg-amber-100' },
};

// Helper functions
const formatDateHR = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('hr-HR', { weekday: 'short', day: 'numeric', month: 'short' });
};

const getWeekDays = (currentDate: Date) => {
  const startOfWeek = new Date(currentDate);
  const day = startOfWeek.getDay();
  const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  startOfWeek.setDate(diff);

  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    return date;
  });
};

const formatTimeDisplay = (time: string) => time;

// Appointment Modal
function AppointmentModal({
  isOpen,
  onClose,
  appointment,
  onSave,
  onDelete,
  clients,
}: {
  isOpen: boolean;
  onClose: () => void;
  appointment?: Appointment | null;
  onSave: (data: any) => void;
  onDelete?: (id: string) => void;
  clients: any[];
}) {
  const [formData, setFormData] = useState({
    title: appointment?.title || '',
    client_id: appointment?.client_id || '',
    date: appointment?.date || new Date().toISOString().split('T')[0],
    start_time: appointment?.start_time || '09:00',
    end_time: appointment?.end_time || '10:00',
    service: appointment?.service || '',
    price: appointment?.price || '',
    notes: appointment?.notes || '',
    status: appointment?.status || 'scheduled',
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      price: formData.price ? parseFloat(String(formData.price)) : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-lg p-6 m-4">
        <h2 className="text-xl font-bold mb-4">
          {appointment ? 'Uredi termin' : 'Novi termin'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Naziv/usluga *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="npr. Šišanje"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Klijent</label>
            <select
              value={formData.client_id}
              onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Odaberi klijenta --</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.first_name} {client.last_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Datum *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Početak *</label>
              <input
                type="time"
                required
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kraj *</label>
              <input
                type="time"
                required
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cijena (kn)</label>
              <input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'scheduled' | 'completed' | 'cancelled' | 'no_show' })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="scheduled">Zakazan</option>
                <option value="completed">Završen</option>
                <option value="cancelled">Otkazan</option>
                <option value="no_show">Nepojavljivanje</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Bilješke</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Dodatne napomene..."
            />
          </div>

          <div className="flex justify-between pt-4">
            <div>
              {appointment && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Jeste li sigurni da želite obrisati ovaj termin?')) {
                      onDelete(appointment.id);
                      onClose();
                    }
                  }}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center space-x-2"
                >
                  <Trash2 size={18} />
                  <span>Obriši</span>
                </button>
              )}
            </div>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {appointment ? 'Spremi promjene' : 'Kreiraj termin'}
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Main Calendar Page
function CalendarPage() {
  const searchParams = useSearchParams();
  const { company } = useAuthStore();
  const { appointments, addAppointment, updateAppointment, deleteAppointment, getAppointmentsByCompany, fetchAppointments } = useCalendarStore();
  const { clients, getClientsByCompany, fetchClients } = useClientStore();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'week' | 'day'>('week');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check search params on mount (client-side only to avoid hydration mismatch)
  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setIsModalOpen(true);
    }
  }, [searchParams]);

  // Fetch appointments and clients on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchAppointments(), fetchClients()]);
      setIsLoading(false);
    };
    loadData();
  }, [fetchAppointments, fetchClients]);

  if (!company) return null;

  const companyClients = getClientsByCompany(company.id);
  const companyAppointments = getAppointmentsByCompany(company.id);

  const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate]);
  const weekStart = weekDays[0];
  const weekEnd = weekDays[6];

  // Stats
  const today = new Date().toISOString().split('T')[0];
  const todayAppointments = companyAppointments.filter(a => a.date === today && a.status !== 'cancelled');
  const weekAppointments = companyAppointments.filter(a => {
    const d = new Date(a.date);
    return d >= weekDays[0] && d <= weekDays[6] && a.status !== 'cancelled';
  });
  const monthAppointments = companyAppointments.filter(a => {
    const d = new Date(a.date);
    return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear() && a.status !== 'cancelled';
  });

  // Time slots (8:00 - 20:00)
  const timeSlots = Array.from({ length: 25 }, (_, i) => {
    const hour = Math.floor(i / 2) + 8;
    const minute = (i % 2) * 30;
    return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  });

  const handlePrevWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() - 7);
    setCurrentDate(newDate);
  };

  const handleNextWeek = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + 7);
    setCurrentDate(newDate);
  };

  const handleSaveAppointment = (data: any) => {
    if (editingAppointment) {
      updateAppointment(editingAppointment.id, data);
    } else {
      addAppointment({
        ...data,
        company_id: company.id,
        client_name: companyClients.find(c => c.id === data.client_id)?.first_name + ' ' + companyClients.find(c => c.id === data.client_id)?.last_name,
      });
    }
    setEditingAppointment(null);
  };

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setIsModalOpen(true);
  };

  const handleNew = () => {
    setEditingAppointment(null);
    setIsModalOpen(true);
  };

  const handleSendReminder = async (appointmentId: string) => {
    try {
      const response = await fetch('/api/appointments/send-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId }),
      });

      if (response.ok) {
        alert('Podsjetnik uspješno poslan!');
      } else {
        const error = await response.json();
        alert(error.error || 'Greška pri slanju podsjetnika');
      }
    } catch (error) {
      alert('Greška pri slanju podsjetnika');
    }
  };

  const getAppointmentsForDay = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return companyAppointments
      .filter(a => a.date === dateStr)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kalendar</h1>
          <p className="text-slate-500 mt-1">Upravljanje terminima i rezervacijama</p>
        </div>
        <button
          onClick={handleNew}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          <span>Novi termin</span>
        </button>
      </div>

      {/* Navigation */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4">
            <button onClick={handlePrevWeek} className="p-2 hover:bg-slate-100 rounded-lg">
              <ChevronLeft size={20} />
            </button>
            <h2 className="text-lg font-semibold">
              {weekStart.toLocaleDateString('hr-HR', { day: 'numeric', month: 'long' })} - {weekEnd.toLocaleDateString('hr-HR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </h2>
            <button onClick={handleNextWeek} className="p-2 hover:bg-slate-100 rounded-lg">
              <ChevronRight size={20} />
            </button>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setView('day')}
              className={`px-3 py-1 text-sm font-medium rounded-lg ${view === 'day' ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              Dan
            </button>
            <button
              onClick={() => setView('week')}
              className={`px-3 py-1 text-sm font-medium rounded-lg ${view === 'week' ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              Tjedan
            </button>
          </div>
        </div>

        {/* Week Grid */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          {/* Days Header */}
          <div className="grid grid-cols-8 border-b border-slate-200 bg-slate-50">
            <div className="p-3 text-center text-sm font-medium text-slate-500 border-r border-slate-200">Vrijeme</div>
            {weekDays.map((day, i) => {
              const isToday = day.toISOString().split('T')[0] === today;
              return (
                <div
                  key={i}
                  className={`p-3 text-center border-r border-slate-200 last:border-r-0 ${isToday ? 'bg-blue-50' : ''}`}
                >
                  <div className={`text-sm font-semibold ${isToday ? 'text-blue-700' : 'text-slate-700'}`}>
                    {day.toLocaleDateString('hr-HR', { weekday: 'short' })}
                  </div>
                  <div className={`text-xs ${isToday ? 'text-blue-600' : 'text-slate-500'}`}>
                    {day.getDate()}.
                  </div>
                </div>
              );
            })}
          </div>

          {/* Time Slots */}
          <div className="max-h-[500px] overflow-y-auto">
            {timeSlots.map((time, timeIndex) => (
              <div key={time} className="grid grid-cols-8 border-b border-slate-100 min-h-[50px]">
                <div className="p-2 text-xs text-slate-400 border-r border-slate-200 flex items-center justify-center">
                  {time}
                </div>
                {weekDays.map((day, dayIndex) => {
                  const dayAppointments = getAppointmentsForDay(day).filter(a => {
                    const startMinutes = parseInt(a.start_time.split(':')[0]) * 60 + parseInt(a.start_time.split(':')[1]);
                    const slotMinutes = parseInt(time.split(':')[0]) * 60 + parseInt(time.split(':')[1]);
                    return startMinutes === slotMinutes;
                  });

                  return (
                    <div
                      key={dayIndex}
                      className="border-r border-slate-100 last:border-r-0 p-1 relative hover:bg-slate-50 cursor-pointer"
                      onClick={() => {
                        const dateStr = day.toISOString().split('T')[0];
                        setEditingAppointment({
                          id: '',
                          company_id: company.id,
                          title: '',
                          date: dateStr,
                          start_time: time,
                          end_time: `${(parseInt(time.split(':')[0]) + 1).toString().padStart(2, '0')}:${time.split(':')[1]}`,
                          status: 'scheduled',
                          created_at: '',
                          updated_at: '',
                        } as Appointment);
                        setIsModalOpen(true);
                      }}
                    >
                      {dayAppointments.map((apt) => (
                        <div
                          key={apt.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(apt);
                          }}
                          className={`text-xs p-1.5 rounded mb-1 cursor-pointer hover:shadow-md transition-shadow ${statusConfig[apt.status].bg} group relative`}
                        >
                          <div className={`font-medium truncate ${statusConfig[apt.status].color}`}>
                            {apt.start_time} {apt.title}
                          </div>
                          {apt.client_name && (
                            <div className="text-slate-500 truncate text-[10px]">{apt.client_name}</div>
                          )}
                          {/* Send Reminder Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSendReminder(apt.id);
                            }}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-white/80 hover:bg-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Pošalji podsjetnik"
                          >
                            <Mail size={10} className="text-slate-500" />
                          </button>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <CalendarDays className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Današnji termini</p>
              <p className="text-xl font-bold">{todayAppointments.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <CalendarDays className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Ovaj tjedan</p>
              <p className="text-xl font-bold">{weekAppointments.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <CalendarDays className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Ovaj mjesec</p>
              <p className="text-xl font-bold">{monthAppointments.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Modal */}
      <AppointmentModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingAppointment(null);
        }}
        appointment={editingAppointment}
        onSave={handleSaveAppointment}
        onDelete={deleteAppointment}
        clients={companyClients}
      />
    </div>
  );
}

export default function GuardedCalendarPage() {
  return (
    <ModuleRouteGuard requiredFeature="calendar_booking">
      <CalendarPage />
    </ModuleRouteGuard>
  );
}
