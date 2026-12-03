<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('i983_students') && ! Schema::hasColumn('i983_students', 'home_street')) {
            Schema::table('i983_students', function (Blueprint $table): void {
                $table->string('home_street', 191)->nullable()->after('ead_ciphertext');
                $table->string('home_city', 80)->nullable()->after('home_street');
                $table->string('home_state', 2)->nullable()->after('home_city');
                $table->string('home_zip', 10)->nullable()->after('home_state');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('i983_students') && Schema::hasColumn('i983_students', 'home_street')) {
            Schema::table('i983_students', function (Blueprint $table): void {
                $table->dropColumn(['home_street', 'home_city', 'home_state', 'home_zip']);
            });
        }
    }
};
