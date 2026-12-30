export function TicketTable() {
  return (
    <div className="bg-[var(--surface)] rounded-xl border overflow-hidden">
      <div className="nw-table-wrap">
      <table className="nw-table w-full text-sm">
        <thead>
          <tr className="border-b bg-[var(--surface-2)]">
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">ID</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Asunto</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Categoría</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Prioridad</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Estado</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Sede</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Creado</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">SLA</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={8} className="p-12 text-center text-[var(--faint)]">
              Los datos de tickets se cargarán desde la API
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  );
}
