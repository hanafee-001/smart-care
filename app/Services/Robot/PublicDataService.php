<?php

namespace App\Services\Robot;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Query\Builder;

final class PublicDataService
{
    // Increment when the allowed fields or eligibility rules change.
    public const CONTRACT_VERSION = 1;
    private const SOURCES = [
        'departments' => ['code'=>'code','active'=>'is_active','value'=>1],
        'programs' => ['code'=>'code','active'=>'is_active','value'=>1],
        'subjects' => ['code'=>'subject_code','active'=>'status','value'=>'active'],
    ];

    public static function supports(string $source): bool
    {
        return isset(self::SOURCES[$source]);
    }

    private function approvals(string $source, ?Builder $query = null): Builder
    {
        return ($query ?? DB::query())->from('robot_public_source_approvals as a')
            ->join('robot_data_source_policies as p','p.source_key','=','a.source_key')
            ->where('a.source_key',$source)->where('p.requested',true)
            ->whereColumn('a.policy_revision','p.revision')
            ->where('a.contract_version',self::CONTRACT_VERSION)
            ->whereNotNull('a.approved_by')->whereNotNull('a.approved_at')
            ->where('a.approved_at','<=',now());
    }

    public function approved(string $source): bool
    {
        // Old snapshot-only installations and isolated legacy fixtures remain supported.
        return self::supports($source)
            && Schema::hasTable('robot_data_source_policies')
            && Schema::hasTable('robot_public_source_approvals')
            && $this->approvals($source)->exists();
    }

    public function query(string $source): Builder
    {
        abort_unless(self::supports($source), 404);
        $meta = self::SOURCES[$source];
        return DB::table($source.' as s')
            ->select(['s.'.$meta['code'].' as code','s.name_th as title','s.updated_at'])
            ->selectRaw('NULL as description')
            ->where('s.'.$meta['active'],$meta['value'])
            ->whereNotNull('s.'.$meta['code'])->whereNotNull('s.name_th')
            ->whereRaw('TRIM(s.'.$meta['code'].') <> ?', [''])
            ->whereRaw('TRIM(s.name_th) <> ?', [''])
            ->whereExists(function (Builder $sub) use ($source) {
                $this->approvals($source, $sub)->selectRaw('1');
            })
            ->orderBy('s.'.$meta['code'])->orderBy('s.name_th')->orderBy('s.id');
    }
}
