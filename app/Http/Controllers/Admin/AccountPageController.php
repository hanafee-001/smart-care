<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AccountPageController extends Controller
{
    public function profile()
    {
        return Inertia::render('Account/Profile');
    }

    public function changePassword()
    {
        return Inertia::render('Account/ChangePassword');
    }
}
