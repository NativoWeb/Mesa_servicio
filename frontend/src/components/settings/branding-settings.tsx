'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  useBranding,
  useUpdateBranding,
  useUploadLogo,
  useUploadFavicon,
  useDeleteLogo,
  useDeleteFavicon,
} from '@/hooks/use-branding';
import { DEFAULT_BRANDING, applyBrandingToDOM } from '@/stores/tenant-store';
import type { TenantBranding } from '@/types/tenant';
import { Upload, Trash2, Eye, RotateCcw } from 'lucide-react';

type BrandingColorKey = keyof TenantBranding;

const COLOR_GROUPS: { label: string; keys: { key: BrandingColorKey; label: string }[] }[] = [
  {
    label: 'Colores principales',
    keys: [
      { key: 'primary', label: 'Primario' },
      { key: 'primary_light', label: 'Primario claro' },
      { key: 'primary_dark', label: 'Primario oscuro' },
      { key: 'accent', label: 'Acento' },
    ],
  },
  {
    label: 'Sidebar',
    keys: [
      { key: 'sidebar_from', label: 'Gradiente inicio' },
      { key: 'sidebar_to', label: 'Gradiente fin' },
    ],
  },
  {
    label: 'Fondo y texto',
    keys: [
      { key: 'background', label: 'Fondo' },
      { key: 'card', label: 'Tarjetas' },
      { key: 'text_primary', label: 'Texto principal' },
      { key: 'text_secondary', label: 'Texto secundario' },
    ],
  },
];

const LOGO_MAX_SIZE = 2 * 1024 * 1024; // 2MB
const FAVICON_MAX_SIZE = 512 * 1024; // 512KB
const LOGO_ACCEPT = '.jpg,.jpeg,.png,.svg,.webp';
const FAVICON_ACCEPT = '.ico,.png,.svg';

function isValidHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export default function BrandingSettings() {
  const { data: branding, isLoading } = useBranding();
  const updateBranding = useUpdateBranding();
  const uploadLogo = useUploadLogo();
  const uploadFavicon = useUploadFavicon();
  const deleteLogo = useDeleteLogo();
  const deleteFavicon = useDeleteFavicon();

  const [appName, setAppName] = useState('');
  const [shortName, setShortName] = useState('');
  const [colors, setColors] = useState<TenantBranding>({ ...DEFAULT_BRANDING });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (branding) {
      setAppName(branding.app_name || '');
      setShortName(branding.short_name || '');
      setColors({ ...DEFAULT_BRANDING, ...branding.branding });
      setLogoPreview(branding.logo_url);
      setFaviconPreview(branding.favicon_url);
    }
  }, [branding]);

  const handleColorChange = useCallback((key: BrandingColorKey, value: string) => {
    setColors((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleHexInput = useCallback((key: BrandingColorKey, value: string) => {
    const normalized = value.startsWith('#') ? value : `#${value}`;
    if (normalized.length <= 7) {
      setColors((prev) => ({ ...prev, [key]: normalized }));
    }
  }, []);

  const handleLogoSelect = useCallback((file: File) => {
    if (file.size > LOGO_MAX_SIZE) {
      toast.error('El logo no debe superar 2MB.');
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }, []);

  const handleFaviconSelect = useCallback((file: File) => {
    if (file.size > FAVICON_MAX_SIZE) {
      toast.error('El favicon no debe superar 512KB.');
      return;
    }
    setFaviconFile(file);
    setFaviconPreview(URL.createObjectURL(file));
  }, []);

  const handlePreview = useCallback(() => {
    applyBrandingToDOM(colors);
    toast.info('Vista previa aplicada. Guarda para que persista.');
  }, [colors]);

  const handleRestoreDefaults = useCallback(() => {
    setColors({ ...DEFAULT_BRANDING });
    toast.info('Valores por defecto cargados. Guarda para que persistan.');
  }, []);

  const handleDeleteLogo = useCallback(async () => {
    try {
      await deleteLogo.mutateAsync();
      setLogoFile(null);
      setLogoPreview(null);
      toast.success('Logo eliminado.');
    } catch {
      toast.error('Error al eliminar el logo.');
    }
  }, [deleteLogo]);

  const handleDeleteFavicon = useCallback(async () => {
    try {
      await deleteFavicon.mutateAsync();
      setFaviconFile(null);
      setFaviconPreview(null);
      toast.success('Favicon eliminado.');
    } catch {
      toast.error('Error al eliminar el favicon.');
    }
  }, [deleteFavicon]);

  const handleSave = useCallback(async () => {
    try {
      await updateBranding.mutateAsync({
        app_name: appName,
        short_name: shortName,
        branding: colors,
      });

      if (logoFile) {
        await uploadLogo.mutateAsync(logoFile);
        setLogoFile(null);
      }
      if (faviconFile) {
        await uploadFavicon.mutateAsync(faviconFile);
        setFaviconFile(null);
      }

      toast.success('Marca actualizada correctamente.');
    } catch {
      toast.error('Error al guardar la configuracion de marca.');
    }
  }, [appName, shortName, colors, logoFile, faviconFile, updateBranding, uploadLogo, uploadFavicon]);

  const isSaving = updateBranding.isPending || uploadLogo.isPending || uploadFavicon.isPending;

  if (isLoading) {
    return (
      <div className="nw-card card-pad">
        <div className="h-64 bg-[var(--surface-3)] rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Identidad */}
      <div className="nw-card card-pad space-y-4">
        <h2 className="font-semibold text-[var(--ink)]">Identidad</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">
              Nombre de la aplicacion
            </label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              placeholder="Mesa de Servicio TI"
              className="nw-input"
              maxLength={100}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ink-2)] mb-1">
              Nombre corto
            </label>
            <input
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="SD"
              className="nw-input"
              maxLength={10}
            />
            <p className="text-xs text-[var(--muted-ink)] mt-1">
              Se muestra en el sidebar y como iniciales del logo
            </p>
          </div>
        </div>
      </div>

      {/* Logo y Favicon */}
      <div className="nw-card card-pad space-y-4">
        <h2 className="font-semibold text-[var(--ink)]">Logo y Favicon</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Logo */}
          <FileUploadZone
            label="Logo"
            hint="JPG, PNG, SVG o WebP. Max 2MB."
            preview={logoPreview}
            previewSize="w-20 h-20"
            accept={LOGO_ACCEPT}
            inputRef={logoInputRef}
            onSelect={handleLogoSelect}
            onDelete={branding?.logo_url ? handleDeleteLogo : undefined}
            isDeleting={deleteLogo.isPending}
          />
          {/* Favicon */}
          <FileUploadZone
            label="Favicon"
            hint="ICO, PNG o SVG. Max 512KB."
            preview={faviconPreview}
            previewSize="w-10 h-10"
            accept={FAVICON_ACCEPT}
            inputRef={faviconInputRef}
            onSelect={handleFaviconSelect}
            onDelete={branding?.favicon_url ? handleDeleteFavicon : undefined}
            isDeleting={deleteFavicon.isPending}
          />
        </div>
      </div>

      {/* Colores */}
      <div className="nw-card card-pad space-y-5">
        <h2 className="font-semibold text-[var(--ink)]">Colores</h2>
        {COLOR_GROUPS.map((group) => (
          <div key={group.label}>
            <h3 className="text-sm font-medium text-[var(--ink-2)] mb-3">{group.label}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {group.keys.map(({ key, label }) => (
                <ColorPicker
                  key={key}
                  label={label}
                  value={colors[key]}
                  onChange={(v) => handleColorChange(key, v)}
                  onHexInput={(v) => handleHexInput(key, v)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 justify-end">
        <button
          type="button"
          onClick={handleRestoreDefaults}
          className="nw-btn outline flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Restaurar valores por defecto
        </button>
        <button
          type="button"
          onClick={handlePreview}
          className="nw-btn outline flex items-center gap-2"
        >
          <Eye className="w-4 h-4" />
          Vista previa
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="nw-btn primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? 'Guardando...' : 'Guardar marca'}
        </button>
      </div>
    </div>
  );
}

/* ---- Sub-components ---- */

function ColorPicker({
  label,
  value,
  onChange,
  onHexInput,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onHexInput: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={isValidHex(value) ? value : '#000000'}
        onChange={(e) => onChange(e.target.value)}
        className="w-9 h-9 rounded-lg border border-[var(--line)] cursor-pointer p-0.5"
        style={{ appearance: 'none', WebkitAppearance: 'none' }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-[var(--muted-ink)] mb-0.5 truncate">{label}</p>
        <input
          type="text"
          value={value}
          onChange={(e) => onHexInput(e.target.value)}
          className="nw-input text-xs font-mono"
          maxLength={7}
          spellCheck={false}
        />
      </div>
    </div>
  );
}

function FileUploadZone({
  label,
  hint,
  preview,
  previewSize,
  accept,
  inputRef,
  onSelect,
  onDelete,
  isDeleting,
}: {
  label: string;
  hint: string;
  preview: string | null;
  previewSize: string;
  accept: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSelect: (file: File) => void;
  onDelete?: () => void;
  isDeleting: boolean;
}) {
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) onSelect(file);
    },
    [onSelect],
  );

  return (
    <div>
      <p className="text-sm font-medium text-[var(--ink-2)] mb-2">{label}</p>
      <div
        className="border-2 border-dashed border-[var(--line-2)] rounded-xl p-4 text-center transition-colors hover:border-[var(--selva-400)]"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        {preview ? (
          <div className="flex flex-col items-center gap-3">
            <img
              src={preview}
              alt={label}
              className={`${previewSize} object-contain rounded-lg`}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="nw-btn outline text-xs flex items-center gap-1"
              >
                <Upload className="w-3 h-3" />
                Cambiar
              </button>
              {onDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={isDeleting}
                  className="nw-btn outline text-xs flex items-center gap-1 text-[var(--crit)] disabled:opacity-50"
                >
                  <Trash2 className="w-3 h-3" />
                  {isDeleting ? 'Eliminando...' : 'Eliminar'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex flex-col items-center gap-2 w-full py-4 text-[var(--muted-ink)]"
          >
            <Upload className="w-6 h-6" />
            <span className="text-sm">Arrastra o haz clic para subir</span>
            <span className="text-xs">{hint}</span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelect(file);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
