<?php

namespace App\Http\Controllers\Api;

use App\Events\TicketUpdated;
use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\TicketEvent;
use App\Services\NotificationService;
use App\Services\SlaService;
use App\Services\TicketAssignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class TicketController extends Controller
{
    public function __construct(
        private readonly SlaService $slaService,
        private readonly TicketAssignmentService $assignmentService,
        private readonly NotificationService $notificationService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = $user->roles->first()?->name;

        if ($role === 'inventory_manager') {
            throw new AccessDeniedHttpException('El rol inventario no tiene acceso a tickets.');
        }

        $tickets = Ticket::with(['requester', 'assignedUser', 'asset'])
            ->when(in_array($role, ['end_user', 'asset_holder']), fn ($q) => $q->where('requester_id', $user->id))
            ->when($role === 'technician', fn ($q) => $q->where('assigned_to', $user->id))
            ->when($request->status, fn ($q, $status) => str_contains($status, ',') ? $q->whereIn('status', explode(',', $status)) : $q->where('status', $status))
            ->when($request->priority, fn ($q, $priority) => $q->where('priority', $priority))
            ->when($request->assigned_to, fn ($q, $id) => $q->where('assigned_to', $id))
            ->when($request->search, fn ($q, $search) => $q->where('title', 'ilike', "%{$search}%"))
            ->when($request->boolean('unassigned'), fn ($q) => $q->whereNull('assigned_to'))
            ->when($request->campus, fn ($q, $campus) => $q->where('campus', $campus))
            ->orderByDesc('created_at')
            ->paginate($request->per_page ?? 15);

        return response()->json($tickets);
    }

    /** Verificar que el usuario tiene acceso al ticket */
    private function authorizeAccess(Request $request, Ticket $ticket): void
    {
        $user = $request->user();
        $role = $user->roles->first()?->name;

        if (in_array($role, ['admin', 'it_leader'])) {
            return;
        }

        if ($role === 'inventory_manager') {
            throw new AccessDeniedHttpException('El rol inventario no tiene acceso a tickets.');
        }

        if (in_array($role, ['end_user', 'asset_holder']) && $ticket->requester_id !== $user->id) {
            throw new AccessDeniedHttpException('No tienes acceso a este ticket.');
        }

        if ($role === 'technician' && $ticket->assigned_to !== $user->id && $ticket->requester_id !== $user->id) {
            throw new AccessDeniedHttpException('No tienes acceso a este ticket.');
        }
    }

    public function store(Request $request): JsonResponse
    {
        $role = $request->user()->roles->first()?->name;

        if ($role === 'inventory_manager') {
            throw new AccessDeniedHttpException('El rol inventario no tiene acceso a tickets.');
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'category' => 'nullable|string|max:100',
            'priority' => 'required|string|in:low,medium,high,critical',
            'campus' => 'nullable|string|max:100',
            'location' => 'nullable|string|max:255',
            'asset_id' => ['nullable', Rule::exists('assets', 'id')->whereNull('deleted_at')],
        ]);

        $validated['requester_id'] = $request->user()->id;
        $validated['status'] = 'open';

        $ticket = Ticket::create($validated);

        TicketEvent::create([
            'ticket_id' => $ticket->id,
            'user_id' => $request->user()->id,
            'event_type' => 'created',
            'description' => 'Ticket creado.',
        ]);

        // Calcular deadline SLA según la prioridad del ticket
        $this->slaService->calculateDeadline($ticket);

        // Intentar asignación automática a un técnico disponible
        $assignedTechnician = $this->assignmentService->autoAssign($ticket);
        if ($assignedTechnician) {
            $ticket->update(['status' => 'in_progress']);

            TicketEvent::create([
                'ticket_id' => $ticket->id,
                'user_id' => $request->user()->id,
                'event_type' => 'assigned',
                'new_value' => (string) $ticket->assigned_to,
                'description' => 'Técnico asignado automáticamente.',
            ]);

            TicketEvent::create([
                'ticket_id' => $ticket->id,
                'user_id' => $request->user()->id,
                'event_type' => 'status_changed',
                'old_value' => 'open',
                'new_value' => 'in_progress',
                'description' => 'Estado cambió de "open" a "in_progress" por asignación automática.',
            ]);

            $this->notificationService->notifyTicketAssignment($ticket->fresh('assignedUser'));
        }

        $ticket = $ticket->fresh(['requester', 'assignedUser', 'asset']);

        TicketUpdated::dispatch($ticket, 'created');

        return response()->json($ticket, 201);
    }

    public function show(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorizeAccess($request, $ticket);

        $role = $request->user()->roles->first()?->name;

        $ticket->load([
            'requester',
            'assignedUser',
            'asset',
            'escalatedUser',
            'comments' => function ($q) use ($role) {
                if (in_array($role, ['end_user', 'asset_holder'])) {
                    $q->where('is_internal', false);
                }
                $q->with('user');
            },
            'attachments',
            'events.user',
        ]);

        if (in_array($role, ['end_user', 'asset_holder'])) {
            $hiddenFields = ['email', 'campus', 'department', 'phone', 'roles'];
            $ticket->assignedUser?->makeHidden($hiddenFields);
            $ticket->requester?->makeHidden($hiddenFields);
            $ticket->escalatedUser?->makeHidden($hiddenFields);

            foreach ($ticket->comments as $comment) {
                $comment->user?->makeHidden($hiddenFields);
            }
            foreach ($ticket->events as $event) {
                $event->user?->makeHidden($hiddenFields);
            }
        }

        return response()->json($ticket);
    }

    public function update(Request $request, Ticket $ticket): JsonResponse
    {
        $this->authorizeAccess($request, $ticket);

        $user = $request->user();
        $role = $user->roles->first()?->name;

        if ($role === 'inventory_manager') {
            throw new AccessDeniedHttpException('El rol inventario no tiene acceso a tickets.');
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'category' => 'nullable|string|max:100',
            'priority' => 'sometimes|string|in:low,medium,high,critical',
            'status' => 'sometimes|string|in:open,in_progress,pending,escalated,closed',
            'assigned_to' => 'nullable|exists:users,id',
            'asset_id' => ['nullable', Rule::exists('assets', 'id')->whereNull('deleted_at')],
            'campus' => 'nullable|string|max:100',
            'location' => 'nullable|string|max:255',
            'escalated_to' => 'nullable|exists:users,id',
            'escalation_reason' => 'nullable|string',
        ]);

        // end_user puede editar título, descripción, ubicación y reabrir tickets cerrados
        if ($role === 'end_user') {
            $allowed = ['title', 'description', 'location'];
            if (isset($validated['status']) && $validated['status'] === 'open' && $ticket->status->value === 'closed') {
                $allowed[] = 'status';
            }
            $validated = array_intersect_key($validated, array_flip($allowed));
        }

        // technician solo puede cambiar status (limitado) y escalation_reason
        if ($role === 'technician') {
            $validated = array_intersect_key($validated, array_flip(['status', 'escalation_reason']));
            if (isset($validated['status']) && ! in_array($validated['status'], ['in_progress', 'pending', 'escalated'])) {
                $validated = array_diff_key($validated, ['status' => true]);
            }
        }

        // Capturar valores anteriores para registrar eventos
        $oldValues = [
            'status' => $ticket->status->value,
            'assigned_to' => $ticket->assigned_to,
            'priority' => $ticket->priority?->value ?? $ticket->priority,
            'escalated_to' => $ticket->escalated_to,
        ];

        if (isset($validated['status'])) {
            if ($validated['status'] === 'closed' && $oldValues['status'] !== 'closed') {
                $validated['closed_at'] = now();
            } elseif ($validated['status'] !== 'closed' && $oldValues['status'] === 'closed') {
                $validated['closed_at'] = null;
            }
        }

        DB::transaction(function () use ($ticket, $validated, $oldValues, $user) {
            $ticket->update($validated);

            $eventMap = [
                'status' => 'status_changed',
                'assigned_to' => 'assigned',
                'priority' => 'priority_changed',
                'escalated_to' => 'escalated',
            ];

            foreach ($eventMap as $field => $eventType) {
                if (! array_key_exists($field, $validated)) {
                    continue;
                }
                $oldVal = (string) ($oldValues[$field] ?? '');
                $newVal = (string) ($validated[$field] ?? '');
                if ($oldVal !== $newVal) {
                    TicketEvent::create([
                        'ticket_id' => $ticket->id,
                        'user_id' => $user->id,
                        'event_type' => $eventType,
                        'old_value' => $oldValues[$field],
                        'new_value' => $validated[$field],
                        'description' => "Campo {$field} cambió de \"{$oldValues[$field]}\" a \"{$validated[$field]}\".",
                    ]);
                }
            }
        });

        $ticket = $ticket->fresh(['requester', 'assignedUser', 'asset']);

        // Notificar cambio de estado
        if (isset($validated['status']) && $validated['status'] !== $oldValues['status']) {
            $this->notificationService->notifyTicketStatusChange($ticket, $oldValues['status']);

            if ($validated['status'] === 'escalated') {
                $this->notificationService->notifyTicketEscalation($ticket);
            }
        }

        // Notificar asignacion si cambio el tecnico
        if (isset($validated['assigned_to']) && $ticket->assigned_to) {
            $this->notificationService->notifyTicketAssignment($ticket);
        }

        TicketUpdated::dispatch($ticket, 'updated');

        return response()->json($ticket);
    }

    public function destroy(Request $request, Ticket $ticket): JsonResponse
    {
        $role = $request->user()->roles->first()?->name;

        if (! in_array($role, ['admin', 'it_leader'])) {
            throw new AccessDeniedHttpException('Solo administradores y líderes TI pueden eliminar tickets.');
        }

        $ticket->delete();

        return response()->json(['message' => 'Ticket eliminado correctamente.']);
    }
}
