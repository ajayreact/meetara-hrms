<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('i983_employers') && ! Schema::hasColumn('i983_employers', 'offer_release_date')) {
            Schema::table('i983_employers', function (Blueprint $table): void {
                $table->date('offer_release_date')->nullable()->after('start_date');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('i983_employers') && Schema::hasColumn('i983_employers', 'offer_release_date')) {
            Schema::table('i983_employers', function (Blueprint $table): void {
                $table->dropColumn('offer_release_date');
            });
        }
    }
};
