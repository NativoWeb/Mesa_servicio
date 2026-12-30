'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { Laptop, Monitor, Printer, Pencil, X } from 'lucide-react';
import { useAsset, useUpdateAsset } from '@/hooks/use-assets';
import type { AssetCategory, AssetStatus } from '@/types/asset';
import { useMaintenances } from '@/hooks/use-maintenances';
import { useUsers } from '@/hooks/use-users';
import { useAuthStore } from '@/stores/auth-store';
import { ASSET_STATUS_CONFIG, CAMPUSES } from '@/lib/constants';
import { parseLocalDate } from '@/lib/utils';
import { format } from 'date-fns';
import { toast } from 'sonner';

const MAINT_TYPE_LABELS: Record<string, string> = {
  preventive: 'Preventivo',
  corrective: 'Correctivo',
  update: 'Actualización',
  cleaning: 'Limpieza',
};

const CATEGORY_OPTIONS = [
  { value: 'pc', label: 'PC' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'printer', label: 'Impresora' },
  { value: 'server', label: 'Servidor' },
  { value: 'router', label: 'Router' },
  { value: 'switch', label: 'Switch' },
  { value: 'monitor', label: 'Monitor' },
  { value: 'projector', label: 'Proyector' },
  { value: 'other', label: 'Otro' },
];

const STATUS_OPTIONS = [
  { value: 'new', label: 'Nuevo' },
  { value: 'operational', label: 'Operativo' },
  { value: 'damaged', label: 'Averiado' },
  { value: 'in_repair', label: 'En reparación' },
  { value: 'decommissioned', label: 'Dado de baja' },
];

const CAN_EDIT_ROLES = ['inventory_manager', 'admin', 'it_leader'];

export default function DetalleActivoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const numericId = Number(id);
  const isValidId = !isNaN(numericId) && numericId > 0;

  const { data: asset, isLoading, isError, error } = useAsset(isValidId ? numericId : 0);
  const { data: maintenancesData } = useMaintenances({ asset_id: numericId, per_page: 20 });
  const updateAsset = useUpdateAsset();
  const { user } = useAuthStore();
  const canEdit = CAN_EDIT_ROLES.includes(user?.role || '');

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Fetch holders (asset_holder role) for the edit form
  const { data: holdersData } = useUsers({ role: 'asset_holder', per_page: 100 });

  if (!isValidId) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <h2 className="text-xl font-bold text-[var(--ink)] mb-2">ID no valido</h2>
        <p className="text-sm text-[var(--muted-ink)] mb-6">El identificador &quot;{id}&quot; no es un ID de activo valido.</p>
        <Link href="/inventario" className="nw-btn primary">Volver al inventario</Link>
      </div>
    );
  }

  if (isError) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
      return (
        <div className="max-w-2xl mx-auto text-center py-20">
          <h2 className="text-xl font-bold text-[var(--ink)] mb-2">Activo no encontrado</h2>
          <p className="text-sm text-[var(--muted-ink)] mb-6">No existe un activo con el ID #{numericId}.</p>
          <Link href="/inventario" className="nw-btn primary">Volver al inventario</Link>
        </div>
      );
    }
    if (status === 403) {
      return (
        <div className="max-w-2xl mx-auto text-center py-20">
          <h2 className="text-xl font-bold text-[var(--ink)] mb-2">Acceso denegado</h2>
          <p className="text-sm text-[var(--muted-ink)] mb-6">No tienes permisos para ver este activo.</p>
          <Link href="/inventario" className="nw-btn primary">Volver al inventario</Link>
        </div>
      );
    }
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <h2 className="text-xl font-bold text-[var(--ink)] mb-2">Error al cargar</h2>
        <p className="text-sm text-[var(--muted-ink)] mb-6">Ocurrio un error inesperado al cargar el activo.</p>
        <Link href="/inventario" className="nw-btn primary">Volver al inventario</Link>
      </div>
    );
  }

  if (isLoading || !asset) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-[var(--line)] rounded w-1/3 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-64 bg-[var(--surface-3)] rounded-xl animate-pulse" />
          <div className="h-64 bg-[var(--surface-3)] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const sCfg = ASSET_STATUS_CONFIG[asset.status as keyof typeof ASSET_STATUS_CONFIG];
  const maintenances = maintenancesData?.data || [];

  const startEditing = () => {
    setForm({
      name: asset.name || '',
      brand: asset.brand || '',
      model: asset.model || '',
      serial: asset.serial || '',
      category: asset.category || '',
      status: asset.status || '',
      campus: asset.campus || '',
      location: asset.location || '',
      holder_id: String(asset.holder_id || ''),
      purchase_date: asset.purchase_date || '',
      warranty_expiry: asset.warranty_expiry || '',
    });
    setEditing(true);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateAsset.mutateAsync({
        id: numericId,
        name: form.name,
        brand: form.brand,
        model: form.model,
        serial: form.serial,
        category: form.category as AssetCategory,
        status: form.status as AssetStatus,
        campus: form.campus,
        location: form.location,
        holder_id: form.holder_id ? Number(form.holder_id) : null,
        purchase_date: form.purchase_date || null,
        warranty_expiry: form.warranty_expiry || null,
      });
      toast.success('Activo actualizado correctamente');
      setEditing(false);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Error al actualizar el activo';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-[var(--muted-ink)] mb-4">
        <Link href="/inventario" className="hover:text-[var(--selva-500)] hover:underline">Inventario</Link>
        <span>/</span>
        <span className="text-[var(--ink)] font-medium">{asset.asset_code}</span>
      </div>

      {/* Header Card */}
      <div className="nw-card card-pad mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[var(--low-bg)] rounded-lg flex items-center justify-center">
            {asset.category === 'laptop' ? <Laptop className="w-6 h-6 text-[var(--selva-500)]" /> : asset.category === 'server' ? <Monitor className="w-6 h-6 text-[var(--selva-500)]" /> : asset.category === 'printer' ? <Printer className="w-6 h-6 text-[var(--selva-500)]" /> : <Laptop className="w-6 h-6 text-[var(--selva-500)]" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--ink)]">{asset.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-mono text-xs text-[var(--muted-ink)]">{asset.asset_code}</span>
              <span className={`nw-badge ${sCfg?.color || ''}`}>{sCfg?.label || asset.status}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && !editing && (
            <button onClick={startEditing} className="nw-btn flex items-center gap-2">
              <Pencil className="w-4 h-4" />
              Editar
            </button>
          )}
          <Link href={`/inventario/mantenimiento/nuevo?asset_id=${asset.id}`} className="nw-btn primary">
            Registrar Mantenimiento
          </Link>
        </div>
      </div>

      {/* Edit Form */}
      {editing && (
        <div className="nw-card card-pad mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg text-[var(--ink)]">Editar Activo</h2>
            <button onClick={() => setEditing(false)} className="text-[var(--muted-ink)] hover:text-[var(--ink)]">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="form-grid">
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Nombre</label>
              <input className="nw-input" value={form.name} onChange={(e) => updateField('name', e.target.value)} />
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Marca</label>
              <input className="nw-input" value={form.brand} onChange={(e) => updateField('brand', e.target.value)} />
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Modelo</label>
              <input className="nw-input" value={form.model} onChange={(e) => updateField('model', e.target.value)} />
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Serial</label>
              <input className="nw-input" value={form.serial} onChange={(e) => updateField('serial', e.target.value)} />
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Categoria</label>
              <select className="nw-input" value={form.category} onChange={(e) => updateField('category', e.target.value)}>
                {CATEGORY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Estado</label>
              <select className="nw-input" value={form.status} onChange={(e) => updateField('status', e.target.value)}>
                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Sede</label>
              <select className="nw-input" value={form.campus} onChange={(e) => updateField('campus', e.target.value)}>
                <option value="">Seleccionar sede</option>
                {CAMPUSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Ubicacion</label>
              <input className="nw-input" value={form.location} onChange={(e) => updateField('location', e.target.value)} />
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Cuentadante</label>
              <select className="nw-input" value={form.holder_id} onChange={(e) => updateField('holder_id', e.target.value)}>
                <option value="">Sin asignar</option>
                {holdersData?.data?.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Fecha de compra</label>
              <input type="date" className="nw-input" value={form.purchase_date} onChange={(e) => updateField('purchase_date', e.target.value)} />
            </div>
            <div className="field">
              <label className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Vencimiento garantia</label>
              <input type="date" className="nw-input" value={form.warranty_expiry} onChange={(e) => updateField('warranty_expiry', e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button onClick={() => setEditing(false)} className="nw-btn">Cancelar</button>
            <button onClick={handleSave} disabled={saving} className="nw-btn primary disabled:opacity-50">
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Technical Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="nw-card card-pad">
            <h2 className="font-semibold mb-4 text-lg">Información Técnica</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { label: 'Categoría', value: asset.category },
                { label: 'Marca', value: asset.brand },
                { label: 'Modelo', value: asset.model },
                { label: 'Serial', value: asset.serial },
                { label: 'Sede', value: asset.campus },
                { label: 'Ubicación', value: `${asset.floor || ''} ${asset.location || ''}`.trim() || '-' },
                { label: 'Fecha Compra', value: asset.purchase_date ? format(parseLocalDate(asset.purchase_date), 'dd/MM/yyyy') : '-' },
                { label: 'Garantía', value: asset.warranty_expiry ? format(parseLocalDate(asset.warranty_expiry), 'dd/MM/yyyy') : 'Sin garantía' },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">{item.label}</p>
                  <p className="text-sm font-medium text-[var(--ink)] mt-1">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Specs */}
          {asset.specs && Object.keys(asset.specs).length > 0 && (
            <div className="bg-[var(--low-bg)] border border-[var(--line)] rounded-xl p-6">
              <h2 className="font-semibold mb-4 text-lg text-[var(--selva-500)]">Especificaciones</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(asset.specs).map(([key, value]) => (
                  <div key={key} className="bg-[var(--surface)] rounded-lg p-3 border border-[var(--line)]">
                    <p className="text-xs text-[var(--selva-500)] uppercase tracking-wide">{key}</p>
                    <p className="text-sm font-semibold text-[var(--ink)] mt-1">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Maintenance History */}
          <div className="nw-card card-pad">
            <h2 className="font-semibold mb-4 text-lg">Historial de Mantenimientos</h2>
            {maintenances.length === 0 ? (
              <p className="text-[var(--faint)] text-center py-8">No hay mantenimientos registrados</p>
            ) : (
              <div className="relative">
                <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-[var(--line)]" />
                <div className="space-y-6">
                  {maintenances.map(m => (
                    <div key={m.id} className="flex items-start gap-4 relative">
                      <div className="w-8 h-8 rounded-full bg-[var(--med)] flex items-center justify-center z-10 shrink-0">
                        <div className="w-3 h-3 bg-[var(--surface)] rounded-full" />
                      </div>
                      <div className="pb-2">
                        <p className="text-xs text-[var(--muted-ink)] font-mono">{m.started_at ? format(new Date(m.started_at), 'dd/MM/yyyy') : format(new Date(m.created_at), 'dd/MM/yyyy')}</p>
                        <p className="text-sm font-semibold text-[var(--ink)] mt-0.5">{MAINT_TYPE_LABELS[m.type] || m.type}</p>
                        <p className="text-sm text-[var(--ink-2)] mt-0.5">{m.description || m.observations || 'Sin descripción'}</p>
                        {m.technician && <p className="text-xs text-[var(--faint)] mt-1">Técnico: {m.technician.name}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="nw-card card-pad">
            <h2 className="font-semibold mb-4">Responsabilidad</h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Cuentadante</p>
                {asset.holder ? (
                  <div className="flex items-center gap-3 mt-2">
                    <div className="w-8 h-8 bg-[var(--low-bg)] rounded-full flex items-center justify-center text-sm font-bold text-[var(--selva-500)]">
                      {asset.holder.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <p className="text-sm font-medium text-[var(--ink)]">{asset.holder.name}</p>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--faint)] mt-1">Sin asignar</p>
                )}
              </div>
              {asset.next_maintenance && (
                <div>
                  <p className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Próximo Mantenimiento</p>
                  <p className="text-sm font-medium text-[var(--ink)] mt-1">{format(parseLocalDate(asset.next_maintenance), 'dd/MM/yyyy')}</p>
                </div>
              )}
              {asset.warranty_expiry && (
                <div>
                  <p className="text-xs text-[var(--muted-ink)] uppercase tracking-wide">Garantía</p>
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${parseLocalDate(asset.warranty_expiry) > new Date() ? 'bg-[var(--low-bg)] text-[var(--selva-500)]' : 'bg-[var(--crit-bg)] text-[var(--crit)]'}`}>
                    {parseLocalDate(asset.warranty_expiry) > new Date() ? 'Vigente' : 'Vencida'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {asset.notes && (
            <div className="nw-card card-pad">
              <h2 className="font-semibold mb-2">Notas</h2>
              <p className="text-sm text-[var(--ink-2)]">{asset.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
