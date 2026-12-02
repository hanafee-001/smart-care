<?php

namespace App\Http\Controllers\Admin\Robot;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class PublicDataController extends Controller
{
    private const SOURCES = [
        'department' => ['departments', 'code', 'is_active', 1],
        'program' => ['programs', 'code', 'is_active', 1],
        'subject' => ['subjects', 'subject_code', 'status', 'active'],
    ];

    private function source(string $type)
    {
        abort_unless(isset(self::SOURCES[$type]), 404);
        [$table, $code, $active, $value] = self::SOURCES[$type];
        return DB::table($table)->select(['id', $code.' as code', 'name_th as title', 'updated_at'])
            ->where($active, $value);
    }

    private function token($entry): ?string
    {
        return $entry ? hash('sha256', json_encode([$entry->id, $entry->status, $entry->code, $entry->title, $entry->description, $entry->source_updated_at, $entry->updated_at])) : null;
    }

    public function index(Request $request)
    {
        $filters = $request->validate(['type' => ['nullable', Rule::in(array_keys(self::SOURCES))], 'search' => 'nullable|string|max:100', 'page' => 'nullable|integer|min:1']);
        $type = $filters['type'] ?? 'department';
        [$table, $code, $active, $value] = self::SOURCES[$type];
        $query = DB::table($table.' as s')->leftJoin('robot_public_entries as e', function ($join) use ($type) {
            $join->on('s.id', '=', 'e.source_id')->where('e.entity_type', '=', $type);
        })->select(['s.id', 's.'.$code.' as code', 's.name_th as title', 's.updated_at as source_updated_at', 's.'.$active.' as source_active', 'e.id as entry_id', 'e.status']);
        if (!empty($filters['search'])) {
            $term = '%'.$filters['search'].'%';
            $query->where(function ($q) use ($code, $term) { $q->where('s.'.$code, 'like', $term)->orWhere('s.name_th', 'like', $term); });
        }
        $rows = $query->orderBy('s.'.$code)->orderBy('s.id')->paginate(20)->withQueryString();
        $entries = DB::table('robot_public_entries')->whereIn('id', $rows->getCollection()->pluck('entry_id')->filter()->all())->get()->keyBy('id');
        $rows->getCollection()->transform(function ($row) use ($entries, $value) {
            $entry = $entries->get($row->entry_id);
            return ['id'=>$row->id, 'code'=>$row->code, 'title'=>$row->title, 'active'=>(string)$row->source_active === (string)$value,
                'source_updated_at'=>$row->source_updated_at, 'status'=>$row->status,
                'stale'=>$entry && $entry->source_updated_at !== $row->source_updated_at,
                'description'=>$entry->description ?? '', 'token'=>$this->token($entry)];
        });
        return Inertia::render('Robot/PublicData/Index', ['rows'=>$rows, 'filters'=>['type'=>$type,'search'=>$filters['search'] ?? ''], 'abilities'=>[
            'create'=>$request->user()->can('robot.public-data.create'), 'edit'=>$request->user()->can('robot.public-data.edit')]]);
    }

    public function save(Request $request, string $type, int $sourceId)
    {
        abort_unless(isset(self::SOURCES[$type]), 404);
        $data = $request->validate(['description'=>'nullable|string|max:5000', 'source_updated_at'=>'required|string|max:40', 'token'=>'nullable|string|size:64']);
        DB::transaction(function () use ($request, $type, $sourceId, $data) {
            $source = $this->source($type)->where('id', $sourceId)->lockForUpdate()->first();
            abort_unless($source && $source->updated_at && $source->code && mb_strlen($source->code)<=100 && $source->title, 409, 'ข้อมูลต้นทางไม่พร้อมใช้งาน');
            abort_unless((string)$source->updated_at === $data['source_updated_at'], 409, 'ข้อมูลต้นทางเปลี่ยนแปลง กรุณาโหลดใหม่');
            $entry = DB::table('robot_public_entries')->where('entity_type', $type)->where('source_id', $sourceId)->lockForUpdate()->first();
            abort_unless($request->user()->can($entry ? 'robot.public-data.edit' : 'robot.public-data.create'), 403);
            abort_unless(!$entry || $entry->status === 'draft', 409, 'แก้ไขได้เฉพาะฉบับร่าง');
            abort_unless($this->token($entry) === ($data['token'] ?? null), 409, 'รายการเปลี่ยนแปลง กรุณาโหลดใหม่');
            $values = ['code'=>$source->code,'title'=>$source->title,'description'=>$data['description'] ?? null,'source_updated_at'=>$source->updated_at,'status'=>'draft','reviewed_by'=>null,'reviewed_at'=>null,'published_by'=>null,'published_at'=>null,'updated_at'=>now()];
            if ($entry) DB::table('robot_public_entries')->where('id',$entry->id)->update($values);
            else DB::table('robot_public_entries')->insert($values + ['entity_type'=>$type,'source_id'=>$sourceId,'created_at'=>now()]);
        });
        return back()->with('success', 'บันทึกฉบับร่างแล้ว');
    }
}
