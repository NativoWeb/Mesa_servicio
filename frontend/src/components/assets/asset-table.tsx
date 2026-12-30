export function AssetTable() {
  return (
    <div className="bg-[var(--surface)] rounded-xl border overflow-hidden">
      <div className="nw-table-wrap">
      <table className="nw-table w-full text-sm">
        <thead>
          <tr className="border-b bg-[var(--surface-2)]">
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Equipo</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Categoría</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Marca/Modelo</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Sede</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Cuentadante</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Estado</th>
            <th className="text-left p-3 text-xs font-semibold text-[var(--muted-ink)]">Próx. Mant.</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={7} className="p-12 text-center text-[var(--faint)]">
              Los datos de activos se cargarán desde la API
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  );
}
