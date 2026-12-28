'use client';

import { useState } from 'react';
import { useUsers, useCreateUser, useUpdateUser } from '@/hooks/use-users';
import { useDashboard } from '@/hooks/use-dashboard';
import { toast } from 'sonner';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  it_leader: 'Líder TIC',
  technician: 'Técnico',
  inventory_manager: 'Gestor Inventario',
  end_user: 'Usuario Final',
  asset_holder: 'Cuentadante',
};

const LEADER_ALLOWED_ROLES: Record<string, string> = {
  it_leader: 'Líder TIC',
  technician: 'Técnico',
  inventory_manager: 'Gestor Inventario',
  end_user: 'Usuario Final',
  asset_holder: 'Cuentadante',
};

export default function UsuariosRolesPage() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'end_user', campus: '', department: '' });
  const [editingUser, setEditingUser] = useState<{ id: number; name: string; email: string; role: string; campus: string; department: string; password: string } | null>(null);

  const { data: dashboard } = useDashboard();
  const { data, isLoading } = useUsers({
    page,
    per_page: 15,
    ...(search && { search }),
    ...(roleFilter && { role: roleFilter }),
  });
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const emptyUser = { name: '', email: '', password: '', role: 'end_user', campus: '', department: '' };
  const inputClass = 'nw-input';

  const handleCreate = async () => {
    if (!newUser.name.trim()) { toast.error('El nombre es obligatorio'); return; }
    if (!newUser.email.trim()) { toast.error('El email es obligatorio'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newUser.email)) { toast.error('Ingresa un email válido (ej: usuario@dominio.com)'); return; }
    if (!newUser.password) { toast.error('La contraseña es obligatoria'); return; }
    if (newUser.password.length < 8) { toast.error('La contraseña debe tener al menos 8 caracteres'); return; }
    try {
      await createUser.mutateAsync(newUser as Parameters<typeof createUser.mutateAsync>[0]);
      toast.success('Usuario creado correctamente');
      setShowCreate(false);
      setNewUser(emptyUser);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string; errors?: { email?: string[] } } } };
      const msg = e?.response?.data?.message || e?.response?.data?.errors?.email?.[0] || 'Error al crear usuario';
      toast.error(msg);
    }
  };

  const handleCancel = () => {
    setShowCreate(!showCreate);
    if (showCreate) setNewUser(emptyUser);
    setEditingUser(null);
  };

  const handleEdit = (u: { id: number; name: string; email: string; role: string; campus?: string | null; department?: string | null }) => {
    setEditingUser({ id: u.id, name: u.name, email: u.email, role: u.role, campus: u.campus || '', department: u.department || '', password: '' });
    setShowCreate(false);
  };

  const handleUpdate = async () => {
    if (!editingUser) return;
    if (!editingUser.name.trim()) { toast.error('El nombre es obligatorio'); return; }
    if (!editingUser.email.trim()) { toast.error('El email es obligatorio'); return; }
    if (editingUser.password && editingUser.password.length < 8) { toast.error('La contraseña debe tener al menos 8 caracteres'); return; }
    try {
      const payload: Record<string, unknown> & { id: number } = {
        id: editingUser.id,
        name: editingUser.name,
        email: editingUser.email,
        role: editingUser.role,
        campus: editingUser.campus,
        department: editingUser.department,
      };
      if (editingUser.password) payload.password = editingUser.password;
      await updateUser.mutateAsync(payload as Parameters<typeof updateUser.mutateAsync>[0]);
      toast.success('Usuario actualizado correctamente');
      setEditingUser(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string; errors?: { email?: string[] } } } };
      const msg = e?.response?.data?.message || e?.response?.data?.errors?.email?.[0] || 'Error al actualizar usuario';
      toast.error(msg);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Usuarios y Roles</h1>
          <p>Gestiona los usuarios de la Mesa de Servicio</p>
        </div>
        <button onClick={handleCancel} className="nw-btn primary">
          {showCreate ? 'Cancelar' : 'Nuevo usuario'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Usuarios', value: dashboard?.users.total ?? '-' },
          { label: 'Tickets Abiertos', value: dashboard?.tickets.open ?? '-' },
          { label: 'En Progreso', value: dashboard?.tickets.in_progress ?? '-' },
          { label: 'Cerrados', value: dashboard?.tickets.closed ?? '-' },
        ].map((s) => (
          <div key={s.label} className="nw-card p-4">
            <p className="text-xs text-[var(--muted)] uppercase">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="nw-card card-pad mb-6">
          <h2 className="font-semibold mb-4">Nuevo Usuario</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Nombre*</label>
              <input value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Email*</label>
              <input type="email" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Password*</label>
              <input type="password" value={newUser.password} onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Rol</label>
              <select value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value }))} className={inputClass}>
                {Object.entries(LEADER_ALLOWED_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Sede</label>
              <input value={newUser.campus} onChange={e => setNewUser(p => ({ ...p, campus: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Departamento</label>
              <input value={newUser.department} onChange={e => setNewUser(p => ({ ...p, department: e.target.value }))} className={inputClass} />
            </div>
          </div>
          <button onClick={handleCreate} disabled={createUser.isPending} className="nw-btn primary disabled:bg-[var(--surface-3)]">
            {createUser.isPending ? 'Creando...' : 'Crear'}
          </button>
        </div>
      )}

      {/* Edit form */}
      {editingUser && (
        <div className="nw-card card-pad mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Editar Usuario</h2>
            <button onClick={() => setEditingUser(null)} className="text-[var(--faint)] hover:text-[var(--ink-2)] text-sm">Cancelar</button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Nombre*</label>
              <input value={editingUser.name} onChange={e => setEditingUser(p => p ? { ...p, name: e.target.value } : p)} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Email*</label>
              <input type="email" value={editingUser.email} onChange={e => setEditingUser(p => p ? { ...p, email: e.target.value } : p)} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Nueva contraseña</label>
              <input type="password" value={editingUser.password} onChange={e => setEditingUser(p => p ? { ...p, password: e.target.value } : p)} placeholder="Dejar vacío para no cambiar" className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Rol</label>
              <select value={editingUser.role} onChange={e => setEditingUser(p => p ? { ...p, role: e.target.value } : p)} className={inputClass}>
                {Object.entries(LEADER_ALLOWED_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Sede</label>
              <input value={editingUser.campus} onChange={e => setEditingUser(p => p ? { ...p, campus: e.target.value } : p)} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Departamento</label>
              <input value={editingUser.department} onChange={e => setEditingUser(p => p ? { ...p, department: e.target.value } : p)} className={inputClass} />
            </div>
          </div>
          <button onClick={handleUpdate} disabled={updateUser.isPending} className="nw-btn primary disabled:bg-[var(--surface-3)]">
            {updateUser.isPending ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      )}

      <div className="nw-card">
        <div className="toolbar">
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Buscar por nombre o email..."
            className="nw-input flex-1 max-w-xs"
          />
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            className="nw-input"
          >
            <option value="">Todos los roles</option>
            {Object.entries(ROLE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="nw-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Rol</th>
                <th>Sede</th>
                <th>Departamento</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b"><td colSpan={6} className="p-3"><div className="h-4 bg-[var(--surface-3)] rounded animate-pulse" /></td></tr>
                ))
              ) : !data?.data.length ? (
                <tr><td colSpan={6} className="text-center py-12 text-[var(--faint)]">No se encontraron usuarios</td></tr>
              ) : (
                data.data.map(u => (
                  <tr key={u.id} className="border-b hover:bg-[var(--surface-2)] transition-colors">
                    <td className="p-3 pl-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[var(--low-bg)] flex items-center justify-center text-[var(--selva-500)] text-xs font-bold">
                          {u.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <span className="font-medium text-[var(--ink)]">{u.name}</span>
                      </div>
                    </td>
                    <td className="p-3 text-[var(--ink-2)]">{u.email}</td>
                    <td className="p-3">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-[var(--surface-3)] text-[var(--ink-2)]">
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td className="p-3 text-[var(--ink-2)]">{u.campus || '-'}</td>
                    <td className="p-3 text-[var(--ink-2)]">{u.department || '-'}</td>
                    <td className="p-3">
                      <button onClick={() => handleEdit(u)} className="text-[var(--selva-500)] hover:text-[var(--selva-500)] text-xs font-medium">Editar</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data && data.last_page > 1 && (
          <div className="pager">
            <span>Página {data.current_page} de {data.last_page} ({data.total} usuarios)</span>
            <div className="pages">
              <button disabled={data.current_page <= 1} onClick={() => setPage(p => p - 1)}>&#8249;</button>
              <button disabled={data.current_page >= data.last_page} onClick={() => setPage(p => p + 1)}>&#8250;</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
