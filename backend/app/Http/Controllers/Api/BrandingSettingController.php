<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BrandingSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class BrandingSettingController extends Controller
{
    public function show(): JsonResponse
    {
        $setting = BrandingSetting::current();

        if (! $setting) {
            return response()->json(BrandingSetting::defaults());
        }

        return response()->json([
            'app_name' => $setting->app_name,
            'short_name' => $setting->short_name,
            'logo_url' => $setting->logo_url,
            'favicon_url' => $setting->favicon_url,
            'branding' => $setting->branding,
            'timezone' => $setting->timezone,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'app_name' => 'sometimes|filled|string|max:255',
            'short_name' => 'sometimes|filled|string|max:10',
            'branding' => 'sometimes|array',
            'branding.primary' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.primary_light' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.primary_dark' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.accent' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.sidebar_from' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.sidebar_to' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.background' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.card' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.text_primary' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'branding.text_secondary' => 'sometimes|regex:/^#[0-9A-Fa-f]{3,8}$/',
            'timezone' => 'sometimes|string|max:50|timezone:all',
        ]);

        $setting = BrandingSetting::current();

        if (! $setting) {
            $defaults = BrandingSetting::defaults();
            $setting = new BrandingSetting([
                'tenant_id' => null,
                'app_name' => $defaults['app_name'],
                'short_name' => $defaults['short_name'],
                'branding' => $defaults['branding'],
                'timezone' => $defaults['timezone'],
            ]);
        }

        if (isset($validated['app_name'])) {
            $setting->app_name = $validated['app_name'];
        }

        if (isset($validated['short_name'])) {
            $setting->short_name = $validated['short_name'];
        }

        if (isset($validated['timezone'])) {
            $setting->timezone = $validated['timezone'];
        }

        if (isset($validated['branding'])) {
            $current = $setting->branding ?? BrandingSetting::defaults()['branding'];
            $setting->branding = array_merge($current, $validated['branding']);
        }

        $setting->save();

        return response()->json([
            'success' => true,
            'message' => 'Branding actualizado correctamente.',
            'data' => [
                'app_name' => $setting->app_name,
                'short_name' => $setting->short_name,
                'logo_url' => $setting->logo_url,
                'favicon_url' => $setting->favicon_url,
                'branding' => $setting->branding,
                'timezone' => $setting->timezone,
            ],
        ]);
    }

    public function uploadLogo(Request $request): JsonResponse
    {
        $request->validate([
            'logo' => 'required|file|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        $setting = BrandingSetting::current();

        if (! $setting) {
            $defaults = BrandingSetting::defaults();
            $setting = BrandingSetting::create([
                'tenant_id' => null,
                'app_name' => $defaults['app_name'],
                'short_name' => $defaults['short_name'],
                'branding' => $defaults['branding'],
                'timezone' => $defaults['timezone'],
            ]);
        }

        if ($setting->logo_path && Storage::disk('public')->exists($setting->logo_path)) {
            Storage::disk('public')->delete($setting->logo_path);
        }

        $path = $request->file('logo')->store('branding', 'public');

        $setting->update(['logo_path' => $path]);

        return response()->json([
            'success' => true,
            'logo_url' => $setting->logo_url,
        ]);
    }

    public function uploadFavicon(Request $request): JsonResponse
    {
        $request->validate([
            'favicon' => 'required|file|mimes:ico,png|max:512',
        ]);

        $setting = BrandingSetting::current();

        if (! $setting) {
            $defaults = BrandingSetting::defaults();
            $setting = BrandingSetting::create([
                'tenant_id' => null,
                'app_name' => $defaults['app_name'],
                'short_name' => $defaults['short_name'],
                'branding' => $defaults['branding'],
                'timezone' => $defaults['timezone'],
            ]);
        }

        if ($setting->favicon_path && Storage::disk('public')->exists($setting->favicon_path)) {
            Storage::disk('public')->delete($setting->favicon_path);
        }

        $path = $request->file('favicon')->store('branding', 'public');

        $setting->update(['favicon_path' => $path]);

        return response()->json([
            'success' => true,
            'favicon_url' => $setting->favicon_url,
        ]);
    }

    public function deleteLogo(): JsonResponse
    {
        $setting = BrandingSetting::current();

        if (! $setting || ! $setting->logo_path) {
            return response()->json([
                'success' => false,
                'message' => 'No hay logo configurado.',
            ], 404);
        }

        if (Storage::disk('public')->exists($setting->logo_path)) {
            Storage::disk('public')->delete($setting->logo_path);
        }

        $setting->update(['logo_path' => null]);

        return response()->json([
            'success' => true,
            'message' => 'Logo eliminado correctamente.',
        ]);
    }

    public function deleteFavicon(): JsonResponse
    {
        $setting = BrandingSetting::current();

        if (! $setting || ! $setting->favicon_path) {
            return response()->json([
                'success' => false,
                'message' => 'No hay favicon configurado.',
            ], 404);
        }

        if (Storage::disk('public')->exists($setting->favicon_path)) {
            Storage::disk('public')->delete($setting->favicon_path);
        }

        $setting->update(['favicon_path' => null]);

        return response()->json([
            'success' => true,
            'message' => 'Favicon eliminado correctamente.',
        ]);
    }
}
