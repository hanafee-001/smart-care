<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionUploadChunk extends Model
{
    use HasFactory;

    protected $fillable = [
        'upload_session_id',
        'chunk_index',
        'size',
        'checksum',
        'path',
        'uploaded_at',
    ];

    protected $casts = [
        'chunk_index' => 'integer',
        'size' => 'integer',
        'uploaded_at' => 'datetime',
    ];

    public function uploadSession()
    {
        return $this->belongsTo(
            TeachingSupervisionUploadSession::class,
            'upload_session_id'
        );
    }
}
