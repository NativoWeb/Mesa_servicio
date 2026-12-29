<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MassMessage;
use App\Models\MessageTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MessageTemplateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $templates = MessageTemplate::with('creator')
            ->when($request->search, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('name', 'ilike', "%{$search}%")
                        ->orWhere('subject', 'ilike', "%{$search}%");
                });
            })
            ->when($request->has('active'), fn ($q) => $q->where('is_active', (bool) $request->active))
            ->orderBy('name')
            ->paginate($request->per_page ?? 15);

        return response()->json($templates);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:message_templates,name',
            'subject' => 'required|string|max:255',
            'body' => 'required|string',
            'channel' => 'sometimes|string|in:email,sms,both',
            'is_active' => 'sometimes|boolean',
        ]);

        $template = new MessageTemplate($validated);
        $template->created_by = $request->user()->id;
        $template->save();

        return response()->json($template->load('creator'), 201);
    }

    public function show(MessageTemplate $messageTemplate): JsonResponse
    {
        return response()->json($messageTemplate->load('creator'));
    }

    public function update(Request $request, MessageTemplate $messageTemplate): JsonResponse
    {
        $validated = $request->validate([
            'name' => "sometimes|string|max:100|unique:message_templates,name,{$messageTemplate->id}",
            'subject' => 'sometimes|string|max:255',
            'body' => 'sometimes|string',
            'channel' => 'sometimes|string|in:email,sms,both',
            'is_active' => 'sometimes|boolean',
        ]);

        $messageTemplate->update($validated);

        return response()->json($messageTemplate->fresh('creator'));
    }

    public function destroy(MessageTemplate $messageTemplate): JsonResponse
    {
        $inUse = MassMessage::where('template_id', $messageTemplate->id)->exists();

        if ($inUse) {
            return response()->json([
                'success' => false,
                'message' => 'Esta plantilla está en uso y no puede eliminarse.',
            ], 409);
        }

        $messageTemplate->delete();

        return response()->json(['success' => true, 'message' => 'Plantilla eliminada correctamente.']);
    }

    public function preview(Request $request, MessageTemplate $messageTemplate): JsonResponse
    {
        $request->validate([
            'variables' => 'sometimes|array',
        ]);

        $data = $request->input('variables', []);

        return response()->json([
            'subject' => $messageTemplate->renderSubject($data),
            'body' => $messageTemplate->renderBody($data),
        ]);
    }
}
