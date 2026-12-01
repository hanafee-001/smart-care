<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NamePrefix extends Model
{
    use HasFactory;

    protected $fillable = [
        'name_th',
        'short_name_th',
        'name_en',
        'short_name_en',
        'gender',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    // public function guardians()
    // {
    //     return $this->hasMany(Guardian::class);
    // }
}
