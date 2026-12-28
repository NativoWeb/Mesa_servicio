<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $users = User::with('roles')
            ->when($request->role, fn ($q, $role) => $q->role($role))
            ->when($request->search, fn ($q, $s) => $q->where(function ($sub) use ($s) {
                $sub->where('name', 'ilike', "%{$s}%")
                    ->orWhere('email', 'ilike', "%{$s}%");
            }))
            ->orderBy('name')
            ->paginate($request->per_page ?? 15);

        return response()->json($users);
    }

    public function store(Request $request): JsonResponse
    {
        $currentRole = $request->user()->roles->first()?->name;
        if ($currentRole === 'it_leader' && ($request->input('role') === 'admin')) {
            return response()->json(['message' => 'No tienes permiso para asignar el rol administrador.'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8',
            'phone' => 'nullable|string|max:20',
            'campus' => 'nullable|string|max:100',
            'department' => 'nullable|string|max:100',
            'role' => 'required|string|in:admin,it_leader,technician,inventory_manager,end_user,asset_holder',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'phone' => $validated['phone'] ?? null,
            'campus' => $validated['campus'] ?? null,
            'department' => $validated['department'] ?? null,
        ]);

        $user->assignRole($validated['role']);

        return response()->json($user->load('roles'), 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json($user->load('roles'));
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $currentRole = $request->user()->roles->first()?->name;
        if ($currentRole === 'it_leader' && ($request->input('role') === 'admin')) {
            return response()->json(['message' => 'No tienes permiso para asignar el rol administrador.'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:users,email,'.$user->id,
            'password' => 'nullable|string|min:8',
            'phone' => 'nullable|string|max:20',
            'campus' => 'nullable|string|max:100',
            'department' => 'nullable|string|max:100',
            'role' => 'nullable|string|in:admin,it_leader,technician,inventory_manager,end_user,asset_holder',
            'is_active' => 'sometimes|boolean',
        ]);

        $role = $validated['role'] ?? null;
        unset($validated['role']);

        $user->update($validated);

        if (isset($validated['is_active']) && ! $validated['is_active']) {
            $user->tokens()->delete();
        }

        if ($role) {
            $user->syncRoles([$role]);
        }

        return response()->json($user->fresh('roles'));
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'No puedes eliminar tu propia cuenta.'], 422);
        }

        $ticketCount = Ticket::where('requester_id', $user->id)
            ->orWhere('assigned_to', $user->id)
            ->count();

        if ($ticketCount > 0) {
            return response()->json([
                'message' => "No se puede eliminar: el usuario tiene {$ticketCount} ticket(s) asociados. Reasígnalos primero.",
            ], 422);
        }

        $user->delete();

        return response()->json(['message' => 'Usuario eliminado correctamente.']);
    }
}
