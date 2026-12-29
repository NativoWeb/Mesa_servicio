<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('branding_settings', function (Blueprint $table) {
            $table->id();
            $table->string('tenant_id')->nullable()->unique();
            $table->string('app_name')->default('Mesa de Servicio TI');
            $table->string('short_name', 10)->default('SD');
            $table->string('logo_path')->nullable();
            $table->string('favicon_path')->nullable();
            $table->jsonb('branding')->default(json_encode([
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
            ]));
            $table->string('timezone', 50)->default('America/Bogota');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branding_settings');
    }
};
