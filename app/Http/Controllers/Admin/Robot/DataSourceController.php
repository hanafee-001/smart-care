<?php

namespace App\Http\Controllers\Admin\Robot;

use App\Http\Controllers\Controller;
use App\Services\Robot\PublicDataService;
use App\Services\Robot\RestrictedDataApprovalService;
use App\Support\Robot\DataSourceCatalog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class DataSourceController extends Controller
{
    // Only register a source here after its protected delivery service and
    // robot identity / authorization integration are available. Approval alone
    // never enables access. D.1/D.2 expose no such delivery service.
    private const ROBOT_READY_RESTRICTED_SOURCES = [];

    private function restrictedAccessStatus(string $source, bool $approved): string
    {
        if (!$approved) {
            return 'not_allowed';
        }

        return in_array($source, self::ROBOT_READY_RESTRICTED_SOURCES, true)
            ? 'restricted'
            : 'unavailable';
    }

    public function index(Request $request)
    {
        $policies = DB::table('robot_data_source_policies')->get()->keyBy('source_key');
        $sources = [];
        foreach (DataSourceCatalog::all() as $key => $meta) {
            $policy = $policies->get($key);
            $restrictedApproved = app(RestrictedDataApprovalService::class)->approved($key);
            $sources[] = $meta + [
                'key' => $key,
                'requested' => (bool) ($policy->requested ?? false),
                'revision' => (int) ($policy->revision ?? 0),
                'updated_at' => $policy->updated_at ?? null,
                'liveApproved' => app(PublicDataService::class)->approved($key),
                'restrictedApprovalSupported' => RestrictedDataApprovalService::supports($key),
                'restrictedApproved' => $restrictedApproved,
                'restrictedAccessStatus' => ($meta['access'] ?? null) === 'restricted'
                    ? $this->restrictedAccessStatus($key, $restrictedApproved)
                    : null,
            ];
        }
        return Inertia::render('Robot/DataSources/Index', ['sources'=>$sources, 'canManage'=>$request->user()->can('robot.data-sources.manage'), 'canApprove'=>$request->user()->can('robot.data-sources.approve'), 'canApproveRestricted'=>$request->user()->can('robot.data-sources.approve-restricted'), 'canViewSnapshots'=>$request->user()->can('robot.public-data.view')]);
    }

    public function save(Request $request, string $source)
    {
        abort_unless(array_key_exists($source, DataSourceCatalog::all()), 404);
        $data = $request->validate(['requested'=>['required','boolean'], 'revision'=>['required','integer','min:0','max:2147483646']]);
        DB::transaction(function () use ($request, $source, $data) {
            DB::table('robot_data_source_policies')->insertOrIgnore(['source_key'=>$source,'requested'=>false,'revision'=>0,'created_at'=>now(),'updated_at'=>now()]);
            $row = DB::table('robot_data_source_policies')->where('source_key',$source)->lockForUpdate()->first();
            abort_unless($row, 500);
            if ((int)$row->revision !== (int)$data['revision']) {
                throw ValidationException::withMessages(['revision'=>'ข้อมูลถูกแก้ไขแล้ว กรุณาโหลดหน้าใหม่']);
            }
            if ((bool)$row->requested === (bool)$data['requested']) return;
            $changed = DB::table('robot_data_source_policies')->where('source_key',$source)->where('revision',$row->revision)->update([
                'requested'=>(bool)$data['requested'], 'revision'=>$row->revision+1, 'updated_by'=>$request->user()->id, 'updated_at'=>now(),
            ]);
            if ($changed !== 1) throw ValidationException::withMessages(['revision'=>'ข้อมูลถูกแก้ไขแล้ว กรุณาโหลดหน้าใหม่']);
        });
        return back()->with('success','บันทึกการตั้งค่าแหล่งข้อมูลแล้ว');
    }

    public function approval(Request $request, string $source)
    {
        abort_unless(PublicDataService::supports($source), 404);
        return $this->changeApproval($request, $source, false);
    }

    public function restrictedApproval(Request $request, string $source)
    {
        abort_unless(RestrictedDataApprovalService::supports($source), 404);
        return $this->changeApproval($request, $source, true);
    }

    private function changeApproval(Request $request, string $source, bool $restricted)
    {
        $table = $restricted ? 'robot_restricted_source_approvals' : 'robot_public_source_approvals';
        $service = $restricted ? app(RestrictedDataApprovalService::class) : app(PublicDataService::class);
        $version = $restricted ? RestrictedDataApprovalService::contractVersion($source) : PublicDataService::CONTRACT_VERSION;
        $data = $request->validate(['approved'=>['required','boolean'], 'revision'=>['required','integer','min:0','max:2147483646']]);
        DB::transaction(function () use ($request, $source, $data, $table, $service, $version) {
            $row = DB::table('robot_data_source_policies')->where('source_key',$source)->lockForUpdate()->first();
            if (!$row || (int)$row->revision !== (int)$data['revision']) {
                throw ValidationException::withMessages(['revision'=>'ข้อมูลถูกแก้ไขแล้ว หรือยังไม่ได้เสนอใช้งาน กรุณาโหลดหน้าใหม่']);
            }
            if ($data['approved'] && !$row->requested) {
                throw ValidationException::withMessages(['approved'=>'ต้องเสนอใช้งานก่อนอนุมัติ']);
            }
            $approved = $service->approved($source);
            if ($approved === (bool)$data['approved']) return;
            $next = (int)$row->revision + 1;
            $changed = DB::table('robot_data_source_policies')->where('source_key',$source)->where('revision',$row->revision)->update([
                'revision'=>$next,'updated_by'=>$request->user()->id,'updated_at'=>now(),
            ]);
            if ($changed !== 1) throw ValidationException::withMessages(['revision'=>'ข้อมูลถูกแก้ไขแล้ว กรุณาโหลดหน้าใหม่']);
            if ($data['approved']) {
                DB::table($table)->updateOrInsert(['source_key'=>$source],[
                    'policy_revision'=>$next,'contract_version'=>$version,
                    'approved_by'=>$request->user()->id,'approved_at'=>now(),
                ]);
            } else {
                DB::table($table)->where('source_key',$source)->delete();
            }
        });
        return back()->with('success','บันทึกสถานะการอนุมัติแล้ว');
    }
}
