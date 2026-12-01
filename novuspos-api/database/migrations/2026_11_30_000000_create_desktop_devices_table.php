<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('desktop_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('device_id');
            $table->string('hostname')->nullable();
            $table->string('platform', 30)->nullable();
            $table->string('os_name')->nullable();
            $table->string('os_version')->nullable();
            $table->string('arch', 30)->nullable();
            $table->string('cpu_model')->nullable();
            $table->unsignedSmallInteger('cpu_cores')->nullable();
            $table->unsignedBigInteger('total_memory_bytes')->nullable();
            $table->string('app_version', 30)->nullable();
            $table->boolean('packaged')->default(false);
            $table->string('locale', 20)->nullable();
            $table->string('timezone', 64)->nullable();
            $table->string('branch')->nullable();
            $table->string('station')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('country')->nullable();
            $table->string('region')->nullable();
            $table->string('city')->nullable();
            $table->string('isp')->nullable();
            $table->timestamp('first_seen_at')->nullable();
            $table->timestamp('last_seen_at')->nullable();
            $table->timestamp('disconnected_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'device_id']);
            $table->index(['user_id', 'last_seen_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('desktop_devices');
    }
};
