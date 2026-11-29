<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_activity_notifications', function (Blueprint $table): void {
            $table->id();
            $table->string('action', 80)->index();
            $table->string('title');
            $table->text('description');
            $table->string('link')->default('');
            $table->string('link_label')->default('');
            $table->string('icon')->default('campaign');
            $table->string('type', 20)->default('info');
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_activity_notifications');
    }
};
