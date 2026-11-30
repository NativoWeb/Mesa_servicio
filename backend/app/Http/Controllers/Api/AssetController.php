<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Asset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class AssetController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = $user->roles->first()?->name;

        $assets = Asset::with('holder')
            ->when($role === 'asset_holder', fn ($q) => $q->where('holder_id', $user->id))
            ->when($request->category, fn ($q, $cat) => $q->where('category', $cat))
            ->when($request->status, fn ($q, $status) => $q->where('status', $status))
            ->when($request->campus, fn ($q, $campus) => $q->where('campus', $campus))
            ->when($request->holder_id, fn ($q, $id) => $q->where('holder_id', $id))
            ->when($request->search, fn ($q, $s) => $q->where(function ($sub) use ($s) {
                $sub->where('name', 'ilike', "%{$s}%")
                    ->orWhere('asset_code', 'ilike', "%{$s}%")
                    ->orWhere('serial', 'ilike', "%{$s}%");
            }))
            ->orderByDesc('created_at')
            ->paginate($request->per_page ?? 15);

        return response()->json($assets);
    }

    public function store(Request $request): JsonResponse
    {
        if ($request->has('serial')) {
            $request->merge(['serial' => strtoupper(trim($request->serial))]);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|in:pc,laptop,printer,server,router,switch,monitor,projector,other',
            'brand' => 'required|string|max:100',
            'model' => 'required|string|max:100',
            'serial' => 'required|string|max:100|unique:assets,serial',
            'purchase_date' => 'nullable|date|before_or_equal:today',
            'campus' => 'required|string|max:100|in:Bucaramanga,Piedecuesta,Barrancabermeja,Yopal,Velez,Charala',
            'floor' => 'nullable|string|max:50',
            'location' => 'nullable|string|max:255',
            'holder_id' => 'nullable|exists:users,id',
            'status' => 'nullable|string|in:new,operational',
            'specs' => 'nullable|array',
            'warranty_expiry' => 'nullable|date',
            'next_maintenance' => 'nullable|date',
            'notes' => 'nullable|string',
        ], [
            'brand.required' => 'El campo marca es obligatorio.',
            'model.required' => 'El campo modelo es obligatorio.',
            'serial.required' => 'El campo serial es obligatorio.',
            'serial.unique' => 'Ya existe un equipo con este número de serial.',
            'campus.required' => 'El campo sede es obligatorio.',
            'campus.in' => 'La sede seleccionada no es válida.',
            'purchase_date.before_or_equal' => 'La fecha de compra no puede ser futura.',
            'status.in' => 'Al crear un activo, el estado solo puede ser "new" u "operational".',
        ]);

        $asset = Asset::create($validated);

        return response()->json($asset->load('holder'), 201);
    }

    public function show(Request $request, Asset $asset): JsonResponse
    {
        $user = $request->user();
        $role = $user->roles->first()?->name;

        if ($role === 'asset_holder' && $asset->holder_id !== $user->id) {
            throw new AccessDeniedHttpException('No tienes acceso a este activo.');
        }

        return response()->json(
            $asset->load(['holder', 'maintenances.technician', 'comments.user', 'attachments'])
        );
    }

    public function update(Request $request, Asset $asset): JsonResponse
    {
        if ($request->has('serial')) {
            $request->merge(['serial' => strtoupper(trim($request->serial))]);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'category' => 'sometimes|string|in:pc,laptop,printer,server,router,switch,monitor,projector,other',
            'brand' => 'sometimes|string|max:100',
            'model' => 'sometimes|string|max:100',
            'serial' => 'sometimes|string|max:100|unique:assets,serial,'.$asset->id,
            'purchase_date' => 'nullable|date|before_or_equal:today',
            'campus' => 'nullable|string|max:100|in:Bucaramanga,Piedecuesta,Barrancabermeja,Yopal,Velez,Charala',
            'floor' => 'nullable|string|max:50',
            'location' => 'nullable|string|max:255',
            'holder_id' => 'nullable|exists:users,id',
            'status' => 'nullable|string|in:new,operational,in_repair,damaged,decommissioned,retired',
            'specs' => 'nullable|array',
            'warranty_expiry' => 'nullable|date',
            'next_maintenance' => 'nullable|date',
            'notes' => 'nullable|string',
        ], [
            'serial.unique' => 'Ya existe un equipo con este número de serial.',
            'campus.in' => 'La sede seleccionada no es válida.',
            'purchase_date.before_or_equal' => 'La fecha de compra no puede ser futura.',
        ]);

        $asset->update($validated);

        return response()->json($asset->fresh('holder'));
    }

    public function destroy(Asset $asset): JsonResponse
    {
        $asset->delete();

        return response()->json(['message' => 'Activo eliminado correctamente.']);
    }
}
