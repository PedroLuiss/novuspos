<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_templates', function (Blueprint $table): void {
            $table->id();
            $table->string('key', 80)->unique();
            $table->boolean('enabled')->default(true);
            $table->boolean('push_enabled')->default(true);
            $table->string('push_title');
            $table->text('push_description');
            $table->boolean('email_enabled')->default(true);
            $table->string('email_subject');
            $table->text('email_body');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_templates');
    }
};
