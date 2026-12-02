<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Weekday extends Model
{
    use HasFactory;

    public $timestamps = false;

    public function schedules()
    {
        return $this->hasMany(ClassSchedule::class);
    }
}
