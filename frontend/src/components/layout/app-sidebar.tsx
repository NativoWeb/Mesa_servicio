"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuthStore, ROLE_LABELS, getRoleRoute } from "@/stores/auth-store";
import { useTenantStore } from "@/stores/tenant-store";
import { UserRole } from "@/types/user";
import type { TenantFeatures } from "@/types/tenant";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Ticket,
  AlertTriangle,
  ArrowUpFromLine,
  Building2,
  Users,
  Calendar,
  TrendingUp,
  Monitor,
  Wrench,
  Send,
  FileText,
  User,
  FolderOpen,
  Clock,
  PauseCircle,
  CheckCircle,
  Home,
  PlusCircle,
  Bell,
  ClipboardList,
  RefreshCw,
  KeyRound,
  Link as LinkIcon,
  Landmark,
  Timer,
  Mail,
  ScrollText,
  HardDrive,
  Settings,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

const navByRole: Record<string, NavGroup[]> = {
  it_leader: [
    { group: "Principal", items: [{ label: "Principal", href: "/lider", icon: LayoutDashboard }] },
    { group: "Gestión", items: [
      { label: "Todos los tickets", href: "/lider/tickets", icon: Ticket },
      { label: "Sin asignar", href: "/lider/tickets?filter=unassigned", icon: AlertTriangle },
      { label: "Escalonados", href: "/lider/tickets?filter=escalated", icon: ArrowUpFromLine },
      { label: "Por sede", href: "/lider/tickets?filter=campus", icon: Building2 },
    ]},
    { group: "Asignación", items: [
      { label: "Asignar / Reasignar", href: "/lider/asignacion", icon: Users },
      { label: "Calendario de turnos", href: "/lider/asignacion?tab=calendar", icon: Calendar },
      { label: "Carga por tecnico", href: "/lider/asignacion?tab=workload", icon: TrendingUp },
    ]},
    { group: "Inventario", items: [
      { label: "Lista de activos", href: "/lider/inventario", icon: Monitor },
      { label: "Mantenimiento", href: "/lider/inventario?tab=maintenance", icon: Wrench },
    ]},
    { group: "Comunicación", items: [
      { label: "Mensajeria masiva", href: "/lider/mensajeria", icon: Send },
      { label: "Plantillas", href: "/lider/mensajeria?tab=templates", icon: FileText },
    ]},
    { group: "Analítica", items: [
      { label: "Reportes", href: "/lider/reportes", icon: LayoutDashboard },
      { label: "Usuarios y roles", href: "/lider/usuarios", icon: User },
    ]},
  ],
  technician: [
    { group: "Principal", items: [{ label: "Mi panel", href: "/tecnico", icon: LayoutDashboard }] },
    { group: "Mis Tickets", items: [
      { label: "Abiertos", href: "/tecnico/tickets?status=open", icon: FolderOpen },
      { label: "En progreso", href: "/tecnico/tickets?status=in_progress", icon: Clock },
      { label: "Pendientes", href: "/tecnico/tickets?status=pending", icon: PauseCircle },
      { label: "Cerrados", href: "/tecnico/tickets?status=closed", icon: CheckCircle },
    ]},
    { group: "Inventario", items: [
      { label: "Equipos relacionados", href: "/tecnico/equipos", icon: Monitor },
    ]},
    { group: "Mi Cuenta", items: [
      { label: "Mi turno", href: "/tecnico/turno", icon: Calendar },
    ]},
  ],
  end_user: [
    { group: "Principal", items: [
      { label: "Inicio", href: "/usuario", icon: Home },
      { label: "Crear ticket", href: "/usuario/tickets/nuevo", icon: PlusCircle },
    ]},
    { group: "Mis Solicitudes", items: [
      { label: "Abiertos", href: "/usuario/tickets?status=open", icon: FolderOpen },
      { label: "En progreso", href: "/usuario/tickets?status=in_progress", icon: Clock },
      { label: "Cerrados", href: "/usuario/tickets?status=closed", icon: CheckCircle },
    ]},
    { group: "Cuenta", items: [
      { label: "Notificaciones", href: "/usuario/notificaciones", icon: Bell },
    ]},
  ],
  asset_holder: [
    { group: "Mis Equipos", items: [
      { label: "Mis equipos", href: "/cuentadante", icon: Monitor },
      { label: "Hoja de vida", href: "/cuentadante/equipos", icon: ClipboardList },
    ]},
    { group: "Alertas", items: [
      { label: "Mantenimientos proximos", href: "/cuentadante?tab=maintenance", icon: Wrench },
      { label: "Cambios de responsable", href: "/cuentadante?tab=changes", icon: RefreshCw },
    ]},
    { group: "Cuenta", items: [
      { label: "Notificaciones", href: "/cuentadante/notificaciones", icon: Bell },
    ]},
  ],
  inventory_manager: [
    { group: "Principal", items: [
      { label: "Dashboard inventario", href: "/inventario", icon: LayoutDashboard },
    ]},
    { group: "Activos TI", items: [
      { label: "Registrar nuevo equipo", href: "/inventario/nuevo", icon: PlusCircle },
    ]},
    { group: "Mantenimiento", items: [
      { label: "Mantenimientos", href: "/inventario/mantenimiento", icon: Calendar },
      { label: "Registrar mantenimiento", href: "/inventario/mantenimiento/nuevo", icon: Wrench },
    ]},
    { group: "Responsables", items: [
      { label: "Cuentadantes", href: "/inventario?tab=holders", icon: User },
    ]},
  ],
  admin: [
    { group: "Principal", items: [
      { label: "Dashboard global", href: "/admin", icon: LayoutDashboard },
    ]},
    { group: "Acceso y Roles", items: [
      { label: "Usuarios", href: "/admin/usuarios", icon: User },
      { label: "Roles", href: "/admin/roles", icon: KeyRound },
      { label: "LDAP", href: "/admin/configuracion?tab=ldap", icon: LinkIcon },
    ]},
    { group: "Multitenancy", items: [
      { label: "Tenants", href: "/admin/tenants", icon: Landmark },
    ]},
    { group: "Sistema", items: [
      { label: "SLA", href: "/admin/sla", icon: Timer },
      { label: "SMTP", href: "/admin/configuracion?tab=smtp", icon: Mail },
      { label: "Plantillas", href: "/admin/configuracion?tab=templates", icon: FileText },
    ]},
    { group: "Seguridad", items: [
      { label: "Logs", href: "/admin/logs", icon: ScrollText },
      { label: "Backup", href: "/admin/configuracion?tab=backup", icon: HardDrive },
    ]},
    { group: "Comunicación", items: [
      { label: "Mensajeria masiva", href: "/lider/mensajeria", icon: Send },
      { label: "Plantillas", href: "/lider/mensajeria?tab=templates", icon: FileText },
    ]},
    { group: "Todo el Sistema", items: [
      { label: "Tickets", href: "/lider/tickets", icon: Ticket },
      { label: "Reportes", href: "/admin/reportes", icon: LayoutDashboard },
    ]},
    { group: "Inventario", items: [
      { label: "Lista de activos", href: "/inventario", icon: Monitor },
      { label: "Nuevo activo", href: "/inventario/nuevo", icon: PlusCircle },
      { label: "Mantenimientos", href: "/inventario/mantenimiento", icon: Wrench },
    ]},
  ],
};

// Mapeo de grupos de navegacion a features del tenant
const GROUP_FEATURE_MAP: Record<string, keyof TenantFeatures> = {
  "Inventario": "inventory",
  "Activos TI": "inventory",
  "Responsables": "inventory",
  "Mis Equipos": "inventory",
  "Mantenimiento": "maintenance",
  "Comunicación": "mass_messaging",
  "Mi turno": "shifts",
  "Analítica": "reports",
  "Seguridad": "audit_logs",
};

// Mapeo de items individuales a features
const ITEM_FEATURE_MAP: Record<string, keyof TenantFeatures> = {
  "Inventario": "inventory",
  "Lista de activos": "inventory",
  "Registrar nuevo equipo": "inventory",
  "Dar de baja activo": "inventory",
  "Equipos relacionados": "inventory",
  "Hoja de vida": "inventory",
  "Mantenimientos proximos": "maintenance",
  "Registrar mantenimiento": "maintenance",
  "Calendario": "maintenance",
  "Historial mantenimientos": "maintenance",
  "Mensajeria masiva": "mass_messaging",
  "Plantillas": "mass_messaging",
  "Mi turno": "shifts",
  "Calendario de turnos": "shifts",
  "Reportes": "reports",
  "SLA": "sla",
  "Logs": "audit_logs",
};

export function AppSidebar() {
  return (
    <Suspense fallback={null}>
      <AppSidebarInner />
    </Suspense>
  );
}

function AppSidebarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const config = useTenantStore((s) => s.config);
  const isFeatureEnabled = useTenantStore((s) => s.isFeatureEnabled);
  const role = user?.role || "end_user";
  const rawNav = navByRole[role] || navByRole.end_user;
  const roleLabel = ROLE_LABELS[role as UserRole] || role;
  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "??";
  const logoInitials = config.short_name
    ? config.short_name.slice(0, 2).toUpperCase()
    : "SD";
  const currentSearch = searchParams.toString();

  // Filtrar navegacion segun features habilitadas del tenant
  const nav = rawNav
    .map((group) => {
      const groupFeature = GROUP_FEATURE_MAP[group.group];
      if (groupFeature && !isFeatureEnabled(groupFeature)) {
        return null;
      }
      const filteredItems = group.items.filter((item) => {
        const itemFeature = ITEM_FEATURE_MAP[item.label];
        return !itemFeature || isFeatureEnabled(itemFeature);
      });
      if (filteredItems.length === 0) return null;
      return { ...group, items: filteredItems };
    })
    .filter(Boolean) as NavGroup[];

  // Un unico item activo en toda la navegacion. El match por prefijo hacia
  // que, p. ej. en /admin/usuarios, se marcaran a la vez "/admin" y
  // "/admin/usuarios": dos aria-current="page" y un lector de pantalla
  // anunciando dos paginas actuales. Gana el match mas especifico:
  // coincidencia exacta de query primero, y si no, la ruta mas larga.
  const activeKey = (() => {
    let best: { key: string; score: number } | null = null;
    for (const group of nav) {
      for (const item of group.items) {
        const [itemPath, itemQuery] = item.href.split("?");
        let score = -1;
        if (itemQuery) {
          if (pathname === itemPath && currentSearch === itemQuery) {
            score = 1000 + itemPath.length;
          }
        } else if (pathname === itemPath || pathname.startsWith(itemPath + "/")) {
          score = itemPath.length;
        }
        if (score >= 0 && (!best || score > best.score)) {
          best = { key: item.href + item.label, score };
        }
      }
    }
    return best?.key ?? null;
  })();

  return (
    <aside className="nw-sidebar">
      {/* Decorative glow */}
      <div className="nw-sidebar__glow" />

      {/* Header — brand */}
      <div className="nw-sidebar__head">
        <div className="flex items-center gap-3">
          {config.logo_url ? (
            <img
              src={config.logo_url}
              alt={config.short_name}
              className="w-10 h-10 object-contain"
              style={{ borderRadius: '11px' }}
            />
          ) : (
            <div className="nw-sidebar__logo">{logoInitials}</div>
          )}
          <div>
            <p className="text-[15px] font-bold leading-tight text-white">{config.short_name || 'SD'}</p>
            <p className="text-[12px]" style={{ color: '#9fbcab' }}>
              {config.name}
            </p>
          </div>
        </div>
        <div className="nw-sidebar__role">
          <i />
          {roleLabel}
        </div>
      </div>

      {/* Navigation */}
      <nav className="nw-sidebar__nav">
        {nav.map((group) => (
          <div key={group.group} className="nw-nav-group">
            <span className="nw-nav-group__label">{group.group}</span>
            <div>
              {group.items.map((item) => {
                const isActive = activeKey === item.href + item.label;
                return (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    className={isActive ? "nw-nav-item is-active" : "nw-nav-item"}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {isActive && <span className="nw-nav-item__bar" />}
                    <span className="nw-nav-item__ico">
                      <item.icon aria-hidden="true" />
                    </span>
                    <span className="nw-nav-item__label">{item.label}</span>
                    {item.badge && item.badge > 0 && (
                      <span className="nw-nav-item__badge">{item.badge}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="nw-sidebar__foot">
          <div className="nw-sidebar__foot-avatar">{initials}</div>
          <div className="flex-1 min-w-0">
            <p className="text-[13.5px] font-bold text-white truncate">{user?.name}</p>
            <p className="text-[12px] truncate" style={{ color: '#8fae9c' }}>{roleLabel}</p>
          </div>
          {role === 'admin' && (
            <button
              onClick={() => router.push('/admin/configuracion')}
              className="nw-sidebar__icon-btn"
              title="Configuracion"
              aria-label="Configuracion"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
      </div>
    </aside>
  );
}
