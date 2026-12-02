<?php

namespace App\Services\Robot;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class RestrictedDataApprovalService
{
    // Approval contracts describe policy only, not delivery readiness.
    // Keep the schedule version unchanged; attendance services must enforce
    // these contracts before any read and add separate identity/scope checks.
    private const CONTRACTS = [
        'teacher_schedule' => 1,
        'assembly' => 1,
        'attendance' => 1,
        'attendance_risk' => 1,
    ];

    public static function supports(string $source): bool
    {
        return isset(self::CONTRACTS[$source]);
    }

    public static function contractVersion(string $source): int
    {
        abort_unless(self::supports($source), 404);
        return self::CONTRACTS[$source];
    }

    // Approval is necessary but never sufficient for access to actual records.
    public function approved(string $source): bool
    {
        return self::supports($source)
            && Schema::hasTable('robot_data_source_policies')
            && Schema::hasTable('robot_restricted_source_approvals')
            && DB::table('robot_restricted_source_approvals as a')
                ->join('robot_data_source_policies as p', 'p.source_key', '=', 'a.source_key')
                ->where('a.source_key', $source)->where('p.requested', true)
                ->whereColumn('a.policy_revision', 'p.revision')
                ->where('a.contract_version', self::contractVersion($source))
                ->whereNotNull('a.approved_by')->whereNotNull('a.approved_at')
                ->where('a.approved_at', '<=', now())->exists();
    }
}
