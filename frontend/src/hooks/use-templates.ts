'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { MessageTemplate } from '@/types/message';
import type { PaginatedResponse } from '@/types/api';

export function useTemplates(params?: Record<string, string | number>) {
  return useQuery({
    queryKey: ['message-templates', params],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<MessageTemplate>>('/message-templates', { params });
      return data;
    },
  });
}

export function useTemplate(id: number | null) {
  return useQuery({
    queryKey: ['message-templates', id],
    queryFn: async () => {
      const { data } = await api.get<MessageTemplate>(`/message-templates/${id}`);
      return data;
    },
    enabled: id !== null,
  });
}

export function useCreateTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (template: Partial<MessageTemplate>) => {
      const { data } = await api.post<MessageTemplate>('/message-templates', template);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['message-templates'] }),
  });
}

export function useUpdateTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...template }: Partial<MessageTemplate> & { id: number }) => {
      const { data } = await api.put<MessageTemplate>(`/message-templates/${id}`, template);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['message-templates'] }),
  });
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/message-templates/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['message-templates'] }),
  });
}

export function usePreviewTemplate() {
  return useMutation({
    mutationFn: async ({ id, variables }: { id: number; variables: Record<string, string> }) => {
      const { data } = await api.post<{ subject: string; body: string }>(
        `/message-templates/${id}/preview`,
        { variables }
      );
      return data;
    },
  });
}
