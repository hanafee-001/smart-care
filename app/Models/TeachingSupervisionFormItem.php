<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionFormItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'section_id',
        'item_no',
        'description',
        'requires_note',
        'note_label',
        'teacher_evidence_key',
        'weight',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'requires_note' => 'boolean',
        'weight' => 'decimal:2',
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function section()
    {
        return $this->belongsTo(TeachingSupervisionFormSection::class, 'section_id');
    }

    public function scores()
    {
        return $this->hasMany(TeachingSupervisionEvaluationScore::class, 'form_item_id');
    }
}
