// src/app/(dashboard)/bookings/page.tsx
// Module A: Bookings - Full appointment list view with CRUD

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/store/useAuthStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useClientStore } from '@/store/useClientStore';
import { Appointment, AppointmentStatus } from '@/types';
import {
  CalendarCheck, Plus, Search, Filter, Trash2, Edit2, CheckCircle,
  XCircle, AlertCircle, Clock, User, ChevronLeft, ChevronRight
} from 'lucide-react';

// Status config
const statusConfig: Record<AppointmentStatus, { label: string; color: string; bg: string; variant: 'default' | 'secondary' | 'danger' | 'outline' }> = {
  scheduled: { label: 'Zakazan', color: 'text-blue-700', bg: 'bg-blue-100', variant: 'default' },
  completed: { label: 'Završen', color: 'text-emerald-700', bg: 'bg-emerald-100', variant: 'secondary' },
  cancelled: { label: 'Otkazan', color: 'text-red-700', bg: 'bg-red-100', variant: 'danger' },
  no_show: { label: 'Nepojavljivanje', color: 'text-amber-700', bg: 'bg-amber-100', variant: 'outline' },
};

// Booking Modal Component
function BookingModal({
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
          {appointment?.id ? 'Uredi rezervaciju' : 'Nova rezervacija'}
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
                onChange={(e) => setFormData({ ...formData, status: e.target.value as AppointmentStatus })}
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
              {appointment?.id && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Jeste li sigurni da želite obrisati ovu rezervaciju?')) {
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
                {appointment?.id ? 'Spremi promjene' : 'Kreiraj rezervaciju'}
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Main Bookings Page
function BookingsPage() {
  const { company } = useAuthStore();
  const {
    appointments,
    fetchAppointments,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    getAppointmentsByCompany,
    markAsCompleted,
    markAsCancelled,
  } = useCalendarStore();
  const { clients, fetchClients, getClientsByCompany } = useClientStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch data on mount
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

  // Filter appointments
  const filteredAppointments = useMemo(() => {
    return companyAppointments
      .filter((apt) => {
        if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          return (
            apt.title.toLowerCase().includes(query) ||
            apt.client_name?.toLowerCase().includes(query) ||
            apt.service?.toLowerCase().includes(query)
          );
        }
        return true;
      })
      .sort((a, b) => {
        // Sort by date descending, then by start time
        const dateCompare = new Date(b.date).getTime() - new Date(a.date).getTime();
        if (dateCompare !== 0) return dateCompare;
        return a.start_time.localeCompare(b.start_time);
      });
  }, [companyAppointments, statusFilter, searchQuery]);

  // Stats
  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return {
      total: companyAppointments.length,
      today: companyAppointments.filter((a) => a.date === today && a.status !== 'cancelled').length,
      upcoming: companyAppointments.filter((a) => a.date >= today && a.status === 'scheduled').length,
      completed: companyAppointments.filter((a) => a.status === 'completed').length,
    };
  }, [companyAppointments]);

  const handleSave = async (data: any) => {
    if (editingAppointment) {
      await updateAppointment(editingAppointment.id, data);
    } else {
      await addAppointment({
        ...data,
        company_id: company.id,
        client_name: companyClients.find((c) => c.id === data.client_id)?.first_name + ' ' + companyClients.find((c) => c.id === data.client_id)?.last_name,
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

  const formatDateHR = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('hr-HR', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Rezervacije</h1>
            <p className="text-slate-500 mt-1">Učitavanje...</p>
          </div>
        </div>
        <Card className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="h-20 bg-slate-200 rounded"></div>
            <div className="h-20 bg-slate-200 rounded"></div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rezervacije</h1>
          <p className="text-slate-500 mt-1">Pregled i upravljanje rezervacijama</p>
        </div>
        <button
          onClick={handleNew}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} />
          <span>Nova rezervacija</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <CalendarCheck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Ukupno</p>
              <p className="text-xl font-bold">{stats.total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Clock className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Danas</p>
              <p className="text-xl font-bold">{stats.today}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <CalendarCheck className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Nadolazeći</p>
              <p className="text-xl font-bold">{stats.upcoming}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Završeni</p>
              <p className="text-xl font-bold">{stats.completed}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Pretraži rezervacije..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Filter size={20} className="text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as AppointmentStatus | 'all')}
              className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Svi statusi</option>
              <option value="scheduled">Zakazani</option>
              <option value="completed">Završeni</option>
              <option value="cancelled">Otkazani</option>
              <option value="no_show">Nepojavljivanje</option>
            </select>
          </div>
        </div>

        {/* Appointments List */}
        <div className="mt-6">
          {filteredAppointments.length === 0 ? (
            <div className="text-center py-12">
              <CalendarCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Nema rezervacija</p>
              <p className="text-sm text-slate-400 mt-1">
                {searchQuery || statusFilter !== 'all' ? 'Pokušajte promijeniti filtere' : 'Kreirajte prvu rezervaciju'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`p-3 rounded-lg ${statusConfig[apt.status].bg}`}>
                      <Clock className={`w-5 h-5 ${statusConfig[apt.status].color}`} />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold text-slate-900">{apt.title}</h3>
                        <Badge variant={statusConfig[apt.status].variant}>{statusConfig[apt.status].label}</Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-slate-500 mt-1">
                        <span className="flex items-center space-x-1">
                          <CalendarCheck size={14} />
                          <span>{formatDateHR(apt.date)}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Clock size={14} />
                          <span>{apt.start_time} - {apt.end_time}</span>
                        </span>
                        {apt.client_name && (
                          <span className="flex items-center space-x-1">
                            <User size={14} />
                            <span>{apt.client_name}</span>
                          </span>
                        )}
                        {apt.price && (
                          <span className="font-medium text-slate-700">{apt.price.toFixed(2)} kn</span>
                        )}
                      </div>
                      {apt.notes && (
                        <p className="text-sm text-slate-400 mt-1">{apt.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {apt.status === 'scheduled' && (
                      <>
                        <button
                          onClick={() => markAsCompleted(apt.id)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          title="Označi kao završeno"
                        >
                          <CheckCircle size={18} />
                        </button>
                        <button
                          onClick={() => markAsCancelled(apt.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Otkaži"
                        >
                          <XCircle size={18} />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleEdit(apt)}
                      className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                      title="Uredi"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Jeste li sigurni da želite obrisati ovu rezervaciju?')) {
                          deleteAppointment(apt.id);
                        }
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      title="Obriši"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Modal */}
      <BookingModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingAppointment(null);
        }}
        appointment={editingAppointment}
        onSave={handleSave}
        onDelete={deleteAppointment}
        clients={companyClients}
      />
    </div>
  );
}

export default function GuardedBookingsPage() {
  return (
    <ModuleRouteGuard requiredFeature="calendar_booking">
      <BookingsPage />
    </ModuleRouteGuard>
  );
}
