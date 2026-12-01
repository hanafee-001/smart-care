<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeachingSupervisionUploadSession extends Model
{
    use HasFactory;

    public const TYPE_LESSON_PLAN = 'lesson_plan';
    public const TYPE_VIDEO = 'video';

    public const STATUS_INITIALIZED = 'initialized';
    public const STATUS_UPLOADING = 'uploading';
    public const STATUS_ASSEMBLING = 'assembling';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_FAILED = 'failed';
    public const STATUS_CANCELLED = 'cancelled';
    public const STATUS_EXPIRED = 'expired';

    protected $fillable = [
        'uuid',
        'submission_id',
        'user_id',
        'upload_type',
        'disk',
        'temporary_directory',
        'original_name',
        'declared_mime_type',
        'detected_mime_type',
        'total_size',
        'chunk_size',
        'total_chunks',
        'uploaded_chunks',
        'status',
        'expected_checksum',
        'actual_checksum',
        'final_path',
        'error_message',
        'expires_at',
        'completed_at',
        'cancelled_at',
    ];

    protected $casts = [
        'total_size' => 'integer',
        'chunk_size' => 'integer',
        'total_chunks' => 'integer',
        'uploaded_chunks' => 'integer',
        'expires_at' => 'datetime',
        'completed_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function submission()
    {
        return $this->belongsTo(TeachingSupervisionSubmission::class, 'submission_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function chunks()
    {
        return $this->hasMany(TeachingSupervisionUploadChunk::class, 'upload_session_id');
    }

    public function isTerminal(): bool
    {
        return in_array($this->status, [
            self::STATUS_COMPLETED,
            self::STATUS_CANCELLED,
            self::STATUS_EXPIRED,
        ], true);
    }
}
