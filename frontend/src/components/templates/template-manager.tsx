'use client';

import { useState, useCallback } from 'react';
import { useTemplates, useCreateTemplate, useUpdateTemplate, useDeleteTemplate, usePreviewTemplate } from '@/hooks/use-templates';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Pencil, Trash2, Eye, Copy, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { MessageChannel, MessageTemplate } from '@/types/message';
import type { AxiosError } from 'axios';

const AVAILABLE_VARIABLES = [
  '{ticket_numero}',
  '{usuario_nombre}',
  '{estado}',
  '{prioridad}',
  '{sede}',
  '{fecha}',
  '{tecnico_nombre}',
];

const CHANNEL_OPTIONS: { value: MessageChannel; label: string }[] = [
  { value: 'email', label: 'Correo' },
  { value: 'sms', label: 'SMS' },
  { value: 'both', label: 'Ambos' },
];

const CHANNEL_LABELS: Record<MessageChannel, string> = {
  email: 'Correo',
  sms: 'SMS',
  both: 'Ambos',
};

type FormData = {
  name: string;
  subject: string;
  body: string;
  channel: MessageChannel;
  is_active: boolean;
};

const EMPTY_FORM: FormData = {
  name: '',
  subject: '',
  body: '',
  channel: 'email',
  is_active: true,
};

function extractVariables(text: string): string[] {
  const matches = text.match(/\{[a-z_]+\}/g);
  return matches ? [...new Set(matches)] : [];
}

export default function TemplateManager() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<MessageTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [previewData, setPreviewData] = useState<{ subject: string; body: string } | null>(null);

  const params: Record<string, string | number> = { page, per_page: 10 };
  if (search.trim()) params.search = search.trim();

  const { data, isLoading } = useTemplates(params);
  const createMutation = useCreateTemplate();
  const updateMutation = useUpdateTemplate();
  const deleteMutation = useDeleteTemplate();
  const previewMutation = usePreviewTemplate();

  const isFormOpen = creating || editing !== null;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditing(null);
    setCreating(true);
    setPreviewData(null);
  };

  const openEdit = (template: MessageTemplate) => {
    setForm({
      name: template.name,
      subject: template.subject,
      body: template.body,
      channel: template.channel,
      is_active: template.is_active,
    });
    setEditing(template);
    setCreating(false);
    setPreviewData(null);
  };

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
    setPreviewData(null);
  };

  const handleField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
  }, []);

  const validate = (): boolean => {
    if (!form.name.trim()) { toast.error('El nombre es obligatorio'); return false; }
    if (!form.subject.trim()) { toast.error('El asunto es obligatorio'); return false; }
    if (!form.body.trim()) { toast.error('El cuerpo es obligatorio'); return false; }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, ...form });
        toast.success('Plantilla actualizada');
      } else {
        await createMutation.mutateAsync(form);
        toast.success('Plantilla creada');
      }
      closeForm();
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      const status = axiosErr.response?.status;
      const message = axiosErr.response?.data?.message;
      if (status === 422) {
        toast.error(message || 'Datos invalidos. Verifica que el nombre no este duplicado.');
      } else {
        toast.error(message || 'Error al guardar la plantilla');
      }
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success('Plantilla eliminada');
      setConfirmDelete(null);
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      if (axiosErr.response?.status === 409) {
        toast.error('Esta plantilla esta en uso y no se puede eliminar');
      } else {
        toast.error(axiosErr.response?.data?.message || 'Error al eliminar');
      }
      setConfirmDelete(null);
    }
  };

  const handlePreview = async () => {
    if (!editing) return;
    const vars: Record<string, string> = {};
    AVAILABLE_VARIABLES.forEach(v => {
      const key = v.replace(/[{}]/g, '');
      vars[key] = `[${key}]`;
    });
    try {
      const result = await previewMutation.mutateAsync({ id: editing.id, variables: vars });
      setPreviewData(result);
    } catch {
      toast.error('Error al generar la previsualizacion');
    }
  };

  const copyVariable = (variable: string) => {
    navigator.clipboard.writeText(variable);
    toast.success(`Copiado: ${variable}`);
  };

  const templates = data?.data ?? [];
  const totalPages = data?.last_page ?? 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Buscar plantillas..."
          className="nw-input sm:max-w-xs"
        />
        <button onClick={openCreate} className="nw-btn primary">
          <Plus className="w-4 h-4 mr-1.5 inline-block" />
          Nueva plantilla
        </button>
      </div>

      {/* Form (create / edit) */}
      {isFormOpen && (
        <div className="nw-card card-pad space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-[var(--ink)]">
              {editing ? 'Editar plantilla' : 'Nueva plantilla'}
            </h2>
            <button onClick={closeForm} className="nw-btn sm" aria-label="Cerrar formulario">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Nombre</label>
              <input
                value={form.name}
                onChange={e => handleField('name', e.target.value)}
                className="nw-input"
                placeholder="Ej: Ticket asignado"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Canal</label>
              <div className="seg">
                {CHANNEL_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => handleField('channel', opt.value)}
                    className={form.channel === opt.value ? 'on' : ''}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Asunto</label>
            <input
              value={form.subject}
              onChange={e => handleField('subject', e.target.value)}
              className="nw-input"
              placeholder="Ej: Ticket {ticket_numero} asignado"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Cuerpo</label>
            <textarea
              value={form.body}
              onChange={e => handleField('body', e.target.value)}
              className="nw-input h-32 resize-none"
              placeholder="Escribe el contenido de la plantilla..."
            />
          </div>

          {/* Variables */}
          <div className="banner info">
            <div className="grow">
              <b>Variables disponibles</b>
              <p className="text-sm mt-1">Haz clic en una variable para copiarla al portapapeles e insertarla en el asunto o cuerpo.</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {AVAILABLE_VARIABLES.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => copyVariable(v)}
                    className="inline-flex items-center gap-1 text-xs font-mono px-2 py-1 rounded-md bg-[var(--surface-3)] text-[var(--ink-2)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                  >
                    {v}
                    <Copy className="w-3 h-3 opacity-50" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Active toggle */}
          <label className="flex items-center gap-2 text-sm text-[var(--ink-2)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={e => handleField('is_active', e.target.checked)}
              className="accent-[var(--selva-500)] w-4 h-4"
            />
            Plantilla activa
          </label>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="nw-btn primary disabled:opacity-50"
            >
              {isSaving ? 'Guardando...' : editing ? 'Actualizar' : 'Crear plantilla'}
            </button>
            {editing && (
              <button
                onClick={handlePreview}
                disabled={previewMutation.isPending}
                className="nw-btn"
              >
                <Eye className="w-4 h-4 mr-1.5 inline-block" />
                {previewMutation.isPending ? 'Cargando...' : 'Previsualizar'}
              </button>
            )}
            <button onClick={closeForm} className="nw-btn">
              Cancelar
            </button>
          </div>

          {/* Preview result */}
          {previewData && (
            <div className="nw-card card-pad bg-[var(--canvas)] space-y-2">
              <h3 className="text-sm font-semibold text-[var(--ink)]">Previsualizacion</h3>
              <p className="text-sm text-[var(--ink-2)]"><strong>Asunto:</strong> {previewData.subject}</p>
              <div className="text-sm text-[var(--ink-2)] whitespace-pre-wrap">{previewData.body}</div>
            </div>
          )}
        </div>
      )}

      {/* Template list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 bg-[var(--surface-3)] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="nw-card p-12 text-center">
          <p className="text-[var(--faint)] text-lg mb-1">No hay plantillas</p>
          <p className="text-sm text-[var(--muted-ink)]">
            {search.trim()
              ? 'No se encontraron plantillas con ese criterio de busqueda.'
              : 'Crea tu primera plantilla con el boton de arriba.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map(tpl => (
            <div key={tpl.id} className="nw-card card-pad">
              <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-semibold text-[var(--ink)] truncate">{tpl.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      tpl.is_active
                        ? 'bg-[var(--low-bg)] text-[var(--selva-500)]'
                        : 'bg-[var(--surface-3)] text-[var(--faint)]'
                    }`}>
                      {tpl.is_active ? 'Activa' : 'Inactiva'}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-3)] text-[var(--ink-2)] font-medium">
                      {CHANNEL_LABELS[tpl.channel]}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--ink-2)] truncate">{tpl.subject}</p>
                  {/* Variables pills */}
                  {(() => {
                    const vars = extractVariables(tpl.body + ' ' + tpl.subject);
                    if (vars.length === 0) return null;
                    return (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {vars.map(v => (
                          <span key={v} className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-3)] text-[var(--faint)]">
                            {v}
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                  <p className="text-xs text-[var(--muted-ink)] mt-2">
                    {tpl.creator?.name ? `Por ${tpl.creator.name} · ` : ''}
                    {formatDistanceToNow(new Date(tpl.created_at), { locale: es, addSuffix: true })}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button onClick={() => openEdit(tpl)} className="nw-btn sm" title="Editar">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {confirmDelete === tpl.id ? (
                    <>
                      <button
                        onClick={() => handleDelete(tpl.id)}
                        disabled={deleteMutation.isPending}
                        className="nw-btn sm text-[var(--crit)]"
                        title="Confirmar"
                      >
                        {deleteMutation.isPending ? '...' : 'Si'}
                      </button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="nw-btn sm"
                        title="Cancelar"
                      >
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(tpl.id)}
                      className="nw-btn sm"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pager">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="nw-btn sm disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="pages">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={p === page ? 'on' : ''}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="nw-btn sm disabled:opacity-30"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
