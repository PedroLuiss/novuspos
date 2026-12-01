<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table): void {
            $table->decimal('exchange_rate', 18, 6)->nullable();
            $table->decimal('amount_bs_total', 18, 2)->nullable();
        });

        Schema::create('payment_parts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('payment_id')->constrained()->cascadeOnDelete();
            $table->string('reference', 255);
            $table->string('bank_code', 4);
            $table->string('bank_name', 255);
            $table->date('paid_at');
            $table->decimal('amount_bs', 18, 2);
            $table->string('proof_name')->nullable();
            $table->longText('proof_data_url');
            $table->timestamps();

            $table->index(['payment_id', 'reference']);
            $table->index(['reference', 'bank_code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_parts');

        Schema::table('payments', function (Blueprint $table): void {
            $table->dropColumn(['exchange_rate', 'amount_bs_total']);
        });
    }
};
