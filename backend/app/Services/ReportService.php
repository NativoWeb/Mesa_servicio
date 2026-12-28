<?php

namespace App\Services;

use App\Models\Asset;
use App\Models\Maintenance;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Models\Activity;

/**
 * Servicio para generación de reportes y estadísticas.
 */
class ReportService
{
    /**
     * Resumen de tickets agrupados por estado y prioridad.
     */
    public function ticketsSummary(array $filters = []): array
    {
        $query = Ticket::query();

        if (! empty($filters['from'])) {
            $query->where('created_at', '>=', $filters['from']);
        }
        if (! empty($filters['to'])) {
            $query->where('created_at', '<=', $filters['to']);
        }
        if (! empty($filters['campus'])) {
            $query->where('campus', $filters['campus']);
        }

        return [
            'by_status' => (clone $query)->select('status', DB::raw('count(*) as total'))
                ->groupBy('status')
                ->pluck('total', 'status')
                ->toArray(),
            'by_priority' => (clone $query)->select('priority', DB::raw('count(*) as total'))
                ->groupBy('priority')
                ->pluck('total', 'priority')
                ->toArray(),
            'total' => $query->count(),
        ];
    }

    /**
     * Resumen de activos agrupados por categoría y estado.
     */
    public function assetsSummary(array $filters = []): array
    {
        $query = Asset::query();

        if (! empty($filters['campus'])) {
            $query->where('campus', $filters['campus']);
        }

        return [
            'by_category' => (clone $query)->select('category', DB::raw('count(*) as total'))
                ->groupBy('category')
                ->pluck('total', 'category')
                ->toArray(),
            'by_status' => (clone $query)->select('status', DB::raw('count(*) as total'))
                ->groupBy('status')
                ->pluck('total', 'status')
                ->toArray(),
            'total' => $query->count(),
        ];
    }

    /**
     * Resumen de mantenimientos agrupados por tipo y estado.
     */
    public function maintenancesSummary(array $filters = []): array
    {
        $query = Maintenance::query();

        if (! empty($filters['from'])) {
            $query->where('created_at', '>=', $filters['from']);
        }
        if (! empty($filters['to'])) {
            $query->where('created_at', '<=', $filters['to']);
        }

        return [
            'by_type' => (clone $query)->select('type', DB::raw('count(*) as total'))
                ->groupBy('type')
                ->pluck('total', 'type')
                ->toArray(),
            'by_status' => (clone $query)->select('status', DB::raw('count(*) as total'))
                ->groupBy('status')
                ->pluck('total', 'status')
                ->toArray(),
            'total' => $query->count(),
        ];
    }

    /**
     * Filas de tickets para exportacion (row-level).
     *
     * @return array{headings: string[], rows: list<array>}
     */
    public function ticketsForExport(array $filters = []): array
    {
        $query = Ticket::with(['assignedUser', 'requester']);

        $this->applyCommonFilters($query, $filters, 'tickets');

        $rows = $query->orderByDesc('created_at')->get()->map(fn (Ticket $t) => [
            $t->ticket_number,
            $t->title,
            $t->status?->value ?? '',
            $t->priority?->value ?? '',
            $t->category ?? '',
            $t->campus ?? '',
            $t->assignedUser?->name ?? 'Sin asignar',
            $t->created_at?->format('Y-m-d H:i'),
            $t->updated_at?->format('Y-m-d H:i'),
        ])->toArray();

        return [
            'headings' => ['Numero', 'Titulo', 'Estado', 'Prioridad', 'Categoria', 'Campus', 'Asignado', 'Creado', 'Actualizado'],
            'rows' => $rows,
        ];
    }

    /**
     * Filas de activos para exportacion (row-level).
     *
     * @return array{headings: string[], rows: list<array>}
     */
    public function assetsForExport(array $filters = []): array
    {
        $query = Asset::with('holder');

        $this->applyCommonFilters($query, $filters, 'assets');

        $rows = $query->orderByDesc('created_at')->get()->map(fn (Asset $a) => [
            $a->asset_code,
            $a->name,
            $a->category?->value ?? '',
            $a->status?->value ?? '',
            $a->campus ?? '',
            $a->location ?? '',
            $a->serial ?? '',
            $a->holder?->name ?? 'Sin asignar',
        ])->toArray();

        return [
            'headings' => ['Codigo', 'Nombre', 'Categoria', 'Estado', 'Campus', 'Ubicacion', 'Serial', 'Cuentadante'],
            'rows' => $rows,
        ];
    }

    /**
     * Filas de mantenimientos para exportacion (row-level).
     *
     * @return array{headings: string[], rows: list<array>}
     */
    public function maintenancesForExport(array $filters = []): array
    {
        $query = Maintenance::with(['asset', 'technician']);

        $this->applyCommonFilters($query, $filters, 'maintenances');

        $rows = $query->orderByDesc('created_at')->get()->map(fn (Maintenance $m) => [
            $m->id,
            $m->asset?->name ?? '',
            $m->type?->value ?? '',
            $m->status ?? '',
            $m->started_at?->format('Y-m-d') ?? '',
            $m->technician?->name ?? 'Sin asignar',
            $m->final_status ?? '',
        ])->toArray();

        return [
            'headings' => ['ID', 'Activo', 'Tipo', 'Estado', 'Fecha programada', 'Tecnico', 'Resultado'],
            'rows' => $rows,
        ];
    }

    /**
     * REP-01: Tickets agrupados por tecnico con conteos por estado.
     */
    public function ticketsByTechnician(array $filters = []): array
    {
        $query = User::role('technician')
            ->with(['assignedTickets' => function ($q) use ($filters) {
                if (! empty($filters['from'])) {
                    $q->where('created_at', '>=', $filters['from']);
                }
                if (! empty($filters['to'])) {
                    $q->where('created_at', '<=', $filters['to']);
                }
                if (! empty($filters['campus'])) {
                    $q->where('campus', $filters['campus']);
                }
            }]);

        return $query->get()->map(function (User $tech) {
            $tickets = $tech->assignedTickets;

            return [
                'technician_id' => $tech->id,
                'technician' => $tech->name,
                'campus' => $tech->campus,
                'open' => $tickets->where('status.value', 'open')->count(),
                'in_progress' => $tickets->where('status.value', 'in_progress')->count(),
                'closed' => $tickets->where('status.value', 'closed')->count(),
                'total' => $tickets->count(),
            ];
        })->toArray();
    }

    /**
     * REP-03: Cumplimiento SLA desglosado por prioridad.
     */
    public function slaComplianceReport(array $filters = []): array
    {
        $query = Ticket::where('status', 'closed')->whereNotNull('sla_deadline');

        if (! empty($filters['from'])) {
            $query->where('created_at', '>=', $filters['from']);
        }
        if (! empty($filters['to'])) {
            $query->where('created_at', '<=', $filters['to']);
        }

        $tickets = $query->get();

        $byPriority = $tickets->groupBy(fn ($t) => $t->priority?->value ?? 'unknown')
            ->map(function ($group, $priority) {
                $total = $group->count();
                $met = $group->filter(fn ($t) => $t->closed_at && $t->closed_at->lte($t->sla_deadline))->count();
                $breached = $total - $met;

                return [
                    'priority' => $priority,
                    'total' => $total,
                    'met' => $met,
                    'breached' => $breached,
                    'rate' => $total > 0 ? round(($met / $total) * 100, 1) : 100,
                ];
            })->values()->toArray();

        $overallTotal = $tickets->count();
        $overallMet = $tickets->filter(fn ($t) => $t->closed_at && $t->closed_at->lte($t->sla_deadline))->count();
        $overallBreached = $overallTotal - $overallMet;

        $byPriority = array_map(function ($row) {
            $row['compliance_rate'] = $row['rate'];
            unset($row['rate']);

            return $row;
        }, $byPriority);

        return [
            'data' => $byPriority,
            'overall_rate' => $overallTotal > 0 ? round(($overallMet / $overallTotal) * 100, 1) : 100,
        ];
    }

    /**
     * REP-04: Historial detallado de mantenimientos con relaciones.
     */
    public function maintenancesDetailed(array $filters = []): array
    {
        $query = Maintenance::with(['asset', 'technician']);

        if (! empty($filters['from'])) {
            $query->where('created_at', '>=', $filters['from']);
        }
        if (! empty($filters['to'])) {
            $query->where('created_at', '<=', $filters['to']);
        }
        if (! empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['asset_id'])) {
            $query->where('asset_id', $filters['asset_id']);
        }

        return $query->orderByDesc('created_at')
            ->get()
            ->map(fn (Maintenance $m) => [
                'id' => $m->id,
                'asset_name' => $m->asset?->name ?? '',
                'type' => $m->type?->value ?? $m->type,
                'status' => $m->status,
                'scheduled_date' => $m->started_at?->toIso8601String(),
                'technician' => $m->technician?->name ?? 'Sin asignar',
                'result' => $m->final_status ?? '-',
            ])->toArray();
    }

    /**
     * REP-05: Actividad de usuarios (ultimo login y conteo de acciones).
     */
    public function userActivity(array $filters = []): array
    {
        $query = User::with('roles');

        if (! empty($filters['role'])) {
            $query->role($filters['role']);
        }

        return $query->get()->map(function (User $user) use ($filters) {
            $activityQuery = Activity::where('causer_type', 'App\\Models\\User')
                ->where('causer_id', $user->id);

            if (! empty($filters['from'])) {
                $activityQuery->where('created_at', '>=', $filters['from']);
            }
            if (! empty($filters['to'])) {
                $activityQuery->where('created_at', '<=', $filters['to']);
            }

            $lastToken = $user->tokens()->latest()->first();

            return [
                'user_id' => $user->id,
                'user' => $user->name,
                'role' => $user->roles->first()?->name ?? 'sin_rol',
                'last_activity' => $lastToken?->created_at?->toIso8601String(),
                'total_actions' => $activityQuery->count(),
            ];
        })->toArray();
    }

    /**
     * Aplicar filtros comunes de fecha, estado, prioridad y campus.
     */
    private function applyCommonFilters($query, array $filters, string $type): void
    {
        if (! empty($filters['from'])) {
            $query->where('created_at', '>=', $filters['from']);
        }
        if (! empty($filters['to'])) {
            $query->where('created_at', '<=', $filters['to']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['campus']) && in_array($type, ['tickets', 'assets'])) {
            $query->where('campus', $filters['campus']);
        }
        if (! empty($filters['priority']) && $type === 'tickets') {
            $query->where('priority', $filters['priority']);
        }
    }
}
