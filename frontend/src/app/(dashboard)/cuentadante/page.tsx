'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAssets } from '@/hooks/use-assets';
import { useDashboard } from '@/hooks/use-dashboard';
import { useAuthStore } from '@/stores/auth-store';
import { ASSET_STATUS_CONFIG } from '@/lib/constants';

export default function CuentadanteDashboardPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-96 bg-[var(--surface-3)] rounded-xl" />}>
      <CuentadanteContent />
    </Suspense>
  );
}

function CuentadanteContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab') || 'equipos';
  const user = useAuthStore(s => s.user);
  const { data: dashboard } = useDashboard();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useAssets({
    holder_id: user?.id ?? 0,
    per_page: 15,
    page,
  }, { enabled: tab === 'equipos' });

  const equipos = data?.data || [];
  const lastPage = data?.last_page ?? 1;
  const myAssets = dashboard?.my_assets;

  return (
    <div>
      <div className="page-head">
        <div>
          <p className="text-xs text-[var(--muted-ink)] uppercase tracking-wider">Dashboard Cuentadante</p>
          <h1>Hola, {user?.name || 'Cuentadante'}.</h1>
          <p>Estos son los equipos bajo tu responsabilidad.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Equipos a cargo', value: myAssets?.total ?? equipos.length },
          { label: 'Averiados', value: myAssets?.damaged ?? equipos.filter(e => e.status === 'damaged').length },
          { label: 'Mantenimientos este mes', value: myAssets?.maintenance_this_month ?? 0 },
        ].map((s) => (
          <div key={s.label} className="nw-card card-pad flex items-start gap-4">
            <div>
              <p className="text-xs text-[var(--muted-ink)] uppercase">{s.label}</p>
              <p className="text-3xl font-bold mt-1">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Alert for damaged */}
      {equipos.some(e => e.status === 'damaged') && (
        <div className="banner warn mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-[var(--med)] text-xl">&#9888;</span>
            <p className="text-sm text-[var(--med)]">
              <span className="font-semibold">{equipos.filter(e => e.status === 'damaged').length} equipo(s)</span> con estado averiado.
            </p>
          </div>
        </div>
      )}

      {/* Alert for upcoming maintenance */}
      {dashboard?.maintenance_alerts && dashboard.maintenance_alerts.length > 0 && tab === 'equipos' && (
        <div className="banner info mb-6">
          <p className="font-semibold text-sm mb-2">Mantenimiento(s) programado(s) proximamente</p>
          <ul className="space-y-1">
            {dashboard.maintenance_alerts.map((m) => (
              <li key={m.id} className="text-sm">
                {m.asset_name} ({m.asset_code}) &mdash; {m.type} &mdash; {new Date(m.scheduled_date).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tab content */}
      {tab === 'maintenance' ? (
        <div className="nw-card card-pad">
          <h2 className="font-semibold mb-4 text-lg">Mantenimientos Proximos</h2>
          {!dashboard?.maintenance_alerts || dashboard.maintenance_alerts.length === 0 ? (
            <p className="text-[var(--faint)] text-center py-8">No hay mantenimientos programados</p>
          ) : (
            <div className="nw-table-wrap">
              <table className="nw-table">
                <thead>
                  <tr>
                    <th>Equipo</th>
                    <th>Codigo</th>
                    <th>Tipo</th>
                    <th>Fecha programada</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.maintenance_alerts.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 font-medium text-[var(--ink)]">{m.asset_name}</td>
                      <td className="py-3 text-[var(--ink-2)] font-mono text-xs">{m.asset_code}</td>
                      <td className="py-3 text-[var(--ink-2)] capitalize">{m.type}</td>
                      <td className="py-3 text-[var(--ink-2)]">{new Date(m.scheduled_date).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td className="py-3">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--med-bg)] text-[var(--med)]">{m.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === 'changes' ? (
        <div className="nw-card card-pad">
          <h2 className="font-semibold mb-4 text-lg">Cambios de Responsable</h2>
          <p className="text-[var(--faint)] text-center py-8">No hay cambios de responsable recientes</p>
        </div>
      ) : (
        <div className="nw-card card-pad">
          <h2 className="font-semibold mb-4 text-lg">Inventario de Equipos</h2>
          {isLoading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-12 bg-[var(--surface-3)] rounded animate-pulse" />)}</div>
          ) : equipos.length === 0 ? (
            <p className="text-[var(--faint)] text-center py-8">No tienes equipos asignados</p>
          ) : (
            <>
              <div className="nw-table-wrap">
                <table className="nw-table">
                  <thead>
                    <tr>
                      <th>Equipo</th>
                      <th>Categoria</th>
                      <th>Serial</th>
                      <th>Sede</th>
                      <th>Estado</th>
                      <th>Accion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {equipos.map((e) => {
                      const sCfg = ASSET_STATUS_CONFIG[e.status as keyof typeof ASSET_STATUS_CONFIG];
                      return (
                        <tr key={e.id}>
                          <td className="py-3 font-medium text-[var(--ink)]">{e.name}</td>
                          <td className="py-3 text-[var(--ink-2)] capitalize">{e.category}</td>
                          <td className="py-3 text-[var(--ink-2)] font-mono text-xs">{e.serial}</td>
                          <td className="py-3 text-[var(--ink-2)]">{e.campus}</td>
                          <td className="py-3">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${sCfg?.color || ''}`}>{sCfg?.label || e.status}</span>
                          </td>
                          <td className="py-3">
                            <Link href={`/cuentadante/equipos/${e.id}`} className="text-[var(--selva-500)] hover:text-[var(--selva-500)] text-xs font-medium hover:underline">
                              Ver hoja de vida
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {lastPage > 1 && (
                <div className="pager mt-4">
                  <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="nw-btn sm outline">&laquo; Anterior</button>
                  <span className="text-sm text-[var(--ink-2)]">Pagina {page} de {lastPage}</span>
                  <button disabled={page >= lastPage} onClick={() => setPage(p => p + 1)} className="nw-btn sm outline">Siguiente &raquo;</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
