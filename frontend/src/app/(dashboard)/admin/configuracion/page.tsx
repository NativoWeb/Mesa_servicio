'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { toast } from 'sonner';

type ConfigData = Record<string, string>;

const SMTP_KEYS = [
  { key: 'smtp_host', label: 'Host SMTP', placeholder: 'smtp.example.com' },
  { key: 'smtp_port', label: 'Puerto', placeholder: '587' },
  { key: 'smtp_username', label: 'Usuario', placeholder: 'user@example.com' },
  { key: 'smtp_password', label: 'Contraseña', placeholder: '********', type: 'password' },
  { key: 'smtp_from_address', label: 'Correo remitente', placeholder: 'noreply@example.com' },
  { key: 'smtp_from_name', label: 'Nombre remitente', placeholder: 'Mesa de Servicio TI' },
] as const;

const SMTP_ENCRYPTION_OPTIONS = ['tls', 'ssl'] as const;

const GENERAL_KEYS = [
  { key: 'app_name', label: 'Nombre de la aplicación', placeholder: 'Mesa de Servicio TI' },
  { key: 'support_email', label: 'Correo de soporte', placeholder: 'soporte@uts.edu.co' },
] as const;

const CAMPUS_OPTIONS = [
  'Bucaramanga',
  'Piedecuesta',
  'Barrancabermeja',
  'Yopal',
  'Velez',
  'Charala',
];

type TabKey = 'general' | 'smtp' | 'ldap' | 'templates' | 'backup';

export default function AdminConfigPage() {
  const searchParams = useSearchParams();
  const tabFromUrl = searchParams.get('tab') as TabKey | null;
  const validTabs: TabKey[] = ['general', 'smtp', 'ldap', 'templates', 'backup'];
  const initialTab = tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : 'general';
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [form, setForm] = useState<ConfigData>({});
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['system-configs'],
    queryFn: async () => {
      const { data } = await api.get<{ data: ConfigData }>('/system-configs');
      return data.data;
    },
  });

  useEffect(() => {
    if (tabFromUrl && validTabs.includes(tabFromUrl) && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- sync only when URL param changes
  }, [tabFromUrl]);

  useEffect(() => {
    if (data) {
      setForm(data);
    }
  }, [data]);

  useEffect(() => {
    if (form['app_name']) {
      document.title = form['app_name'];
    }
  }, [form['app_name']]);

  const mutation = useMutation({
    mutationFn: async (configs: ConfigData) => {
      await api.put('/system-configs', { configs });
    },
    onSuccess: () => {
      toast.success('Configuración actualizada correctamente.');
      queryClient.invalidateQueries({ queryKey: ['system-configs'] });
    },
    onError: () => {
      toast.error('Error al guardar la configuración.');
    },
  });

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    mutation.mutate(form);
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'general', label: 'General' },
    { key: 'smtp', label: 'Correo SMTP' },
    { key: 'ldap', label: 'LDAP / SSO' },
    { key: 'templates', label: 'Plantillas' },
    { key: 'backup', label: 'Backup' },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink)]">Configuración del Sistema</h1>
          <p className="text-[var(--muted)]">Cargando configuración...</p>
        </div>
        <div className="h-64 bg-[var(--surface-3)] rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--ink)]">Configuración del Sistema</h1>
        <p className="text-[var(--muted)]">Ajustes generales, correo SMTP y backup</p>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={activeTab === tab.key ? 'on' : ''}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* General */}
      {activeTab === 'general' && (
        <div className="nw-card card-pad space-y-4">
          <h2 className="font-semibold text-[var(--ink)] mb-2">Configuración General</h2>
          <div className="banner warn">
            Estos ajustes aplican a notificaciones y correos del sistema. El logo, nombre y colores del sidebar se configuran en <strong>Tenants</strong>.
          </div>
          {GENERAL_KEYS.map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">{label}</label>
              <input
                type="text"
                value={form[key] || ''}
                onChange={(e) => handleChange(key, e.target.value)}
                placeholder={placeholder}
                className="nw-input"
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Sede por defecto</label>
            <select
              value={form['default_campus'] || ''}
              onChange={(e) => handleChange('default_campus', e.target.value)}
              className="nw-input"
            >
              <option value="">Seleccionar sede</option>
              {CAMPUS_OPTIONS.map((campus) => (
                <option key={campus} value={campus}>{campus}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* SMTP */}
      {activeTab === 'smtp' && (
        <div className="nw-card card-pad space-y-4">
          <h2 className="font-semibold text-[var(--ink)] mb-2">Configuración SMTP</h2>
          <p className="text-sm text-[var(--muted)] mb-4">
            Configure el servidor de correo para notificaciones y reportes programados.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SMTP_KEYS.map(({ key, label, placeholder, ...rest }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">{label}</label>
                <input
                  type={'type' in rest ? rest.type : 'text'}
                  value={form[key] || ''}
                  onChange={(e) => handleChange(key, e.target.value)}
                  placeholder={placeholder}
                  className="nw-input"
                />
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">Encriptación</label>
              <select
                value={form['smtp_encryption'] || 'tls'}
                onChange={(e) => handleChange('smtp_encryption', e.target.value)}
                className="nw-input"
              >
                {SMTP_ENCRYPTION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt.toUpperCase()}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* LDAP */}
      {activeTab === 'ldap' && (
        <div className="nw-card card-pad space-y-4">
          <h2 className="font-semibold text-[var(--ink)] mb-2">Integracion LDAP / SSO</h2>
          <div className="banner info">
            <p className="font-medium mb-1">Proximamente</p>
            <p>La integracion con servidores LDAP/Active Directory para autenticacion unificada (SSO) estara disponible en una proxima actualizacion. Contacte al equipo de desarrollo para mas informacion.</p>
          </div>
        </div>
      )}

      {/* Templates */}
      {activeTab === 'templates' && (
        <div className="nw-card card-pad space-y-4">
          <h2 className="font-semibold text-[var(--ink)] mb-2">Plantillas de Notificacion</h2>
          <div className="banner info">
            <p className="font-medium mb-1">Proximamente</p>
            <p>La personalizacion de plantillas de correo electronico para notificaciones del sistema estara disponible en una proxima actualizacion.</p>
          </div>
        </div>
      )}

      {/* Backup */}
      {activeTab === 'backup' && (
        <div className="nw-card card-pad space-y-4">
          <h2 className="font-semibold text-[var(--ink)] mb-2">Backup y Restauración</h2>
          <div className="banner info">
            <p className="font-medium mb-1">Información</p>
            <p>
              La configuración de backups automáticos se gestiona a nivel de servidor.
              Contacte al administrador del sistema para programar backups de la base de datos PostgreSQL.
            </p>
          </div>
          <div className="bg-[var(--canvas)] border rounded-lg p-4 space-y-2">
            <p className="text-sm text-[var(--ink-2)]">
              <strong>Base de datos:</strong> PostgreSQL 16+
            </p>
            <p className="text-sm text-[var(--ink-2)]">
              <strong>Estrategia recomendada:</strong> pg_dump diario con retención de 30 dias
            </p>
            <p className="text-sm text-[var(--ink-2)]">
              <strong>Multitenancy:</strong> Cada tenant tiene su propio schema, los backups deben incluir todos los schemas
            </p>
          </div>
        </div>
      )}

      {/* Save button (not shown on placeholder/info-only tabs) */}
      {activeTab !== 'backup' && activeTab !== 'ldap' && activeTab !== 'templates' && (
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={mutation.isPending}
            className="nw-btn primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      )}
    </div>
  );
}
