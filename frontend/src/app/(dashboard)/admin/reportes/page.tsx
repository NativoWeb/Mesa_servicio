'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  useTicketsReport,
  useAssetsReport,
  useMaintenancesReport,
  useTicketsByTechnicianReport,
  useSlaComplianceReport,
  useMaintenancesDetailedReport,
  useUserActivityReport,
} from '@/hooks/use-reports';
import { STATUS_CONFIG, PRIORITY_CONFIG, ASSET_STATUS_CONFIG, CAMPUSES, ROLE_LABELS } from '@/lib/constants';
import api from '@/lib/api';
import { toast } from 'sonner';
import { X } from 'lucide-react';

type TabKey =
  | 'tickets'
  | 'assets'
  | 'maintenances'
  | 'by_technician'
  | 'sla'
  | 'maint_detailed'
  | 'user_activity';

const TABS: { key: TabKey; title: string }[] = [
  { key: 'tickets', title: 'Tickets' },
  { key: 'assets', title: 'Activos' },
  { key: 'maintenances', title: 'Mantenimientos' },
  { key: 'by_technician', title: 'Por Tecnico' },
  { key: 'sla', title: 'Cumplimiento SLA' },
  { key: 'maint_detailed', title: 'Historial Mant.' },
  { key: 'user_activity', title: 'Actividad Usuarios' },
];

const MAINT_TYPE_LABELS: Record<string, string> = {
  preventive: 'Preventivo',
  corrective: 'Correctivo',
  update: 'Actualizacion',
  cleaning: 'Limpieza',
};

const MAINT_STATUS_LABELS: Record<string, string> = {
  completed: 'Completado',
  partial: 'Parcial',
  escalated: 'Escalado',
  scheduled: 'Programado',
  in_progress: 'En progreso',
};

function getStatusOptionsForTab(tab: TabKey): { value: string; label: string }[] {
  if (tab === 'tickets' || tab === 'by_technician' || tab === 'sla') {
    return Object.entries(STATUS_CONFIG).map(([k, v]) => ({ value: k, label: v.label }));
  }
  if (tab === 'assets') {
    return Object.entries(ASSET_STATUS_CONFIG).map(([k, v]) => ({ value: k, label: v.label }));
  }
  if (tab === 'maintenances' || tab === 'maint_detailed') {
    return Object.entries(MAINT_STATUS_LABELS).map(([k, v]) => ({ value: k, label: v }));
  }
  return [];
}

async function handleExport(format: 'pdf' | 'excel' | 'csv', type: string) {
  try {
    const res = await api.get('/reports/export', {
      params: { type, format },
      responseType: 'blob',
    });
    const extMap: Record<string, string> = { excel: 'xlsx', pdf: 'pdf', csv: 'csv' };
    const ext = extMap[format] || format;
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-${type}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Reporte ${format.toUpperCase()} descargado`);
  } catch {
    toast.error(`Error al exportar reporte ${format.toUpperCase()}`);
  }
}

export default function AdminReportesPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('tickets');
  const [exporting, setExporting] = useState<string | null>(null);

  // Filters
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [campus, setCampus] = useState('');
  const [status, setStatus] = useState('');

  const filterParams = useMemo(() => {
    const p: Record<string, string> = {};
    if (dateFrom) p.from = dateFrom;
    if (dateTo) p.to = dateTo;
    if (campus) p.campus = campus;
    if (status) p.status = status;
    return Object.keys(p).length > 0 ? p : undefined;
  }, [dateFrom, dateTo, campus, status]);

  const hasFilters = !!(dateFrom || dateTo || campus || status);

  const clearFilters = () => {
    setDateFrom('');
    setDateTo('');
    setCampus('');
    setStatus('');
  };

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    setStatus('');
  };

  // Data hooks — all receive filter params
  const { data: ticketsReport, isLoading: lt } = useTicketsReport(filterParams);
  const { data: assetsReport, isLoading: la } = useAssetsReport(filterParams);
  const { data: maintReport, isLoading: lm } = useMaintenancesReport(filterParams);
  const { data: byTechData, isLoading: lbt } = useTicketsByTechnicianReport(filterParams);
  const { data: slaData, isLoading: lsla } = useSlaComplianceReport(filterParams);
  const { data: maintDetailed, isLoading: lmd } = useMaintenancesDetailedReport(filterParams);
  const { data: userActivity, isLoading: lua } = useUserActivityReport(filterParams);

  const statusOptions = getStatusOptionsForTab(activeTab);

  const exportType = ['tickets', 'by_technician', 'sla'].includes(activeTab)
    ? 'tickets'
    : ['assets'].includes(activeTab)
    ? 'assets'
    : 'maintenances';

  const renderTable = (title: string, data: Record<string, number>, labelMap: Record<string, { label: string }>) => (
    <div className="nw-card card-pad">
      <h3 className="font-semibold text-[var(--ink)] mb-4">{title}</h3>
      {Object.keys(data).length === 0 ? (
        <p className="text-[var(--faint)] text-center py-4">Sin datos</p>
      ) : (
        <div className="space-y-2">
          {Object.entries(data).map(([key, count]) => (
            <div key={key} className="flex items-center justify-between py-2 border-b last:border-b-0">
              <span className="text-sm text-[var(--ink-2)]">{labelMap[key]?.label || key}</span>
              <span className="text-sm font-bold text-[var(--ink)]">{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--ink)]">Reportes y Metricas</h1>
        <p className="text-[var(--muted-ink)]">Datos en tiempo real del sistema</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="seg">
          {TABS.map(t => (
            <button key={t.key} onClick={() => handleTabChange(t.key)}
              className={activeTab === t.key ? 'on' : ''}>
              {t.title}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <button
            onClick={async () => { setExporting('pdf'); await handleExport('pdf', exportType); setExporting(null); }}
            disabled={exporting === 'pdf'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-[var(--crit)] text-[var(--crit)] bg-[var(--crit-bg)] rounded-lg disabled:opacity-50 transition-colors"
          >
            {exporting === 'pdf' ? 'Exportando...' : 'PDF'}
          </button>
          <button
            onClick={async () => { setExporting('excel'); await handleExport('excel', exportType); setExporting(null); }}
            disabled={exporting === 'excel'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-[var(--selva-500)] text-[var(--selva-500)] bg-[var(--low-bg)] rounded-lg disabled:opacity-50 transition-colors"
          >
            {exporting === 'excel' ? 'Exportando...' : 'Excel'}
          </button>
          <button
            onClick={async () => { setExporting('csv'); await handleExport('csv', exportType); setExporting(null); }}
            disabled={exporting === 'csv'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-[var(--ink-2)] text-[var(--ink-2)] bg-[var(--surface-3)] rounded-lg disabled:opacity-50 transition-colors"
          >
            {exporting === 'csv' ? 'Exportando...' : 'CSV'}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="nw-card card-pad">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-2)] mb-1">Desde</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="nw-input" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-2)] mb-1">Hasta</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="nw-input" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-2)] mb-1">Sede</label>
            <select value={campus} onChange={e => setCampus(e.target.value)} className="nw-input">
              <option value="">Todas</option>
              {CAMPUSES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {statusOptions.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[var(--ink-2)] mb-1">Estado</label>
              <select value={status} onChange={e => setStatus(e.target.value)} className="nw-input">
                <option value="">Todos</option>
                {statusOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          )}
          {hasFilters && (
            <button onClick={clearFilters} className="nw-btn inline-flex items-center gap-1.5 text-sm">
              <X className="w-3.5 h-3.5" /> Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* TAB: Tickets */}
      {activeTab === 'tickets' && (
        lt ? <Skeleton /> : ticketsReport ? (
          <div className="space-y-6">
            <KpiBanner label="Total Tickets" value={ticketsReport.total} variant="green" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderTable('Por Estado', ticketsReport.by_status, STATUS_CONFIG)}
              {ticketsReport.by_priority && renderTable('Por Prioridad', ticketsReport.by_priority, PRIORITY_CONFIG)}
            </div>
          </div>
        ) : null
      )}

      {/* TAB: Assets */}
      {activeTab === 'assets' && (
        la ? <Skeleton /> : assetsReport ? (
          <div className="space-y-6">
            <KpiBanner label="Total Activos" value={assetsReport.total} variant="blue" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderTable('Por Estado', assetsReport.by_status, ASSET_STATUS_CONFIG)}
              {assetsReport.by_category && renderTable('Por Categoria', assetsReport.by_category,
                Object.fromEntries(Object.entries(assetsReport.by_category).map(([k]) => [k, { label: k.charAt(0).toUpperCase() + k.slice(1) }]))
              )}
            </div>
          </div>
        ) : null
      )}

      {/* TAB: Maintenances */}
      {activeTab === 'maintenances' && (
        lm ? <Skeleton /> : maintReport ? (
          <div className="space-y-6">
            <KpiBanner label="Total Mantenimientos" value={maintReport.total} variant="amber" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {maintReport.by_type && renderTable('Por Tipo', maintReport.by_type, Object.fromEntries(Object.entries(MAINT_TYPE_LABELS).map(([k, v]) => [k, { label: v }])))}
              {maintReport.by_status && renderTable('Por Estado', maintReport.by_status, Object.fromEntries(Object.entries(MAINT_STATUS_LABELS).map(([k, v]) => [k, { label: v }])))}
            </div>
          </div>
        ) : null
      )}

      {/* TAB: By Technician (REP-01) */}
      {activeTab === 'by_technician' && (
        lbt ? <Skeleton /> : (
          <div className="nw-card card-pad">
            <h3 className="font-semibold text-[var(--ink)] mb-4">Tickets por Tecnico</h3>
            {!byTechData || (Array.isArray(byTechData) && byTechData.length === 0) ? (
              <p className="text-[var(--faint)] text-center py-4">Sin datos</p>
            ) : (
              <div className="nw-table-wrap">
              <table className="nw-table w-full text-sm">
                <thead>
                  <tr className="text-left text-[var(--muted-ink)] border-b">
                    <th className="py-2 pr-4">Tecnico</th>
                    <th className="py-2 pr-4">Sede</th>
                    <th className="py-2 pr-4 text-right">Abiertos</th>
                    <th className="py-2 pr-4 text-right">En Progreso</th>
                    <th className="py-2 pr-4 text-right">Cerrados</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(byTechData) ? byTechData : []).map((row, i) => (
                    <tr key={i} className="border-b last:border-b-0">
                      <td className="py-2 pr-4 font-medium text-[var(--ink)]">{row.technician}</td>
                      <td className="py-2 pr-4 text-[var(--ink-2)]">{row.campus}</td>
                      <td className="py-2 pr-4 text-right">{row.open}</td>
                      <td className="py-2 pr-4 text-right">{row.in_progress}</td>
                      <td className="py-2 pr-4 text-right">{row.closed}</td>
                      <td className="py-2 text-right font-bold">{row.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        )
      )}

      {/* TAB: SLA Compliance (REP-03) */}
      {activeTab === 'sla' && (
        lsla ? <Skeleton /> : (
          <div className="space-y-6">
            {slaData?.overall_rate !== undefined && (
              <div className="bg-[var(--low-bg)] rounded-xl border border-[var(--selva-500)] p-6 text-center">
                <p className="text-xs text-[var(--selva-500)] uppercase">Tasa General de Cumplimiento</p>
                <p className="text-4xl font-bold text-[var(--selva-500)]">{slaData.overall_rate}%</p>
              </div>
            )}
            <div className="nw-card card-pad">
              <h3 className="font-semibold text-[var(--ink)] mb-4">Cumplimiento SLA por Prioridad</h3>
              {!slaData?.data?.length ? (
                <p className="text-[var(--faint)] text-center py-4">Sin datos</p>
              ) : (
                <div className="nw-table-wrap">
                <table className="nw-table w-full text-sm">
                  <thead>
                    <tr className="text-left text-[var(--muted-ink)] border-b">
                      <th className="py-2 pr-4">Prioridad</th>
                      <th className="py-2 pr-4 text-right">Total</th>
                      <th className="py-2 pr-4 text-right">Cumplidos</th>
                      <th className="py-2 pr-4 text-right">Incumplidos</th>
                      <th className="py-2 text-right">% Cumplimiento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slaData.data.map((row, i) => (
                      <tr key={i} className="border-b last:border-b-0">
                        <td className="py-2 pr-4 font-medium text-[var(--ink)]">
                          {PRIORITY_CONFIG[row.priority as keyof typeof PRIORITY_CONFIG]?.label || row.priority}
                        </td>
                        <td className="py-2 pr-4 text-right">{row.total}</td>
                        <td className="py-2 pr-4 text-right text-[var(--selva-500)]">{row.met}</td>
                        <td className="py-2 pr-4 text-right text-[var(--crit)]">{row.breached}</td>
                        <td className="py-2 text-right font-bold">{row.compliance_rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* TAB: Maintenance Detailed (REP-04) */}
      {activeTab === 'maint_detailed' && (
        lmd ? <Skeleton /> : (
          <div className="nw-card card-pad">
            <h3 className="font-semibold text-[var(--ink)] mb-4">Historial Detallado de Mantenimientos</h3>
            {!maintDetailed || (Array.isArray(maintDetailed) && maintDetailed.length === 0) ? (
              <p className="text-[var(--faint)] text-center py-4">Sin datos</p>
            ) : (
              <div className="nw-table-wrap">
              <table className="nw-table w-full text-sm">
                <thead>
                  <tr className="text-left text-[var(--muted-ink)] border-b">
                    <th className="py-2 pr-4">ID</th>
                    <th className="py-2 pr-4">Activo</th>
                    <th className="py-2 pr-4">Tipo</th>
                    <th className="py-2 pr-4">Estado</th>
                    <th className="py-2 pr-4">Fecha</th>
                    <th className="py-2 pr-4">Tecnico</th>
                    <th className="py-2">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(maintDetailed) ? maintDetailed : []).map((row) => (
                    <tr key={row.id} className="border-b last:border-b-0">
                      <td className="py-2 pr-4 font-mono text-[var(--muted-ink)]">#{row.id}</td>
                      <td className="py-2 pr-4 text-[var(--ink)]">{row.asset_name}</td>
                      <td className="py-2 pr-4">{MAINT_TYPE_LABELS[row.type] || row.type}</td>
                      <td className="py-2 pr-4">{MAINT_STATUS_LABELS[row.status] || row.status}</td>
                      <td className="py-2 pr-4 text-[var(--muted-ink)]">{row.scheduled_date ? new Date(row.scheduled_date).toLocaleDateString('es-CO') : '-'}</td>
                      <td className="py-2 pr-4">{row.technician}</td>
                      <td className="py-2">{row.result || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        )
      )}

      {/* TAB: User Activity (REP-05) */}
      {activeTab === 'user_activity' && (
        lua ? <Skeleton /> : (
          <div className="nw-card card-pad">
            <h3 className="font-semibold text-[var(--ink)] mb-4">Actividad de Usuarios</h3>
            {!userActivity || (Array.isArray(userActivity) && userActivity.length === 0) ? (
              <p className="text-[var(--faint)] text-center py-4">Sin datos</p>
            ) : (
              <div className="nw-table-wrap">
              <table className="nw-table w-full text-sm">
                <thead>
                  <tr className="text-left text-[var(--muted-ink)] border-b">
                    <th className="py-2 pr-4">Usuario</th>
                    <th className="py-2 pr-4">Rol</th>
                    <th className="py-2 pr-4">Ultima actividad</th>
                    <th className="py-2 text-right">Total acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(userActivity) ? userActivity : []).map((row, i) => (
                    <tr key={i} className="border-b last:border-b-0">
                      <td className="py-2 pr-4 font-medium text-[var(--ink)]">{row.user}</td>
                      <td className="py-2 pr-4 text-[var(--ink-2)]">{ROLE_LABELS[row.role] || row.role}</td>
                      <td className="py-2 pr-4 text-[var(--muted-ink)]">{row.last_activity ? new Date(row.last_activity).toLocaleString('es-CO') : '-'}</td>
                      <td className="py-2 text-right font-bold">{row.total_actions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        )
      )}

      {/* Scheduled Reports */}
      <ScheduledReportsSection />
    </div>
  );
}

// --- Reusable small components ---

function Skeleton() {
  return <div className="h-40 bg-[var(--surface-3)] rounded-xl animate-pulse" />;
}

function KpiBanner({ label, value, variant }: { label: string; value: number; variant: 'green' | 'blue' | 'amber' }) {
  const styles = {
    green: 'bg-[var(--low-bg)] border-[var(--selva-500)] text-[var(--selva-500)]',
    blue: 'bg-[var(--info-bg)] border-[var(--info)] text-[var(--info)]',
    amber: 'bg-[var(--med-bg)] border-[var(--med)] text-[var(--med)]',
  };
  const cls = styles[variant];
  return (
    <div className={`rounded-xl border p-6 text-center ${cls}`}>
      <p className="text-xs uppercase">{label}</p>
      <p className="text-4xl font-bold">{value}</p>
    </div>
  );
}

// ---------- Scheduled Reports Section ----------

interface ScheduledReportConfig {
  enabled: boolean;
  email: string;
}

const REPORT_TYPES = [
  { key: 'tickets', label: 'Tickets', description: 'Resumen diario de tickets por estado y prioridad' },
  { key: 'assets', label: 'Activos', description: 'Resumen diario de activos por estado y categoria' },
  { key: 'maintenances', label: 'Mantenimientos', description: 'Resumen diario de mantenimientos por tipo' },
] as const;

function ScheduledReportsSection() {
  const queryClient = useQueryClient();
  const [configs, setConfigs] = useState<Record<string, ScheduledReportConfig>>({
    tickets: { enabled: false, email: '' },
    assets: { enabled: false, email: '' },
    maintenances: { enabled: false, email: '' },
  });

  const { data: systemConfigs } = useQuery({
    queryKey: ['system-configs'],
    queryFn: async () => {
      const { data } = await api.get<{ data: Record<string, string> }>('/system-configs');
      return data.data;
    },
  });

  useEffect(() => {
    if (systemConfigs) {
      const updated: Record<string, ScheduledReportConfig> = { ...configs };
      for (const type of REPORT_TYPES) {
        const raw = systemConfigs[`scheduled_report_${type.key}`];
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            updated[type.key] = { enabled: !!parsed.enabled, email: parsed.email || '' };
          } catch {
            // ignore parse errors
          }
        }
      }
      setConfigs(updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [systemConfigs]);

  const mutation = useMutation({
    mutationFn: async (payload: Record<string, string>) => {
      await api.put('/system-configs', { configs: payload });
    },
    onSuccess: () => {
      toast.success('Reportes programados actualizados.');
      queryClient.invalidateQueries({ queryKey: ['system-configs'] });
    },
    onError: () => {
      toast.error('Error al guardar los reportes programados.');
    },
  });

  const handleSave = () => {
    const payload: Record<string, string> = {};
    for (const type of REPORT_TYPES) {
      payload[`scheduled_report_${type.key}`] = JSON.stringify(configs[type.key]);
    }
    mutation.mutate(payload);
  };

  const updateConfig = (key: string, field: keyof ScheduledReportConfig, value: string | boolean) => {
    setConfigs((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  return (
    <div className="space-y-4 mt-8">
      <div>
        <h2 className="text-xl font-bold text-[var(--ink)]">Reportes Programados</h2>
        <p className="text-[var(--muted-ink)] text-sm">Configure el envio automatico de reportes por correo electronico (diario a las 08:00).</p>
      </div>

      <div className="space-y-4">
        {REPORT_TYPES.map(({ key, label, description }) => (
          <div key={key} className="nw-card card-pad">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={configs[key]?.enabled || false}
                      onChange={(e) => updateConfig(key, 'enabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[var(--line)] peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[var(--focus)] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-[var(--surface)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-[var(--surface)] after:border-[var(--line-2)] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--selva-500)]" />
                  </label>
                  <span className="font-medium text-[var(--ink)]">Reporte de {label}</span>
                </div>
                <p className="text-sm text-[var(--muted-ink)] ml-12">{description}</p>
              </div>
            </div>
            {configs[key]?.enabled && (
              <div className="mt-3 ml-12">
                <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Correo destino</label>
                <input
                  type="email"
                  value={configs[key]?.email || ''}
                  onChange={(e) => updateConfig(key, 'email', e.target.value)}
                  placeholder="admin@uts.edu.co"
                  className="nw-input max-w-md"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={mutation.isPending}
          className="nw-btn primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {mutation.isPending ? 'Guardando...' : 'Guardar reportes programados'}
        </button>
      </div>
    </div>
  );
}
