// src/app/(dashboard)/klijenti/page.tsx
// Universal Core: Client CRM - Full CRUD with search, add, edit, delete

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useClientStore } from '@/store/useClientStore';
import { Client, ClientCreateInput } from '@/types';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Phone, 
  Mail, 
  MapPin, 
  CreditCard,
  X,
  ChevronDown,
  ChevronUp,
  User,
  Tag,
  Users,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { toast } from '@/components/Toaster';
import Pagination from '@/components/Pagination';

// Client Form Modal Component
function ClientFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  title,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ClientCreateInput) => void;
  initialData?: Client;
  title: string;
}) {
  const [formData, setFormData] = useState<ClientCreateInput>({
    first_name: initialData?.first_name || '',
    last_name: initialData?.last_name || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    oib: initialData?.oib || '',
    address: initialData?.address || '',
    city: initialData?.city || '',
    postal_code: initialData?.postal_code || '',
    country: initialData?.country || 'Hrvatska',
    notes: initialData?.notes || '',
    tags: initialData?.tags || [],
  });

  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.first_name.trim()) {
      newErrors.first_name = 'Ime je obavezno';
    }
    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Prezime je obavezno';
    }
    if (formData.email && !formData.email.includes('@')) {
      newErrors.email = 'Unesite valjanu email adresu';
    }
    if (formData.oib && formData.oib.length !== 11) {
      newErrors.oib = 'OIB mora imati 11 znamenki';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(formData);
    toast.success(initialData ? 'Klijent uspješno ažuriran' : 'Klijent uspješno spremljen');
    onClose();
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags?.includes(tagInput.trim())) {
      setFormData({ ...formData, tags: [...(formData.tags || []), tagInput.trim()] });
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({ ...formData, tags: formData.tags?.filter((t: string) => t !== tagToRemove) || [] });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Ime *
                </label>
                <input
                  type="text"
                  value={formData.first_name}
                  onChange={(e) => {
                    setFormData({ ...formData, first_name: e.target.value });
                    if (errors.first_name) setErrors({ ...errors, first_name: '' });
                  }}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                    errors.first_name 
                      ? 'border-red-300 focus:ring-red-500' 
                      : 'border-slate-200 focus:ring-cyan-500'
                  }`}
                  placeholder="Unesite ime"
                />
                {errors.first_name && (
                  <p className="text-red-500 text-xs mt-1">{errors.first_name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Prezime *
                </label>
                <input
                  type="text"
                  value={formData.last_name}
                  onChange={(e) => {
                    setFormData({ ...formData, last_name: e.target.value });
                    if (errors.last_name) setErrors({ ...errors, last_name: '' });
                  }}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                    errors.last_name 
                      ? 'border-red-300 focus:ring-red-500' 
                      : 'border-slate-200 focus:ring-cyan-500'
                  }`}
                  placeholder="Unesite prezime"
                />
                {errors.last_name && (
                  <p className="text-red-500 text-xs mt-1">{errors.last_name}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  <Mail size={14} className="inline mr-1" />
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    if (errors.email) setErrors({ ...errors, email: '' });
                  }}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                    errors.email 
                      ? 'border-red-300 focus:ring-red-500' 
                      : 'border-slate-200 focus:ring-cyan-500'
                  }`}
                  placeholder="email@primjer.com"
                />
                {errors.email && (
                  <p className="text-red-500 text-xs mt-1">{errors.email}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  <Phone size={14} className="inline mr-1" />
                  Telefon
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="+385 91 234 5678"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <CreditCard size={14} className="inline mr-1" />
                OIB (porezni broj)
              </label>
              <input
                type="text"
                value={formData.oib}
                onChange={(e) => {
                  setFormData({ ...formData, oib: e.target.value });
                  if (errors.oib) setErrors({ ...errors, oib: '' });
                }}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                  errors.oib 
                    ? 'border-red-300 focus:ring-red-500' 
                    : 'border-slate-200 focus:ring-cyan-500'
                }`}
                placeholder="12345678901"
                maxLength={11}
              />
              {errors.oib && (
                <p className="text-red-500 text-xs mt-1">{errors.oib}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <MapPin size={14} className="inline mr-1" />
                Adresa
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="Ulica i broj"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Grad</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="Zagreb"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Poštanski broj</label>
                <input
                  type="text"
                  value={formData.postal_code}
                  onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="10000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Država</label>
                <input
                  type="text"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="Hrvatska"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <Tag size={14} className="inline mr-1" />
                Oznake (tags)
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="Dodaj oznaku (pritisni Enter)"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
                >
                  Dodaj
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.tags?.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center px-2 py-1 bg-cyan-100 text-cyan-800 text-sm rounded-full"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="ml-1 text-cyan-600 hover:text-cyan-800"
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Napomene</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                rows={3}
                placeholder="Dodatne informacije o klijentu..."
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700"
              >
                {initialData ? 'Spremi promjene' : 'Dodaj klijenta'}
              </button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}

// Delete Confirmation Modal
function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  clientName,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  clientName: string;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-2">Potvrda brisanja</h3>
        <p className="text-slate-600 mb-6">
          Jeste li sigurni da želite obrisati klijenta <strong>{clientName}</strong>?
          <br />
          Ova radnja se ne može poništiti.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
          >
            Odustani
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Obriši
          </button>
        </div>
      </Card>
    </div>
  );
}

// Client Details Expanded View
function ClientDetails({ client }: { client: Client }) {
  return (
    <div className="mt-4 pt-4 border-t border-slate-100 bg-slate-50 rounded-lg p-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {client.email && (
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="text-sm font-medium text-slate-700">{client.email}</p>
          </div>
        )}
        {client.phone && (
          <div>
            <p className="text-xs text-slate-500">Telefon</p>
            <p className="text-sm font-medium text-slate-700">{client.phone}</p>
          </div>
        )}
        {client.oib && (
          <div>
            <p className="text-xs text-slate-500">OIB</p>
            <p className="text-sm font-medium text-slate-700">{client.oib}</p>
          </div>
        )}
        {(client.address || client.city) && (
          <div>
            <p className="text-xs text-slate-500">Adresa</p>
            <p className="text-sm font-medium text-slate-700">
              {client.address}
              {client.city && `, ${client.city}`}
              {client.postal_code && ` ${client.postal_code}`}
            </p>
          </div>
        )}
      </div>
      
      {client.tags && client.tags.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-500 mb-1">Oznake</p>
          <div className="flex flex-wrap gap-1">
            {client.tags.map((tag) => (
              <span key={tag} className="px-2 py-0.5 bg-cyan-100 text-cyan-800 text-xs rounded-full">
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}
      
      {client.notes && (
        <div className="mt-3">
          <p className="text-xs text-slate-500">Napomene</p>
          <p className="text-sm text-slate-700">{client.notes}</p>
        </div>
      )}
      
      {(client.total_invoiced !== undefined || client.total_paid !== undefined) && (
        <div className="mt-3 pt-3 border-t border-slate-200">
          <div className="flex gap-6">
            <div>
              <p className="text-xs text-slate-500">Ukupno fakturirano</p>
              <p className="text-lg font-bold text-slate-900">
                €{client.total_invoiced?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ukupno plaćeno</p>
              <p className="text-lg font-bold text-emerald-600">
                €{client.total_paid?.toFixed(2) || '0.00'}
              </p>
            </div>
            {client.total_invoiced && client.total_paid !== undefined && (
              <div>
                <p className="text-xs text-slate-500">Preostalo</p>
                <p className={`text-lg font-bold ${client.total_invoiced - client.total_paid > 0 ? 'text-red-600' : 'text-slate-900'}`}>
                  €{(client.total_invoiced - client.total_paid).toFixed(2)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Main Client Page Component
import { useSearchParams, useRouter } from 'next/navigation';

export default function ClientsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { clients, addClient, updateClient, deleteClient, searchClients, getClientStats, fetchClients, isLoading: storeIsLoading, error: storeError } = useClientStore();
  const pagination = useClientStore((state) => state.pagination);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(() => searchParams.get('action') === 'new');
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);
  const [expandedClientId, setExpandedClientId] = useState<string | null>(null);
  const [isLocalLoading, setIsLocalLoading] = useState(false);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const LIMIT = 20;

  // Fetch clients on mount and when page changes
  useEffect(() => {
    fetchClients(page, LIMIT);
  }, [fetchClients, page]);

  // Get filtered clients
  const filteredClients = useMemo(() => {
    return searchClients(searchQuery);
  }, [searchQuery, clients, searchClients]);

  // Get stats
  const companyId = clients[0]?.company_id || '';
  const stats = getClientStats(companyId);

  const handleAddClient = async (data: ClientCreateInput) => {
    setIsLocalLoading(true);
    try {
      await addClient(data);
      toast.success('Klijent uspješno spremljen');
      setIsAddModalOpen(false);
    } catch {
      toast.error('Greška pri spremanju klijenta. Pokušaj ponovo.');
    } finally {
      setIsLocalLoading(false);
    }
  };

  const handleUpdateClient = async (data: ClientCreateInput) => {
    if (editingClient) {
      setIsLocalLoading(true);
      try {
        await updateClient(editingClient.id, data);
        toast.success('Klijent uspješno ažuriran');
        setEditingClient(null);
      } catch {
        toast.error('Greška pri ažuriranju klijenta. Pokušaj ponovo.');
      } finally {
        setIsLocalLoading(false);
      }
    }
  };

  const handleDeleteClient = async () => {
    if (deletingClient) {
      setIsLocalLoading(true);
      try {
        const success = await deleteClient(deletingClient.id);
        if (success) {
          toast.success('Klijent obrisan');
          setDeletingClient(null);
        } else {
          toast.error('Greška pri brisanju klijenta');
        }
      } catch {
        toast.error('Greška pri brisanju klijenta. Pokušaj ponovo.');
      } finally {
        setIsLocalLoading(false);
      }
    }
  };

  const toggleExpand = (clientId: string) => {
    setExpandedClientId(expandedClientId === clientId ? null : clientId);
  };

  const isLoading = storeIsLoading || isLocalLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton width={200} height={32} />
          <Skeleton width={140} height={40} />
        </div>
        <SkeletonTable rows={5} columns={4} />
      </div>
    );
  }

  // Show error state if there's an error
  if (storeError) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Klijenti</h1>
            <p className="text-slate-500 mt-1">Upravljanje klijentima i kontaktima</p>
          </div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">Greška: {storeError}</p>
          <button 
            onClick={() => fetchClients()} 
            className="mt-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
          >
            Pokušaj ponovno
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Klijenti</h1>
          <p className="text-slate-500 mt-1">Upravljanje klijentima i kontaktima</p>
        </div>
        <Button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center justify-center gap-2"
        >
          <Plus size={20} />
          <span>Novi klijent</span>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-sm text-slate-500">Ukupno klijenata</p>
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Aktivni</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.active}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">S OIB-om</p>
          <p className="text-2xl font-bold text-blue-600">{stats.withOIB}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Ukupni prihod</p>
          <p className="text-2xl font-bold text-slate-900">€{stats.totalRevenue.toFixed(2)}</p>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Pretraži klijente po imenu, emailu, telefonu ili OIB-u..."
          value={searchQuery}
          onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
          className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
      </div>

      {/* Client List */}
      <Card>
        {filteredClients.length === 0 ? (
          searchQuery ? (
            <EmptyState
              icon={Search}
              title="Nema rezultata"
              message="Pokušajte s drugim pojmom pretraživanja"
            />
          ) : (
            <EmptyState
              icon={Users}
              title="Još nema klijenata"
              message="Dodajte prvog klijenta kako biste mogli kreirati račune i ponude."
              actionLabel="Dodaj klijenta"
              onAction={() => setIsAddModalOpen(true)}
            />
          )
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredClients.map((client) => (
              <div key={client.id} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-cyan-100 rounded-full flex items-center justify-center">
                        <span className="text-cyan-700 font-semibold">
                          {client.first_name[0]}{client.last_name[0]}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {client.first_name} {client.last_name}
                        </h3>
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                          {client.email && (
                            <span className="flex items-center gap-1">
                              <Mail size={14} />
                              {client.email}
                            </span>
                          )}
                          {client.phone && (
                            <span className="flex items-center gap-1">
                              <Phone size={14} />
                              {client.phone}
                            </span>
                          )}
                          {client.oib && (
                            <span className="flex items-center gap-1">
                              <CreditCard size={14} />
                              OIB: {client.oib}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => router.push(`/clients/${client.id}`)}
                      className="p-2 text-slate-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg"
                      title="Prikaži profil"
                    >
                      <ExternalLink size={18} />
                    </button>
                    <button
                      onClick={() => toggleExpand(client.id)}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
                      title="Prikaži detalje"
                    >
                      {expandedClientId === client.id ? (
                        <ChevronUp size={20} />
                      ) : (
                        <ChevronDown size={20} />
                      )}
                    </button>
                    <button
                      onClick={() => setEditingClient(client)}
                      className="p-2 text-slate-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg"
                      title="Uredi"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => setDeletingClient(client)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      title="Obriši"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                
                {expandedClientId === client.id && <ClientDetails client={client} />}
              </div>
            ))}
          </div>
        )}
        <Pagination
          page={page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={LIMIT}
          onPageChange={(newPage) => { setPage(newPage); }}
        />
      </Card>

      {/* Modals */}
      <ClientFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddClient}
        title="Novi klijent"
      />

      <ClientFormModal
        isOpen={!!editingClient}
        onClose={() => setEditingClient(null)}
        onSubmit={handleUpdateClient}
        initialData={editingClient || undefined}
        title="Uredi klijenta"
      />

      <ConfirmDialog
        isOpen={!!deletingClient}
        onCancel={() => setDeletingClient(null)}
        onConfirm={handleDeleteClient}
        title="Obriši klijenta"
        message={deletingClient 
          ? `Jeste li sigurni da želite obrisati klijenta "${deletingClient.first_name} ${deletingClient.last_name}"? Ova radnja se ne može poništiti.`
          : ''
        }
      />
    </div>
  );
}
