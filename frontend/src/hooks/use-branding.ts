'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useTenantStore } from '@/stores/tenant-store';
import type { TenantBranding } from '@/types/tenant';

export interface BrandingResponse {
  app_name: string;
  short_name: string;
  logo_url: string | null;
  favicon_url: string | null;
  branding: TenantBranding;
  timezone: string;
}

const BRANDING_KEY = ['branding'] as const;

export function useBranding() {
  return useQuery({
    queryKey: BRANDING_KEY,
    queryFn: async () => {
      const { data } = await api.get<BrandingResponse>('/branding');
      return data;
    },
  });
}

export function useUpdateBranding() {
  const queryClient = useQueryClient();
  const loadBranding = useTenantStore((s) => s.loadBranding);

  return useMutation({
    mutationFn: async (payload: Partial<BrandingResponse>) => {
      const { data } = await api.put('/branding', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDING_KEY });
      loadBranding();
    },
  });
}

export function useUploadLogo() {
  const queryClient = useQueryClient();
  const loadBranding = useTenantStore((s) => s.loadBranding);

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('logo', file);
      const { data } = await api.post('/branding/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDING_KEY });
      loadBranding();
    },
  });
}

export function useUploadFavicon() {
  const queryClient = useQueryClient();
  const loadBranding = useTenantStore((s) => s.loadBranding);

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('favicon', file);
      const { data } = await api.post('/branding/favicon', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDING_KEY });
      loadBranding();
    },
  });
}

export function useDeleteLogo() {
  const queryClient = useQueryClient();
  const loadBranding = useTenantStore((s) => s.loadBranding);

  return useMutation({
    mutationFn: async () => {
      await api.delete('/branding/logo');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDING_KEY });
      loadBranding();
    },
  });
}

export function useDeleteFavicon() {
  const queryClient = useQueryClient();
  const loadBranding = useTenantStore((s) => s.loadBranding);

  return useMutation({
    mutationFn: async () => {
      await api.delete('/branding/favicon');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDING_KEY });
      loadBranding();
    },
  });
}
