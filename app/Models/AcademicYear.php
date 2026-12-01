<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AcademicYear extends Model
{
    use HasFactory;

    protected $fillable = [
        'name_th',
        'name_en',
        'is_active',
        'description',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function terms()
    {
        return $this->hasMany(AcademicTerm::class);
    }

    // public function studentGroups()
    // {
    //     return $this->hasMany(
    //         StudentGroup::class,
    //         'entry_academic_year_id'
    //     );
    // }
}
