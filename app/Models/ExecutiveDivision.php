<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ExecutiveDivision extends Model
{
    use HasFactory;

    protected $fillable = [
        'name_th',
        'short_name_th',
        'name_en',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function executives()
    {
        return $this->hasMany(Executive::class);
    }
}
