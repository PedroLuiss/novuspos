<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admin_emails', function (Blueprint $table): void {
            $table->string('status', 32)->default('sent')->after('audience_label');
            $table->unsignedInteger('recipients_count')->default(1)->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('admin_emails', function (Blueprint $table): void {
            $table->dropColumn(['status', 'recipients_count']);
        });
    }
};
