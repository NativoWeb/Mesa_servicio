<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Activitylog\Models\Activity;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = $user->roles->first()?->name;

        $query = Activity::with(['causer', 'subject'])
            ->orderByDesc('created_at');

        if ($role === 'end_user') {
            $ticketIds = Ticket::where('requester_id', $user->id)->pluck('id');
            $query->where('subject_type', 'App\\Models\\Ticket')
                ->whereIn('subject_id', $ticketIds);
        } elseif ($role === 'asset_holder') {
            $assetIds = Asset::where('holder_id', $user->id)->pluck('id');
            $query->where(function ($q) use ($assetIds) {
                $q->where(function ($q2) use ($assetIds) {
                    $q2->where('subject_type', 'App\\Models\\Asset')
                        ->whereIn('subject_id', $assetIds);
                });
            });
        } elseif ($role === 'technician') {
            $ticketIds = Ticket::where('assigned_to', $user->id)->pluck('id');
            $query->where('subject_type', 'App\\Models\\Ticket')
                ->whereIn('subject_id', $ticketIds);
        } elseif ($role === 'inventory_manager') {
            $query->whereIn('subject_type', ['App\\Models\\Asset', 'App\\Models\\Maintenance']);
        }
        // admin/it_leader see all activities

        $paginated = $query->paginate($request->integer('per_page', 20));

        $paginated->getCollection()->transform(function (Activity $activity) {
            $activity->description = self::humanDescription($activity);

            return $activity;
        });

        return response()->json($paginated);
    }

    private static function humanDescription(Activity $activity): string
    {
        $event = $activity->event ?? $activity->description ?? 'actualizado';
        $subjectType = class_basename($activity->subject_type ?? '');
        $subjectId = $activity->subject_id;

        $entityLabels = [
            'Ticket' => 'ticket',
            'Asset' => 'activo',
            'Maintenance' => 'mantenimiento',
            'User' => 'usuario',
        ];
        $eventLabels = [
            'created' => 'creó',
            'updated' => 'actualizó',
            'deleted' => 'eliminó',
        ];

        $entity = $entityLabels[$subjectType] ?? strtolower($subjectType);
        $verb = $eventLabels[$event] ?? $event;
        $causerName = $activity->causer?->name ?? 'Sistema';

        $identifier = '';
        if ($subjectType === 'Ticket' && $activity->subject) {
            $identifier = ' #'.($activity->subject->ticket_number ?? $subjectId);
        } elseif ($subjectType === 'Asset' && $activity->subject) {
            $identifier = ' '.($activity->subject->asset_code ?? $subjectId);
        } elseif ($subjectId) {
            $identifier = " #{$subjectId}";
        }

        $changes = '';
        $props = $activity->properties['attributes'] ?? [];
        if ($event === 'updated' && ! empty($props)) {
            $keys = array_keys($props);
            $fieldLabels = ['status' => 'estado', 'priority' => 'prioridad', 'assigned_to' => 'asignación', 'campus' => 'sede', 'title' => 'título', 'name' => 'nombre'];
            $translated = array_map(fn ($k) => $fieldLabels[$k] ?? $k, array_slice($keys, 0, 3));
            $changes = ' ('.implode(', ', $translated).')';
        }

        return "{$causerName} {$verb} el {$entity}{$identifier}{$changes}";
    }
}
