'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

interface ReportSummary {
  by_status: Record<string, number>;
  by_priority?: Record<string, number>;
  by_category?: Record<string, number>;
  by_type?: Record<string, number>;
  total: number;
}

export function useTicketsReport(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['reports', 'tickets', params],
    queryFn: async () => {
      const { data } = await api.get<ReportSummary>('/reports/tickets', { params });
      return data;
    },
  });
}

export function useAssetsReport(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['reports', 'assets', params],
    queryFn: async () => {
      const { data } = await api.get<ReportSummary>('/reports/assets', { params });
      return data;
    },
  });
}

export function useMaintenancesReport(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['reports', 'maintenances', params],
    queryFn: async () => {
      const { data } = await api.get<ReportSummary>('/reports/maintenances', { params });
      return data;
    },
  });
}

// --- New report hooks (REP-01, REP-03, REP-04, REP-05) ---

export interface TicketsByTechnicianRow {
  technician: string;
  campus: string;
  open: number;
  in_progress: number;
  closed: number;
  total: number;
}

export function useTicketsByTechnicianReport(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['reports', 'tickets-by-technician', params],
    queryFn: async () => {
      const { data } = await api.get<{ data: TicketsByTechnicianRow[] }>('/reports/tickets-by-technician', { params });
      return data.data ?? data;
    },
  });
}

export interface SlaComplianceRow {
  priority: string;
  total: number;
  met: number;
  breached: number;
  compliance_rate: number;
}

export interface SlaComplianceReport {
  data: SlaComplianceRow[];
  overall_rate: number;
}

export function useSlaComplianceReport(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['reports', 'sla-compliance', params],
    queryFn: async () => {
      const { data } = await api.get<SlaComplianceReport>('/reports/sla-compliance', { params });
      return data;
    },
  });
}

export interface MaintenanceDetailedRow {
  id: number;
  asset_name: string;
  type: string;
  status: string;
  scheduled_date: string;
  technician: string;
  result: string;
}

export function useMaintenancesDetailedReport(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['reports', 'maintenances-detailed', params],
    queryFn: async () => {
      const { data } = await api.get<{ data: MaintenanceDetailedRow[] }>('/reports/maintenances-detailed', { params });
      return data.data ?? data;
    },
  });
}

export interface UserActivityRow {
  user: string;
  role: string;
  last_activity: string;
  total_actions: number;
}

export function useUserActivityReport(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['reports', 'user-activity', params],
    queryFn: async () => {
      const { data } = await api.get<{ data: UserActivityRow[] }>('/reports/user-activity', { params });
      return data.data ?? data;
    },
  });
}
