<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionEvaluationScore extends Model
{
    use HasFactory;

    protected $fillable = [
        'evaluation_id',
        'form_item_id',
        'score',
        'note',
    ];

    protected $casts = [
        'score' => 'integer',
    ];

    public function evaluation()
    {
        return $this->belongsTo(TeachingSupervisionEvaluation::class, 'evaluation_id');
    }

    public function formItem()
    {
        return $this->belongsTo(TeachingSupervisionFormItem::class, 'form_item_id');
    }
}
