'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore, getRoleRoute } from '@/stores/auth-store';
import { useTenantStore } from '@/stores/tenant-store';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { Header } from '@/components/layout/header';

const ROLE_PREFIXES: Record<string, string> = {
  admin: '/admin',
  it_leader: '/lider',
  technician: '/tecnico',
  inventory_manager: '/inventario',
  end_user: '/usuario',
  asset_holder: '/cuentadante',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isHydrated, user } = useAuthStore();
  const loadBranding = useTenantStore((s) => s.loadBranding);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  // Proteger rutas por rol (admin tiene acceso total)
  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !user) return;
    if (user.role === 'admin') return;
    const allowedPrefix = ROLE_PREFIXES[user.role];
    if (allowedPrefix && pathname !== '/' && !pathname.startsWith(allowedPrefix)) {
      router.replace(getRoleRoute(user.role));
    }
  }, [isHydrated, isAuthenticated, user, pathname, router]);

  // Cargar branding del tenant al montar el dashboard
  useEffect(() => {
    loadBranding();
  }, [loadBranding]);

  // Close mobile sidebar on route change (sync with Next.js router)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSidebarOpen(false);
  }, [pathname]);

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--canvas)' }}>
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8" style={{ color: 'var(--selva-500, #1f6a4c)' }} viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>Cargando...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--canvas)' }}>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 w-[272px] overflow-y-auto">
            <AppSidebar />
          </div>
        </div>
      )}

      <div className="flex">
        <div className="hidden lg:block">
          <AppSidebar />
        </div>
        {/* min-w-0: sin esto el <main> se dimensiona al contenido (min-width:auto
            de un flex item) y las tablas anchas provocan scroll horizontal en movil */}
        <main className="flex-1 min-w-0 flex flex-col min-h-screen">
          <Header onMenuToggle={() => setSidebarOpen(true)} />
          <div className="flex-1 p-6">{children}</div>
          <footer
            className="px-6 py-3 text-xs flex items-center justify-between"
            style={{
              background: 'var(--surface)',
              borderTop: '1px solid var(--line)',
              color: 'var(--faint)',
            }}
          >
            <span>&copy; 2026 Mesa de Servicio TI</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--low, #2f8f57)' }} />
              Sistema Operativo
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
