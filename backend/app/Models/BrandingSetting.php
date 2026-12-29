<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class BrandingSetting extends Model
{
    protected $fillable = [
        'tenant_id',
        'app_name',
        'short_name',
        'logo_path',
        'favicon_path',
        'branding',
        'timezone',
    ];

    protected function casts(): array
    {
        return [
            'branding' => 'array',
        ];
    }

    public static function current(): ?self
    {
        return static::whereNull('tenant_id')->first();
    }

    public function getLogoUrlAttribute(): ?string
    {
        if (! $this->logo_path) {
            return null;
        }

        return Storage::disk('public')->url($this->logo_path);
    }

    public function getFaviconUrlAttribute(): ?string
    {
        if (! $this->favicon_path) {
            return null;
        }

        return Storage::disk('public')->url($this->favicon_path);
    }

    public static function defaults(): array
    {
        return [
            'app_name' => 'Mesa de Servicio TI',
            'short_name' => 'SD',
            'logo_url' => null,
            'favicon_url' => null,
            'branding' => [
                'primary' => '#1B5E20',
                'primary_light' => '#4CAF50',
                'primary_dark' => '#0c3324',
                'accent' => '#b8d432',
                'sidebar_from' => '#0f3d2b',
                'sidebar_to' => '#08261b',
                'background' => '#FAFAFA',
                'card' => '#FFFFFF',
                'text_primary' => '#1A1A1A',
                'text_secondary' => '#6B7280',
            ],
            'timezone' => 'America/Bogota',
        ];
    }
}
