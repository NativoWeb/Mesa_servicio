<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MessageTemplate extends Model
{
    protected $fillable = [
        'name',
        'subject',
        'body',
        'channel',
        'variables',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'variables' => 'array',
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (MessageTemplate $template) {
            $template->variables = $template->extractVariables();
        });
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function renderSubject(array $data): string
    {
        return $this->replaceVariables($this->subject, $data);
    }

    public function renderBody(array $data): string
    {
        return $this->replaceVariables($this->body, $data);
    }

    /** @return list<string> */
    private function extractVariables(): array
    {
        $text = $this->subject.' '.$this->body;
        preg_match_all('/\{(\w+)\}/', $text, $matches);

        return array_values(array_unique($matches[1]));
    }

    private function replaceVariables(string $text, array $data): string
    {
        foreach ($data as $key => $value) {
            $text = str_replace('{'.$key.'}', (string) $value, $text);
        }

        return $text;
    }
}
