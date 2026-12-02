<?php

namespace App\Http\Resources\Admin;

use App\Models\Review;
use Illuminate\Http\Request;

class DashboardActivityResource extends AdminResource
{
    public function toArray(Request $request): array
    {
        $record = ['id' => $this->id, 'date' => $this->created_at?->toDateString()];

        if ($this->resource instanceof Review) {
            return $record + [
                'name' => $this->name($this->reviewer),
                'reviewed_name' => $this->name($this->reviewedUser),
                'rating' => $this->rating,
                'comment' => $this->comment,
            ];
        }

        return $record + [
            'name' => $this->name($this->customer),
            'booking_id' => $this->booking_id,
            'reason' => $this->reason,
            'status' => $this->status,
        ];
    }
}
