<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->text('activation_key')->nullable();
            $table->char('activation_key_hash', 64)->nullable()->unique();
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->dropUnique('subscriptions_activation_key_hash_unique');
            $table->dropColumn(['activation_key', 'activation_key_hash']);
        });
    }
};
