<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AccountAuthorization;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function __construct()
    {
        $this->middleware('permission:users.view')->only('index');
        $this->middleware('permission:users.create')->only('store');
        $this->middleware('permission:users.edit')->only('update');
        $this->middleware('permission:users.delete')->only('destroy');
        $this->middleware('permission:users.assign-role')->only('syncRoles');
        $this->middleware('permission:users.reset-password')->only('resetPassword');
    }

    public function index(Request $request)
    {
        $authUser = $request->user();
        $isProgrammer = $authUser->hasRole('programmer');

        $users = User::query()
            ->with(['roles', 'teacher', 'executive', 'guardian'])
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('roles'), function ($query) use ($request) {
                $query->whereHas('roles', function ($q) use ($request) {
                    $q->whereIn('name', $request->roles);
                });
            })
            ->latest()
            ->paginate(10)
            ->appends($request->query());
            // ->withQueryString();

        $roles = Role::query()
            ->when(!$isProgrammer, fn($q) => $q->where('name', '!=', 'programmer'))
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return Inertia::render('Users/Index', [
            'users' => $users,
            'roles' => $roles,
            'filters' => [
                'search' => $request->search,
                'roles' => $request->roles ?? [],
            ],
            'canManageProgrammer' => $isProgrammer,
        ]);
    }

    public function store(Request $request)
    {

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
            'username' => [
                'required',
                'string',
                'max:255',
                'unique:users,username',
            ],
            'password' => ['required', 'string', 'min:6'],
            'roles' => ['required', 'array'],
            'roles.*' => ['string', 'distinct', Rule::exists('roles', 'name')->where('guard_name', 'web')],
            // 'is_active' => ['nullable', 'boolean'],
        ]);

        AccountAuthorization::create($request->user(), $validated['roles']);

        DB::transaction(function () use ($validated) {
        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'] ?? null,
            'username' => $validated['username'] ?? null,
            'password' => Hash::make($validated['password']),
            // 'is_active' => $validated['is_active'] ?? true,
        ]);

        $user->syncRoles($validated['roles']);
        });

        return redirect()
            ->route('admin.users.index')
            ->with('success', 'เพิ่มผู้ใช้งานเรียบร้อยแล้ว');
    }

    public function update(Request $request, User $user)
    {
        AccountAuthorization::target($request->user(), $user);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'username' => [
                'required',
                'string',
                'max:255',
                Rule::unique('users', 'username')->ignore($user->id),
            ],
            'password' => ['nullable', 'string', 'min:6'],
            'roles' => ['required', 'array'],
            'roles.*' => ['string', 'distinct', Rule::exists('roles', 'name')->where('guard_name', 'web')],
            // 'is_active' => ['nullable', 'boolean'],
        ]);

        $roleChanged = collect($validated['roles'])->sort()->values()->all() !== $user->roles->pluck('name')->sort()->values()->all();
        if ($roleChanged) {
            abort_if($user->hasRole('programmer'), 403);
            AccountAuthorization::roles($request->user(), $validated['roles']);
        }
        if (!empty($validated['password'])) {
            AccountAuthorization::requirePermission($request->user(), 'users.reset-password');
        }
        DB::transaction(function () use ($user, $validated, $roleChanged) {
        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'] ?? null,
            'username' => $validated['username'] ?? null,
            // 'is_active' => $validated['is_active'] ?? true,
        ]);

        if (!empty($validated['password'])) {
            $user->update([
                'password' => Hash::make($validated['password']),
            ]);
        }

        if ($roleChanged) {
            $user->syncRoles($validated['roles']);
        }
        });

        return redirect()
            ->route('admin.users.index')
            ->with('success', 'แก้ไขผู้ใช้งานเรียบร้อยแล้ว');
    }

    public function destroy(Request $request, User $user)
    {
        AccountAuthorization::target($request->user(), $user);

        AccountAuthorization::delete($request->user(), $user);

        $user->delete();

        return redirect()
            ->route('admin.users.index')
            ->with('success', 'ลบผู้ใช้งานเรียบร้อยแล้ว');
    }

    public function syncRoles(Request $request, User $user)
    {
        AccountAuthorization::target($request->user(), $user);

        $validated = $request->validate([
            'roles' => ['required', 'array'],
            'roles.*' => ['string', 'distinct', Rule::exists('roles', 'name')->where('guard_name', 'web')],
        ]);

        abort_if($user->hasRole('programmer'), 403);
        AccountAuthorization::roles($request->user(), $validated['roles']);
        DB::transaction(fn () => $user->syncRoles($validated['roles']));

        return back()->with('success', 'อัปเดต role เรียบร้อยแล้ว');
    }

    public function resetPassword(Request $request, User $user)
    {
        AccountAuthorization::target($request->user(), $user);

        $validated = $request->validate([
            'password' => ['required', 'string', 'min:6'],
        ]);

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('success', 'รีเซ็ตรหัสผ่านเรียบร้อยแล้ว');
    }

}
