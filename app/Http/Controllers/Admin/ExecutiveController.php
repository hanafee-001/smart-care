<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Executive;
use App\Models\ExecutiveDivision;
use App\Models\ExecutivePosition;
use App\Models\User;
use App\Support\AccountAuthorization;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ExecutiveController extends Controller
{
    public function __construct()
    {
        $this->middleware('role:programmer|admin');
        $this->middleware('permission:executives.view')->only(['index']);
        $this->middleware('permission:executives.create')->only(['store']);
        $this->middleware('permission:executives.edit')->only(['update']);
        $this->middleware('permission:executives.delete')->only(['destroy']);
    }

    public function index(Request $request)
    {
        $search = $request->get('search');

        $executives = Executive::query()
            ->with(['user', 'division', 'position'])
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('citizen_id', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhereHas('user', function ($q) use ($search) {
                            $q->where('email', 'like', "%{$search}%")
                                ->orWhere('username', 'like', "%{$search}%");
                        })
                        ->orWhereHas('division', function ($q) use ($search) {
                            $q->where('name_th', 'like', "%{$search}%");
                        })
                        ->orWhereHas('position', function ($q) use ($search) {
                            $q->where('name_th', 'like', "%{$search}%");
                        });
                });
            })
            ->orderBy('executive_division_id')
            ->orderBy('executive_position_id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Executives/Index', [
            'executives' => $executives,
            'divisions' => ExecutiveDivision::where('is_active', true)
                ->orderBy('sort_order')
                ->get(),
            'positions' => ExecutivePosition::where('is_active', true)
                ->orderBy('sort_order')
                ->get(),
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validatedData($request);
        AccountAuthorization::linked($request->user(), null, $validated, 'executive');

        DB::transaction(function () use ($validated) {
            $userId = null;

            if (!empty($validated['create_user'])) {
                $user = User::create([
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                    'password' => Hash::make($validated['user_password']),
                ]);

                $user->assignRole('executive');
                $userId = $user->id;
            }

            Executive::create([
                'user_id' => $userId,
                'executive_division_id' => $validated['executive_division_id'] ?? null,
                'executive_position_id' => $validated['executive_position_id'] ?? null,
                'citizen_id' => $validated['citizen_id'] ?? null,
                'prefix' => $validated['prefix'] ?? null,
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'is_active' => $validated['is_active'] ?? true,
            ]);
        });

        return redirect()
            ->route('admin.executives.index')
            ->with('success', 'เพิ่มข้อมูลผู้บริหารเรียบร้อยแล้ว');
    }

    public function update(Request $request, Executive $executive)
    {
        $executive->load('user');

        $validated = $this->validatedData($request, $executive);
        AccountAuthorization::linked($request->user(), $executive->user, $validated, 'executive');

        DB::transaction(function () use ($validated, $executive) {
            $userId = $executive->user_id;

            if (!empty($validated['delete_user']) && $executive->user) {
                $user = $executive->user;

                $executive->forceFill(['user_id' => null])->save();
                $user->delete();

                $userId = null;
            }

            if (empty($validated['delete_user']) && !empty($validated['create_user']) && !$executive->user_id) {
                $user = User::create([
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                    'password' => Hash::make($validated['user_password']),
                ]);

                $user->assignRole('executive');
                $userId = $user->id;
            }

            if (empty($validated['delete_user']) && !empty($validated['update_user']) && $executive->user) {
                $userData = [
                    'name' => $this->makeUserName($validated),
                    'username' => $validated['user_username'] ?? null,
                    'email' => $validated['user_email'] ?? null,
                ];

                if (!empty($validated['user_password'])) {
                    $userData['password'] = Hash::make($validated['user_password']);
                }

                $executive->user->update($userData);
            }

            $executive->update([
                'user_id' => $userId,
                'executive_division_id' => $validated['executive_division_id'] ?? null,
                'executive_position_id' => $validated['executive_position_id'] ?? null,
                'citizen_id' => $validated['citizen_id'] ?? null,
                'prefix' => $validated['prefix'] ?? null,
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'phone' => $validated['phone'] ?? null,
                'email' => $validated['email'] ?? null,
                'is_active' => $validated['is_active'] ?? true,
            ]);
        });

        return redirect()
            ->route('admin.executives.index')
            ->with('success', 'แก้ไขข้อมูลผู้บริหารเรียบร้อยแล้ว');
    }

    public function destroy(Request $request, Executive $executive)
    {
        if ($executive->user) {
            AccountAuthorization::delete($request->user(), $executive->user);
        }
        DB::transaction(function () use ($executive) {
            $user = $executive->user;
            $executive->delete();

            if ($user) {
                $user->delete();
            }
        });

        return redirect()
            ->route('admin.executives.index')
            ->with('success', 'ลบข้อมูลผู้บริหารเรียบร้อยแล้ว');
    }

    private function validatedData(Request $request, ?Executive $executive = null): array
    {
        $userId = $executive?->user_id;

        $validator = Validator::make($request->all(), [
            'executive_division_id' => ['nullable', 'exists:executive_divisions,id'],
            'executive_position_id' => ['required', 'exists:executive_positions,id'],

            'citizen_id' => [
                'nullable',
                'digits:13',
                Rule::unique('executives', 'citizen_id')->ignore($executive?->id),
            ],

            'prefix' => ['nullable', 'string', 'max:30'],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],

            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],

            'is_active' => ['boolean'],

            'create_user' => ['boolean'],
            'update_user' => ['boolean'],
            'delete_user' => ['boolean'],

            'user_username' => [
                'nullable',
                'string',
                'max:50',
                'regex:/^[A-Za-z0-9._-]+$/',
                Rule::unique('users', 'username')->ignore($userId),
            ],

            'user_email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($userId),
            ],

            'user_password' => [
                Rule::requiredIf(fn () => $request->boolean('create_user')),
                'nullable',
                'string',
                'min:6',
            ],
        ]);

        $validator->after(function ($validator) use ($request) {
            $isManagingUser = $request->boolean('create_user') || $request->boolean('update_user');

            if ($isManagingUser && !$request->filled('user_username') && !$request->filled('user_email')) {
                $validator->errors()->add(
                    'user_username',
                    'กรุณากรอกชื่อผู้ใช้งานหรืออีเมลสำหรับเข้าสู่ระบบอย่างน้อย 1 อย่าง'
                );
            }

            $position = ExecutivePosition::find($request->input('executive_position_id'));

            if (!$position) {
                return;
            }

            if ($position->level === 'director') {
                return;
            }

            if (!$request->filled('executive_division_id')) {
                $validator->errors()->add(
                    'executive_division_id',
                    'กรุณาเลือกฝ่ายของผู้บริหาร'
                );
            }
        });

        $validated = $validator->validate();

        $position = ExecutivePosition::find($validated['executive_position_id']);

        if ($position?->level === 'director') {
            $validated['executive_division_id'] = null;
        }

        if (!empty($validated['delete_user'])) {
            $validated['create_user'] = false;
            $validated['update_user'] = false;
        }

        return $validated;
    }

    private function makeUserName(array $data): string
    {
        return trim(($data['prefix'] ?? '') . ($data['first_name'] ?? '') . ' ' . ($data['last_name'] ?? ''));
    }
}
